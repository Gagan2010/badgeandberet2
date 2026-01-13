import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Upload, User } from "lucide-react";
import { useFileUpload } from "@/hooks/useFileUpload";
import { useToast } from "@/hooks/use-toast";

// Military/Army themed avatar options with equal male/female representation
const AVATAR_OPTIONS = [
  // Male military avatars
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Colonel&backgroundColor=8B5A2B&clothing=militaryJacket&clothingColor=2F4F2F&hair=short01&facialHair=beard",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Major&backgroundColor=556B2F&clothing=militaryJacket&clothingColor=8B4513&hair=short02&facialHair=moustache",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Captain&backgroundColor=2F4F2F&clothing=militaryJacket&clothingColor=556B2F&hair=short03",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Lieutenant&backgroundColor=8B4513&clothing=militaryJacket&clothingColor=2F4F2F&hair=short04&facialHair=stubble",
  // Female military avatars
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Commander&backgroundColor=6B8E23&clothing=militaryJacket&clothingColor=8B5A2B&hair=long01",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Officer&backgroundColor=2F4F2F&clothing=militaryJacket&clothingColor=556B2F&hair=long02",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=Sergeant&backgroundColor=8B5A2B&clothing=militaryJacket&clothingColor=2F4F2F&hair=bun",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=General&backgroundColor=556B2F&clothing=militaryJacket&clothingColor=8B4513&hair=long03"
];

interface AvatarSelectorProps {
  currentAvatar?: string;
  onAvatarChange: (avatarUrl: string) => void;
  size?: "sm" | "md" | "lg";
  allowUpload?: boolean; // show upload button or not
}

export const AvatarSelector = ({ currentAvatar, onAvatarChange, size = "md", allowUpload = true }: AvatarSelectorProps) => {
  const [selectedAvatar, setSelectedAvatar] = useState(currentAvatar || "");
  const [uploading, setUploading] = useState(false);
  const { uploadFile } = useFileUpload({ bucket: "avatars" });
  const { toast } = useToast();

  const sizeClasses = {
    sm: "w-8 h-8",
    md: "w-12 h-12", 
    lg: "w-16 h-16"
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid file",
        description: "Please select an image file",
        variant: "destructive"
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) { // 5MB limit
      toast({
        title: "File too large",
        description: "Please select an image under 5MB",
        variant: "destructive"
      });
      return;
    }

    try {
      setUploading(true);
      const fileName = `avatar-${Date.now()}-${file.name}`;
      const filePath = await uploadFile(file, fileName);
      
      if (filePath) {
        // Get public URL for the uploaded file
        const { data } = await import("@/integrations/supabase/client").then(module => 
          module.supabase.storage.from("avatars").getPublicUrl(filePath)
        );
        
        const avatarUrl = data.publicUrl;
        setSelectedAvatar(avatarUrl);
        onAvatarChange(avatarUrl);
        
        toast({
          title: "Success",
          description: "Avatar uploaded successfully"
        });
      }
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Upload failed",
        description: "Failed to upload avatar",
        variant: "destructive"
      });
    } finally {
      setUploading(false);
    }
  };

  const handleAvatarSelect = (avatarUrl: string) => {
    setSelectedAvatar(avatarUrl);
    onAvatarChange(avatarUrl);
  };

  return (
    <div className="space-y-4">
      <div className="text-center">
        <Avatar className={`mx-auto ${sizeClasses[size === "lg" ? "lg" : "md"]} border-2 border-border`}>
          <AvatarImage src={selectedAvatar} alt="Selected avatar" />
          <AvatarFallback>
            <User className="h-6 w-6" />
          </AvatarFallback>
        </Avatar>
      </div>

      {/* Upload Custom Avatar (optional) */}
      {allowUpload && (
        <div className="text-center">
          <input
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
            id="avatar-upload"
            disabled={uploading}
          />
          <label htmlFor="avatar-upload">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploading}
              className="cursor-pointer"
              asChild
            >
              <span>
                <Upload className="w-4 h-4 mr-2" />
                {uploading ? "Uploading..." : "Upload Photo"}
              </span>
            </Button>
          </label>
        </div>
      )}

      {/* Predefined Avatar Options */}
      <div>
        <p className="text-sm text-muted-foreground mb-3 text-center">Or choose from military presets:</p>
        <div className="grid grid-cols-4 gap-2">
          {AVATAR_OPTIONS.map((avatarUrl, index) => (
            <button
              key={index}
              type="button"
              onClick={() => handleAvatarSelect(avatarUrl)}
              className={`p-1 rounded-full border-2 transition-colors ${
                selectedAvatar === avatarUrl
                  ? "border-primary"
                  : "border-transparent hover:border-border"
              }`}
            >
              <Avatar className={sizeClasses.sm}>
                <AvatarImage src={avatarUrl} alt={`Military avatar ${index + 1}`} />
                <AvatarFallback>
                  <User className="h-3 w-3" />
                </AvatarFallback>
              </Avatar>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};