-- Create storage buckets for file uploads
INSERT INTO storage.buckets (id, name, public) VALUES 
  ('candidate-responses', 'candidate-responses', false),
  ('evaluation-results', 'evaluation-results', false);

-- Create storage policies for candidate responses
CREATE POLICY "Candidates can upload their own responses" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'candidate-responses' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Candidates can view their own responses" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'candidate-responses' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Teachers can view candidate responses for assigned tests" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'candidate-responses' AND EXISTS (
  SELECT 1 FROM tests t 
  WHERE t.assigned_teacher_id = auth.uid() 
  AND t.candidate_id::text = (storage.foldername(name))[1]
));

CREATE POLICY "Admins can view all candidate responses" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'candidate-responses' AND get_user_role(auth.uid()) = 'admin');

-- Create storage policies for evaluation results
CREATE POLICY "Teachers can upload evaluation results" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'evaluation-results' AND get_user_role(auth.uid()) = 'teacher');

CREATE POLICY "Teachers can view evaluation results they uploaded" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'evaluation-results' AND get_user_role(auth.uid()) = 'teacher');

CREATE POLICY "Candidates can view their evaluation results" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'evaluation-results' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Admins can view all evaluation results" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'evaluation-results' AND get_user_role(auth.uid()) = 'admin');

-- Add payment tracking columns to profiles table
ALTER TABLE public.profiles ADD COLUMN free_tests_used INTEGER DEFAULT 0;
ALTER TABLE public.profiles ADD COLUMN is_premium BOOLEAN DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN premium_expires_at TIMESTAMP WITH TIME ZONE;