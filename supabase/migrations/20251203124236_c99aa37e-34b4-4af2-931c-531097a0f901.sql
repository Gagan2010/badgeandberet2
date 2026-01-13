-- 1. Create user_roles table to store canonical roles
CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.user_role NOT NULL,
  UNIQUE (user_id, role)
);

-- Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Only service role can manage user_roles directly
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'user_roles'
      AND policyname = 'Service role can manage user_roles'
  ) THEN
    CREATE POLICY "Service role can manage user_roles"
    ON public.user_roles
    FOR ALL
    USING (auth.role() = 'service_role')
    WITH CHECK (auth.role() = 'service_role');
  END IF;
END $$;

-- 2. Migrate existing roles from profiles to user_roles
INSERT INTO public.user_roles (user_id, role)
SELECT DISTINCT p.user_id, p.role
FROM public.profiles p
WHERE p.role IS NOT NULL
ON CONFLICT (user_id, role) DO NOTHING;

-- 3. Update get_user_role to read from user_roles instead of profiles
CREATE OR REPLACE FUNCTION public.get_user_role(user_id uuid)
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT COALESCE(
    (
      SELECT ur.role
      FROM public.user_roles ur
      WHERE ur.user_id = $1
      ORDER BY ur.role::text ASC
      LIMIT 1
    ),
    'candidate'::public.user_role
  );
$$;

-- 4. Update handle_new_user trigger function to stop trusting client-provided role
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Always create profile with default candidate role
  INSERT INTO public.profiles (user_id, email, full_name, role, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    'candidate'::public.user_role,
    NEW.raw_user_meta_data->>'avatar_url'
  );

  -- Ensure a default candidate role exists in user_roles
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'candidate'::public.user_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;