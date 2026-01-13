-- Allow temporary uploads for unauthenticated users during signup
CREATE POLICY "Allow temporary avatar uploads during signup" 
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'avatars' 
  AND name LIKE 'temp/%'
);