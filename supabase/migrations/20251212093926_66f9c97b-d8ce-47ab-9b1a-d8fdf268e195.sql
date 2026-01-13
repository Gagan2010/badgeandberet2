-- Drop existing SELECT policies on profiles
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;

-- Create proper PERMISSIVE SELECT policies
-- Users can only view their own profile
CREATE POLICY "Users can view their own profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Admins can view all profiles
CREATE POLICY "Admins can view all profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (get_user_role(auth.uid()) = 'admin'::user_role);

-- Teachers need to view candidate profiles for assignments
CREATE POLICY "Teachers can view candidate profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  get_user_role(auth.uid()) = 'teacher'::user_role 
  AND role = 'candidate'::user_role
);