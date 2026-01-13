-- Create mentorship_requests table
CREATE TABLE public.mentorship_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  candidate_id UUID NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  exam_target TEXT NOT NULL,
  current_preparation_stage TEXT NOT NULL,
  preferred_mentor_type TEXT,
  specific_subjects TEXT[],
  goals TEXT,
  availability TEXT,
  budget_range TEXT,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.mentorship_requests ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Candidates can create their own mentorship requests" 
ON public.mentorship_requests 
FOR INSERT 
WITH CHECK (auth.uid() = candidate_id);

CREATE POLICY "Candidates can view their own mentorship requests" 
ON public.mentorship_requests 
FOR SELECT 
USING (auth.uid() = candidate_id);

CREATE POLICY "Candidates can update their own mentorship requests" 
ON public.mentorship_requests 
FOR UPDATE 
USING (auth.uid() = candidate_id);

CREATE POLICY "Admins can view all mentorship requests" 
ON public.mentorship_requests 
FOR SELECT 
USING (get_user_role(auth.uid()) = 'admin');

CREATE POLICY "Admins can update all mentorship requests" 
ON public.mentorship_requests 
FOR UPDATE 
USING (get_user_role(auth.uid()) = 'admin');

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_mentorship_requests_updated_at
BEFORE UPDATE ON public.mentorship_requests
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();