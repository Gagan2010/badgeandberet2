-- Create enum for user roles
CREATE TYPE public.user_role AS ENUM ('candidate', 'teacher', 'admin');

-- Create enum for test categories
CREATE TYPE public.test_category AS ENUM ('wat', 'tat', 'ppdt', 'gto', 'interview');

-- Create enum for test status
CREATE TYPE public.test_status AS ENUM ('pending', 'in_progress', 'submitted', 'evaluated');

-- Create enum for evaluation status
CREATE TYPE public.evaluation_status AS ENUM ('pending', 'in_progress', 'completed');

-- Create profiles table for additional user information
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  phone TEXT,
  role user_role NOT NULL DEFAULT 'candidate',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create test_categories table
CREATE TABLE public.test_categories (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  category test_category NOT NULL,
  description TEXT,
  instructions TEXT,
  video_url TEXT,
  duration_minutes INTEGER,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create tests table for individual test instances
CREATE TABLE public.tests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  category_id UUID NOT NULL REFERENCES public.test_categories(id) ON DELETE CASCADE,
  candidate_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  assigned_teacher_id UUID REFERENCES public.profiles(user_id) ON DELETE SET NULL,
  status test_status NOT NULL DEFAULT 'pending',
  started_at TIMESTAMP WITH TIME ZONE,
  submitted_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create test_responses table for candidate submissions
CREATE TABLE public.test_responses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  test_id UUID NOT NULL REFERENCES public.tests(id) ON DELETE CASCADE,
  response_text TEXT,
  file_url TEXT,
  file_type TEXT,
  submitted_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create evaluations table for teacher evaluations
CREATE TABLE public.evaluations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  test_id UUID NOT NULL REFERENCES public.tests(id) ON DELETE CASCADE,
  teacher_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  status evaluation_status NOT NULL DEFAULT 'pending',
  score INTEGER CHECK (score >= 0 AND score <= 100),
  feedback TEXT,
  result_file_url TEXT,
  evaluated_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create notifications table
CREATE TABLE public.notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info',
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Create security definer function to get user role
CREATE OR REPLACE FUNCTION public.get_user_role(user_uuid UUID)
RETURNS user_role AS $$
  SELECT role FROM public.profiles WHERE user_id = user_uuid;
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- RLS Policies for profiles
CREATE POLICY "Users can view their own profile" 
ON public.profiles FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile" 
ON public.profiles FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all profiles" 
ON public.profiles FOR SELECT 
USING (public.get_user_role(auth.uid()) = 'admin');

CREATE POLICY "Admins can update all profiles" 
ON public.profiles FOR UPDATE 
USING (public.get_user_role(auth.uid()) = 'admin');

CREATE POLICY "Admins can insert profiles" 
ON public.profiles FOR INSERT 
WITH CHECK (public.get_user_role(auth.uid()) = 'admin');

-- RLS Policies for test_categories
CREATE POLICY "Everyone can view active test categories" 
ON public.test_categories FOR SELECT 
USING (is_active = true);

CREATE POLICY "Admins can manage test categories" 
ON public.test_categories FOR ALL 
USING (public.get_user_role(auth.uid()) = 'admin');

-- RLS Policies for tests
CREATE POLICY "Candidates can view their own tests" 
ON public.tests FOR SELECT 
USING (candidate_id = auth.uid());

CREATE POLICY "Teachers can view assigned tests" 
ON public.tests FOR SELECT 
USING (assigned_teacher_id = auth.uid());

CREATE POLICY "Admins can view all tests" 
ON public.tests FOR SELECT 
USING (public.get_user_role(auth.uid()) = 'admin');

CREATE POLICY "Candidates can update their own tests" 
ON public.tests FOR UPDATE 
USING (candidate_id = auth.uid());

CREATE POLICY "Teachers can update assigned tests" 
ON public.tests FOR UPDATE 
USING (assigned_teacher_id = auth.uid());

CREATE POLICY "Admins can manage all tests" 
ON public.tests FOR ALL 
USING (public.get_user_role(auth.uid()) = 'admin');

-- RLS Policies for test_responses
CREATE POLICY "Candidates can view their own responses" 
ON public.test_responses FOR SELECT 
USING (EXISTS (SELECT 1 FROM public.tests WHERE tests.id = test_id AND tests.candidate_id = auth.uid()));

CREATE POLICY "Teachers can view responses for assigned tests" 
ON public.test_responses FOR SELECT 
USING (EXISTS (SELECT 1 FROM public.tests WHERE tests.id = test_id AND tests.assigned_teacher_id = auth.uid()));

CREATE POLICY "Candidates can insert their own responses" 
ON public.test_responses FOR INSERT 
WITH CHECK (EXISTS (SELECT 1 FROM public.tests WHERE tests.id = test_id AND tests.candidate_id = auth.uid()));

CREATE POLICY "Admins can view all responses" 
ON public.test_responses FOR SELECT 
USING (public.get_user_role(auth.uid()) = 'admin');

-- RLS Policies for evaluations
CREATE POLICY "Candidates can view evaluations of their tests" 
ON public.evaluations FOR SELECT 
USING (EXISTS (SELECT 1 FROM public.tests WHERE tests.id = test_id AND tests.candidate_id = auth.uid()));

CREATE POLICY "Teachers can view their evaluations" 
ON public.evaluations FOR SELECT 
USING (teacher_id = auth.uid());

CREATE POLICY "Teachers can manage their evaluations" 
ON public.evaluations FOR ALL 
USING (teacher_id = auth.uid());

CREATE POLICY "Admins can view all evaluations" 
ON public.evaluations FOR SELECT 
USING (public.get_user_role(auth.uid()) = 'admin');

-- RLS Policies for notifications
CREATE POLICY "Users can view their own notifications" 
ON public.notifications FOR SELECT 
USING (user_id = auth.uid());

CREATE POLICY "Users can update their own notifications" 
ON public.notifications FOR UPDATE 
USING (user_id = auth.uid());

CREATE POLICY "System can insert notifications" 
ON public.notifications FOR INSERT 
WITH CHECK (true);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_test_categories_updated_at
  BEFORE UPDATE ON public.test_categories
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_tests_updated_at
  BEFORE UPDATE ON public.tests
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_evaluations_updated_at
  BEFORE UPDATE ON public.evaluations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create function to handle new user registration
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'candidate')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for new user registration
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Insert sample test categories
INSERT INTO public.test_categories (name, category, description, instructions, video_url, duration_minutes) VALUES
('Word Association Test', 'wat', 'Write responses to 60 words shown in sequence', 'Write the first thought that comes to your mind for each word. Be spontaneous and honest.', 'https://www.youtube.com/watch?v=sample1', 15),
('Thematic Apperception Test', 'tat', 'Write stories based on pictures shown', 'Look at each picture and write a story about what you see. Include what led to the situation, what is happening now, and what will happen next.', 'https://www.youtube.com/watch?v=sample2', 30),
('Picture Perception & Discussion Test', 'ppdt', 'Discuss pictures in a group setting', 'View the picture for 30 seconds, write a story for 4 minutes, then participate in group discussion.', 'https://www.youtube.com/watch?v=sample3', 45),
('Group Testing Officer Tasks', 'gto', 'Complete physical and mental group tasks', 'Work as a team to complete various outdoor tasks and obstacles. Show leadership and cooperation.', 'https://www.youtube.com/watch?v=sample4', 60),
('Personal Interview', 'interview', 'One-on-one interview with assessment board', 'Be honest, confident, and articulate. Answer questions about yourself, current affairs, and your motivation to join the forces.', 'https://www.youtube.com/watch?v=sample5', 45);