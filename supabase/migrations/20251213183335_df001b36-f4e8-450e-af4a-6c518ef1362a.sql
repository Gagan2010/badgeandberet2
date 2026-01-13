-- Fix mentorship_requests RLS policies to properly restrict access
-- First ensure RLS is enabled
ALTER TABLE public.mentorship_requests ENABLE ROW LEVEL SECURITY;

-- Drop existing policies and recreate as proper PERMISSIVE policies
DROP POLICY IF EXISTS "Admins can update all mentorship requests" ON public.mentorship_requests;
DROP POLICY IF EXISTS "Admins can view all mentorship requests" ON public.mentorship_requests;
DROP POLICY IF EXISTS "Candidates can create their own mentorship requests" ON public.mentorship_requests;
DROP POLICY IF EXISTS "Candidates can update their own mentorship requests" ON public.mentorship_requests;
DROP POLICY IF EXISTS "Candidates can view own mentorship requests" ON public.mentorship_requests;

-- Candidates can view ONLY their own mentorship requests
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