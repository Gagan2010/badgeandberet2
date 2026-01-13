-- Create storage buckets for file uploads
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) 
VALUES 
  ('candidate-responses', 'candidate-responses', false, 52428800, ARRAY['application/pdf', 'image/jpeg', 'image/png', 'text/plain']),
  ('evaluated-results', 'evaluated-results', false, 52428800, ARRAY['application/pdf']),
  ('test-videos', 'test-videos', true, 104857600, ARRAY['video/mp4', 'video/webm', 'video/quicktime'])
ON CONFLICT (id) DO NOTHING;

-- Create storage policies for candidate responses
CREATE POLICY "Candidates can upload their own responses"
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'candidate-responses' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Candidates can view their own responses"
ON storage.objects 
FOR SELECT 
USING (
  bucket_id = 'candidate-responses' 
  AND (
    auth.uid()::text = (storage.foldername(name))[1] 
    OR public.get_user_role(auth.uid()) IN ('admin', 'teacher')
  )
);

-- Create storage policies for evaluated results
CREATE POLICY "Teachers and admins can upload results"
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'evaluated-results' 
  AND public.get_user_role(auth.uid()) IN ('admin', 'teacher')
);

CREATE POLICY "Candidates can download their evaluated results"
ON storage.objects 
FOR SELECT 
USING (
  bucket_id = 'evaluated-results' 
  AND (
    EXISTS (
      SELECT 1 FROM public.tests t
      JOIN public.evaluations e ON t.id = e.test_id
      WHERE t.candidate_id = auth.uid()
      AND e.result_file_url LIKE '%' || name
    )
    OR public.get_user_role(auth.uid()) IN ('admin', 'teacher')
  )
);

-- Create storage policies for test videos (public)
CREATE POLICY "Anyone can view test videos"
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'test-videos');

CREATE POLICY "Admins can upload test videos"
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'test-videos' 
  AND public.get_user_role(auth.uid()) = 'admin'
);