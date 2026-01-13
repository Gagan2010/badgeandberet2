-- Drop the overly permissive policy that allows anonymous email enumeration
DROP POLICY IF EXISTS "Anyone can check email existence" ON public.profiles;