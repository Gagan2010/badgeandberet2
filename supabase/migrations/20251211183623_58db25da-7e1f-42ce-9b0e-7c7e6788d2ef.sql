-- Drop the overly permissive policy
DROP POLICY IF EXISTS "Anyone can check email existence" ON public.profiles;

-- Create a function to check email existence securely (returns only boolean)
CREATE OR REPLACE FUNCTION public.check_email_exists(check_email text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE lower(email) = lower(check_email)
  );
$$;