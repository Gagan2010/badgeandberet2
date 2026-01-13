-- Fix the temporary upload policy syntax
CREATE POLICY "Anyone can upload avatars (temporary)" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'avatars');