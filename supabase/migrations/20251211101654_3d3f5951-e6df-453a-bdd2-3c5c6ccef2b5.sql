-- Update the handle_new_user function to add 500 coins for new signups
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Create profile with default candidate role and 500 starting coins
  INSERT INTO public.profiles (user_id, email, full_name, role, avatar_url, wallet_balance)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    'candidate'::public.user_role,
    NEW.raw_user_meta_data->>'avatar_url',
    400  -- Starting coins for new users
  );

  -- Ensure a default candidate role exists in user_roles
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'candidate'::public.user_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;