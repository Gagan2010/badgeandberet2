-- Add missing fields for test assignment system
ALTER TABLE tests ADD COLUMN IF NOT EXISTS assigned_teacher_id UUID REFERENCES profiles(user_id);
ALTER TABLE tests ADD COLUMN IF NOT EXISTS assigned_at TIMESTAMP WITH TIME ZONE;

-- Add teacher availability and assignment tracking
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_available BOOLEAN DEFAULT true;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS last_assigned_at TIMESTAMP WITH TIME ZONE;

-- Create function to get next available teacher in round-robin fashion
CREATE OR REPLACE FUNCTION get_next_teacher()
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  next_teacher_id UUID;
BEGIN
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

-- Create function to auto-assign teacher when test response is submitted
CREATE OR REPLACE FUNCTION assign_teacher_to_test()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  teacher_id UUID;
BEGIN
  -- Only assign if test doesn't already have a teacher
  SELECT assigned_teacher_id INTO teacher_id
  FROM tests 
  WHERE id = NEW.test_id;
  
  IF teacher_id IS NULL THEN
    -- Get next available teacher
    SELECT get_next_teacher() INTO teacher_id;
    
    IF teacher_id IS NOT NULL THEN
      -- Assign teacher and update test status
      UPDATE tests 
      SET assigned_teacher_id = teacher_id,
          assigned_at = NOW(),
          status = 'submitted'
      WHERE id = NEW.test_id;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for auto-assignment
DROP TRIGGER IF EXISTS auto_assign_teacher ON test_responses;
CREATE TRIGGER auto_assign_teacher
  AFTER INSERT ON test_responses
  FOR EACH ROW
  EXECUTE FUNCTION assign_teacher_to_test();

-- Update RLS policies for new fields
DROP POLICY IF EXISTS "Teachers can view assigned tests" ON tests;
CREATE POLICY "Teachers can view assigned tests" 
ON tests FOR SELECT 
USING (
  auth.uid() = candidate_id OR 
  get_user_role(auth.uid()) = 'admin' OR 
  (get_user_role(auth.uid()) = 'teacher' AND auth.uid() = assigned_teacher_id)
);

-- Allow teachers to update tests they're assigned to
DROP POLICY IF EXISTS "Teachers can update assigned tests" ON tests;
CREATE POLICY "Teachers can update assigned tests" 
ON tests FOR UPDATE 
USING (
  get_user_role(auth.uid()) = 'admin' OR 
  (get_user_role(auth.uid()) = 'teacher' AND auth.uid() = assigned_teacher_id)
);