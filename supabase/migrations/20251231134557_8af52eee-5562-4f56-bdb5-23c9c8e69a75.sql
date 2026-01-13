-- Create table to store candidate PIQ data
CREATE TABLE public.piq_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  -- Personal Info
  full_name TEXT,
  date_of_birth TEXT,
  gender TEXT,
  nationality TEXT,
  -- Education
  tenth_percentage TEXT,
  twelfth_percentage TEXT,
  graduation_degree TEXT,
  graduation_percentage TEXT,
  -- Hobbies & Interests
  hobbies TEXT,
  favorite_books TEXT,
  sports_games TEXT,
  -- Extracurricular
  ncc_nss TEXT,
  leadership_positions TEXT,
  clubs_societies TEXT,
  -- Achievements
  academic_achievements TEXT,
  sports_achievements TEXT,
  other_achievements TEXT,
  -- Work Experience
  work_experience TEXT,
  internships TEXT,
  -- Motivation
  why_armed_forces TEXT,
  role_model TEXT,
  strengths TEXT,
  weaknesses TEXT,
  five_year_goals TEXT,
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.piq_data ENABLE ROW LEVEL SECURITY;

-- Users can view and manage their own PIQ
CREATE POLICY "Users can view their own PIQ"
ON public.piq_data
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own PIQ"
ON public.piq_data
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own PIQ"
ON public.piq_data
FOR UPDATE
USING (auth.uid() = user_id);

-- Teachers can view PIQ of candidates they're assigned to evaluate
CREATE POLICY "Teachers can view assigned candidate PIQ"
ON public.piq_data
FOR SELECT
USING (
  get_user_role(auth.uid()) = 'teacher'::user_role 
  AND EXISTS (
    SELECT 1 FROM tests 
    WHERE tests.assigned_teacher_id = auth.uid() 
    AND tests.candidate_id = piq_data.user_id
  )
);

-- Admins can view all PIQ data
CREATE POLICY "Admins can view all PIQ"
ON public.piq_data
FOR SELECT
USING (get_user_role(auth.uid()) = 'admin'::user_role);

-- Trigger for updated_at
CREATE TRIGGER update_piq_data_updated_at
BEFORE UPDATE ON public.piq_data
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();