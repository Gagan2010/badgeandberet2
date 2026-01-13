-- Drop the current candidate policy that relies on folder structure
DROP POLICY IF EXISTS "Candidates can view their own evaluation results" ON storage.objects;

-- Create a new policy that checks if the candidate owns the test via the evaluations table
CREATE POLICY "Candidates can view their own evaluation results"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'evaluation-results' 
  AND EXISTS (
    SELECT 1 FROM public.evaluations e
    JOIN public.tests t ON e.test_id = t.id
    WHERE e.result_file_url = storage.objects.name
    AND t.candidate_id = auth.uid()
  )
);