-- Fix get_next_teacher() to restrict to service_role only
CREATE OR REPLACE FUNCTION public.get_next_teacher()
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  next_teacher_id UUID;
BEGIN
  -- Restrict to service_role only (called by triggers internally)
  IF auth.role() != 'service_role' THEN
    RAISE EXCEPTION 'Unauthorized: Service role required';
  END IF;

  -- Get the teacher who was assigned least recently and is available
  SELECT user_id INTO next_teacher_id
  FROM profiles
  WHERE role = 'teacher' 
    AND is_active = true 
    AND is_available = true
  ORDER BY COALESCE(last_assigned_at, '1970-01-01'::timestamp) ASC
  LIMIT 1;
  
  -- Update the teacher's last_assigned_at timestamp
  IF next_teacher_id IS NOT NULL THEN
    UPDATE profiles 
    SET last_assigned_at = NOW()
    WHERE user_id = next_teacher_id;
  END IF;
  
  RETURN next_teacher_id;
END;
$$;

-- Revoke public execute and grant to service_role only
REVOKE EXECUTE ON FUNCTION public.get_next_teacher() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_next_teacher() FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.get_next_teacher() FROM anon;