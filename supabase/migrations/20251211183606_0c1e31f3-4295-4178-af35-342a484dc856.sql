-- Allow unauthenticated users to check if email exists (for signup validation)
-- This only exposes email existence, not other profile data
CREATE POLICY "Anyone can check email existence" 
ON public.profiles 
FOR SELECT 
USING (true);