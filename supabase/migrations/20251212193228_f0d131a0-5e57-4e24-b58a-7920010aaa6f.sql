-- Fix mentorship_requests to explicitly deny anonymous access and ensure only authenticated users can access
-- First, drop existing policies
DROP POLICY IF EXISTS "Candidates can view own mentorship requests" ON public.mentorship_requests;
DROP POLICY IF EXISTS "Admins can view all mentorship requests" ON public.mentorship_requests;
DROP POLICY IF EXISTS "Candidates can create their own mentorship requests" ON public.mentorship_requests;
DROP POLICY IF EXISTS "Candidates can update their own mentorship requests" ON public.mentorship_requests;
DROP POLICY IF EXISTS "Admins can update all mentorship requests" ON public.mentorship_requests;

-- Revoke any public/anon access to the table (belt and suspenders approach)
REVOKE ALL ON public.mentorship_requests FROM anon;
REVOKE ALL ON public.mentorship_requests FROM public;

-- Grant access only to authenticated role
GRANT SELECT, INSERT, UPDATE ON public.mentorship_requests TO authenticated;

-- Create PERMISSIVE policies explicitly scoped to authenticated role only
-- Only the request owner can view their own requests
CREATE POLICY "Candidates can view own mentorship requests"
ON public.mentorship_requests
FOR SELECT
TO authenticated
USING (auth.uid() = candidate_id);

-- Admins can view all mentorship requests
CREATE POLICY "Admins can view all mentorship requests"
ON public.mentorship_requests
FOR SELECT
TO authenticated
USING (get_user_role(auth.uid()) = 'admin'::user_role);

-- Candidates can create their own mentorship requests
CREATE POLICY "Candidates can create their own mentorship requests"
ON public.mentorship_requests
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = candidate_id);

-- Candidates can update their own mentorship requests
CREATE POLICY "Candidates can update their own mentorship requests"
ON public.mentorship_requests
FOR UPDATE
TO authenticated
USING (auth.uid() = candidate_id);

-- Admins can update all mentorship requests
CREATE POLICY "Admins can update all mentorship requests"
ON public.mentorship_requests
FOR UPDATE
TO authenticated
USING (get_user_role(auth.uid()) = 'admin'::user_role);