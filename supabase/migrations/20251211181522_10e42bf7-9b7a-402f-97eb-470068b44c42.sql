-- Add explicit policy to block anonymous/unauthenticated access to mentorship_requests
-- This ensures only authenticated users can interact with the table

-- Drop and recreate SELECT policies with explicit auth check
DROP POLICY IF EXISTS "Candidates can view their own mentorship requests" ON public.mentorship_requests;
DROP POLICY IF EXISTS "Admins can view all mentorship requests" ON public.mentorship_requests;

-- Recreate with explicit authenticated user check
CREATE POLICY "Candidates can view their own mentorship requests" 
ON public.mentorship_requests 
FOR SELECT 
USING (auth.uid() IS NOT NULL AND auth.uid() = candidate_id);

CREATE POLICY "Admins can view all mentorship requests" 
ON public.mentorship_requests 
FOR SELECT 
USING (auth.uid() IS NOT NULL AND get_user_role(auth.uid()) = 'admin'::user_role);