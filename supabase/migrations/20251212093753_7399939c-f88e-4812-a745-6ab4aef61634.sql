-- Drop existing RESTRICTIVE SELECT policies
DROP POLICY IF EXISTS "Candidates can view own mentorship requests" ON public.mentorship_requests;
DROP POLICY IF EXISTS "Candidates can view their own mentorship requests" ON public.mentorship_requests;
DROP POLICY IF EXISTS "Admins can view all mentorship requests" ON public.mentorship_requests;

-- Create proper PERMISSIVE policies for SELECT access
-- Only the candidate who created the request can view it
CREATE POLICY "Candidates can view own mentorship requests"
ON public.mentorship_requests
FOR SELECT
TO authenticated
USING (auth.uid() = candidate_id);

-- Admins can view all requests
CREATE POLICY "Admins can view all mentorship requests"
ON public.mentorship_requests
FOR SELECT
TO authenticated
USING (get_user_role(auth.uid()) = 'admin'::user_role);