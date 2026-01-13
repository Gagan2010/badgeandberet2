-- Create the evaluation-results bucket for storing teacher evaluations
INSERT INTO storage.buckets (id, name, public) VALUES ('evaluation-results', 'evaluation-results', false);

-- Create policies for evaluation-results bucket
CREATE POLICY "Teachers can upload evaluation results" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'evaluation-results' AND auth.uid() IS NOT NULL);

CREATE POLICY "Teachers can view evaluation results" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'evaluation-results' AND auth.uid() IS NOT NULL);

CREATE POLICY "Teachers can update their evaluation results" 
ON storage.objects 
FOR UPDATE 
USING (bucket_id = 'evaluation-results' AND auth.uid() IS NOT NULL);

CREATE POLICY "Teachers can delete their evaluation results" 
ON storage.objects 
FOR DELETE 
USING (bucket_id = 'evaluation-results' AND auth.uid() IS NOT NULL);