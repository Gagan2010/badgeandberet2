-- Fix test_responses RLS policy to restrict teacher access to only assigned tests
DROP POLICY IF EXISTS "Users can view their own test responses" ON public.test_responses;

-- Create more restrictive policy: candidates see their own, teachers only see assigned tests
CREATE POLICY "Users can view their own test responses" 
ON public.test_responses 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM tests
    WHERE tests.id = test_responses.test_id
    AND (
      -- Candidates can view their own test responses
      tests.candidate_id = auth.uid()
      -- Admins can view all
      OR get_user_role(auth.uid()) = 'admin'
      -- Teachers can ONLY view responses for tests assigned to them
      OR (get_user_role(auth.uid()) = 'teacher' AND tests.assigned_teacher_id = auth.uid())
    )
  )
);

-- Add storage policies for candidate-responses bucket to match the new security model
-- First, drop any existing permissive policies
DROP POLICY IF EXISTS "Candidates can upload their own responses" ON storage.objects;
DROP POLICY IF EXISTS "Candidates can view their own responses" ON storage.objects;
DROP POLICY IF EXISTS "Teachers can view assigned test responses" ON storage.objects;
DROP POLICY IF EXISTS "Admins can view all responses" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload to candidate-responses" ON storage.objects;
DROP POLICY IF EXISTS "Users can view candidate-responses" ON storage.objects;

-- Create proper storage policies for candidate-responses bucket
-- Candidates can upload their own responses (path includes their user_id)
CREATE POLICY "Candidates can upload their own responses" 
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'candidate-responses' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Candidates can view their own uploaded responses
CREATE POLICY "Candidates can view their own responses" 
ON storage.objects 
FOR SELECT 
USING (
  bucket_id = 'candidate-responses' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Teachers can view responses only for tests assigned to them
CREATE POLICY "Teachers can view assigned test responses" 
ON storage.objects 
FOR SELECT 
USING (
  bucket_id = 'candidate-responses' 
  AND get_user_role(auth.uid()) = 'teacher'
  AND EXISTS (
    SELECT 1 FROM tests t
    JOIN test_responses tr ON tr.test_id = t.id
    WHERE t.assigned_teacher_id = auth.uid()
    AND tr.file_url LIKE '%' || storage.filename(name)
  )
);

-- Admins can view all responses
CREATE POLICY "Admins can view all candidate responses" 
ON storage.objects 
FOR SELECT 
USING (
  bucket_id = 'candidate-responses' 
  AND get_user_role(auth.uid()) = 'admin'
);

-- Admins can manage all responses
CREATE POLICY "Admins can manage candidate responses" 
ON storage.objects 
FOR ALL 
USING (
  bucket_id = 'candidate-responses' 
  AND get_user_role(auth.uid()) = 'admin'
);