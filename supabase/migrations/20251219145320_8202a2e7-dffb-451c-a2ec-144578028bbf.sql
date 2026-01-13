-- Drop the overly permissive teacher policy
DROP POLICY IF EXISTS "Teachers can view candidate profiles" ON profiles;

-- Create a more restrictive policy: teachers can only view profiles of candidates whose tests they're assigned to
CREATE POLICY "Teachers can view assigned candidate profiles" 
ON profiles 
FOR SELECT 
USING (
  get_user_role(auth.uid()) = 'teacher'::user_role AND 
  role = 'candidate'::user_role AND
  EXISTS (
    SELECT 1 FROM tests 
    WHERE tests.assigned_teacher_id = auth.uid() 
    AND tests.candidate_id = profiles.user_id
  )
);