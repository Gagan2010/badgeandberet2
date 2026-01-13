-- Drop overly permissive policies
DROP POLICY IF EXISTS "Teachers can upload evaluation results" ON storage.objects;
DROP POLICY IF EXISTS "Teachers can view evaluation results" ON storage.objects;
DROP POLICY IF EXISTS "Teachers can update their evaluation results" ON storage.objects;
DROP POLICY IF EXISTS "Teachers can delete their evaluation results" ON storage.objects;

-- Restore role-based policies for teachers/admins
CREATE POLICY "Teachers can upload evaluation results" 
ON storage.objects FOR INSERT 
WITH CHECK (
  bucket_id = 'evaluation-results' AND 
  get_user_role(auth.uid()) IN ('teacher', 'admin')
);

CREATE POLICY "Teachers and admins can view evaluation results" 
ON storage.objects FOR SELECT 
USING (
  bucket_id = 'evaluation-results' AND 
  get_user_role(auth.uid()) IN ('teacher', 'admin')
);

-- Allow candidates to view their own evaluation results (stored in user_id folder)
CREATE POLICY "Candidates can view their own evaluation results" 
ON storage.objects FOR SELECT 
USING (
  bucket_id = 'evaluation-results' AND 
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Teachers can update evaluation results" 
ON storage.objects FOR UPDATE 
USING (
  bucket_id = 'evaluation-results' AND 
  get_user_role(auth.uid()) IN ('teacher', 'admin')
);

CREATE POLICY "Teachers can delete evaluation results" 
ON storage.objects FOR DELETE 
USING (
  bucket_id = 'evaluation-results' AND 
  get_user_role(auth.uid()) IN ('teacher', 'admin')
);