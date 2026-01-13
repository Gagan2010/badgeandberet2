-- Ensure RLS is enabled on mentorship_requests table (this is idempotent)
ALTER TABLE public.mentorship_requests ENABLE ROW LEVEL SECURITY;

-- Force RLS for table owners as well (prevents bypassing RLS)
ALTER TABLE public.mentorship_requests FORCE ROW LEVEL SECURITY;