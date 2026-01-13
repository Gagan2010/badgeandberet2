import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { z } from 'zod';

// File validation constants
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

const ALLOWED_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png', 'gif', 'webp', 'doc', 'docx'];

// File validation schema
const fileValidationSchema = z.object({
  name: z.string().min(1, 'File name is required'),
  size: z.number().max(MAX_FILE_SIZE, 'File must be less than 10MB'),
  type: z.string().refine(
    (type) => ALLOWED_MIME_TYPES.includes(type),
    'Invalid file type. Only PDF, images, and Word documents are allowed'
  ),
});

interface UseFileUploadProps {
  bucket: string;
  folder?: string;
  allowedTypes?: string[];
  maxSize?: number;
}

export const useFileUpload = ({ bucket, folder, allowedTypes, maxSize }: UseFileUploadProps) => {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const { toast } = useToast();

  const validateFile = (file: File): { valid: boolean; error?: string } => {
    const effectiveMaxSize = maxSize || MAX_FILE_SIZE;
    const effectiveAllowedTypes = allowedTypes || ALLOWED_MIME_TYPES;

    // Validate file size
    if (file.size > effectiveMaxSize) {
      const maxSizeMB = Math.round(effectiveMaxSize / (1024 * 1024));
      return { valid: false, error: `File must be less than ${maxSizeMB}MB` };
    }

    // Validate file type
    if (!effectiveAllowedTypes.includes(file.type)) {
      return { valid: false, error: 'Invalid file type. Only PDF, images, and Word documents are allowed' };
    }

    // Validate file extension
    const fileExt = file.name.split('.').pop()?.toLowerCase();
    if (!fileExt || !ALLOWED_EXTENSIONS.includes(fileExt)) {
      return { valid: false, error: 'Invalid file extension' };
    }

    // Validate file name (prevent path traversal)
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    if (sanitizedName !== file.name && file.name.includes('..')) {
      return { valid: false, error: 'Invalid file name' };
    }

    return { valid: true };
  };

  const uploadFile = async (file: File, fileName?: string): Promise<string | null> => {
    if (!file) return null;

    // Validate file before upload
    const validation = validateFile(file);
    if (!validation.valid) {
      toast({
        title: "Invalid file",
        description: validation.error,
        variant: "destructive",
      });
      return null;
    }

    setUploading(true);
    setUploadProgress(0);

    try {
      // Get current user session
      const { data: { session } } = await supabase.auth.getSession();
      
      // Sanitize file extension
      const fileExt = file.name.split('.').pop()?.toLowerCase();
      if (!fileExt) {
        throw new Error('Invalid file extension');
      }
      
      // Sanitize file name
      const sanitizedFileName = fileName 
        ? fileName.replace(/[^a-zA-Z0-9._-]/g, '_')
        : `${Date.now()}.${fileExt}`;
      
      // For authenticated users, use their user ID in the path
      // For unauthenticated users (during signup), use a temporary path
      let filePath: string;
      if (session?.user) {
        const basePath = folder ? `${session.user.id}/${folder}` : session.user.id;
        filePath = `${basePath}/${sanitizedFileName}`;
      } else {
        // During signup, use a temporary path that will be moved later
        const tempPath = folder ? `temp/${folder}` : 'temp';
        filePath = `${tempPath}/${sanitizedFileName}`;
      }

      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 100);

      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });

      clearInterval(progressInterval);
      setUploadProgress(100);

      if (error) {
        throw error;
      }

      toast({
        title: "File uploaded successfully",
        description: `${file.name} has been uploaded.`,
      });

      return data.path;
    } catch (error: any) {
      toast({
        title: "Upload failed",
        description: error.message || "Failed to upload file",
        variant: "destructive",
      });
      return null;
    } finally {
      setUploading(false);
      setTimeout(() => setUploadProgress(0), 2000);
    }
  };

  const getFileUrl = (path: string): string => {
    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    return data.publicUrl;
  };

  const downloadFile = async (path: string): Promise<void> => {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .download(path);

      if (error) throw error;

      const url = URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url;
      a.download = path.split('/').pop() || 'file';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error: any) {
      toast({
        title: "Download failed",
        description: error.message || "Failed to download file",
        variant: "destructive",
      });
    }
  };

  return {
    uploadFile,
    getFileUrl,
    downloadFile,
    uploading,
    uploadProgress
  };
};