-- Create enum types (handle existing ones)
DO $$ 
BEGIN
    -- Create user_role enum if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
        CREATE TYPE public.user_role AS ENUM ('admin', 'teacher', 'candidate');
    END IF;
    
    -- Create test_status enum if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'test_status') THEN
        CREATE TYPE public.test_status AS ENUM ('pending', 'submitted', 'evaluated', 'completed');
    END IF;
    
    -- Create payment_status enum if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_status') THEN
        CREATE TYPE public.payment_status AS ENUM ('pending', 'completed', 'failed', 'refunded');
    END IF;
    
    -- Create test_category_type enum if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'test_category_type') THEN
        CREATE TYPE public.test_category_type AS ENUM ('psychology', 'gto', 'interview', 'lecturette', 'planning', 'group_discussion');
    END IF;
END $$;

-- Create profiles table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  email TEXT,
  full_name TEXT,
  role user_role NOT NULL DEFAULT 'candidate',
  is_premium BOOLEAN DEFAULT FALSE,
  free_tests_used INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create test_categories table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.test_categories (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  category test_category_type NOT NULL,
  description TEXT,
  instructions TEXT,
  duration_minutes INTEGER DEFAULT 60,
  video_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create tests table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.tests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  candidate_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  category_id UUID REFERENCES public.test_categories(id) ON DELETE CASCADE NOT NULL,
  status test_status DEFAULT 'pending',
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create test_responses table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.test_responses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  test_id UUID REFERENCES public.tests(id) ON DELETE CASCADE NOT NULL,
  file_url TEXT NOT NULL,
  file_type TEXT,
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create evaluations table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.evaluations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  test_id UUID REFERENCES public.tests(id) ON DELETE CASCADE NOT NULL,
  evaluator_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  score INTEGER CHECK (score >= 0 AND score <= 100),
  feedback TEXT,
  result_file_url TEXT,
  evaluated_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create payments table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  currency TEXT DEFAULT 'INR',
  status payment_status DEFAULT 'pending',
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT,
  razorpay_signature TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create notifications table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT DEFAULT 'info',
  is_read BOOLEAN DEFAULT FALSE,
  admin_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Create security definer function for role checking if it doesn't exist
CREATE OR REPLACE FUNCTION public.get_user_role(user_id UUID)
RETURNS user_role
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT role FROM public.profiles WHERE profiles.user_id = $1;
$$;

-- Drop existing policies if they exist and recreate them
DO $$ 
BEGIN
    -- RLS Policies for profiles
    DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
    CREATE POLICY "Users can view their own profile"
    ON public.profiles FOR SELECT
    USING (auth.uid() = user_id);

    DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
    CREATE POLICY "Users can update their own profile" 
    ON public.profiles FOR UPDATE
    USING (auth.uid() = user_id);

    DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
    CREATE POLICY "Admins can view all profiles"
    ON public.profiles FOR SELECT
    USING (public.get_user_role(auth.uid()) = 'admin');

    DROP POLICY IF EXISTS "Admins can update all profiles" ON public.profiles;
    CREATE POLICY "Admins can update all profiles"
    ON public.profiles FOR UPDATE
    USING (public.get_user_role(auth.uid()) = 'admin');

    -- RLS Policies for test_categories
    DROP POLICY IF EXISTS "Anyone can view active test categories" ON public.test_categories;
    CREATE POLICY "Anyone can view active test categories"
    ON public.test_categories FOR SELECT
    USING (is_active = true OR public.get_user_role(auth.uid()) = 'admin');

    DROP POLICY IF EXISTS "Admins can manage test categories" ON public.test_categories;
    CREATE POLICY "Admins can manage test categories"
    ON public.test_categories FOR ALL
    USING (public.get_user_role(auth.uid()) = 'admin');

    -- RLS Policies for tests
    DROP POLICY IF EXISTS "Users can view their own tests" ON public.tests;
    CREATE POLICY "Users can view their own tests"
    ON public.tests FOR SELECT
    USING (auth.uid() = candidate_id OR public.get_user_role(auth.uid()) IN ('admin', 'teacher'));

    DROP POLICY IF EXISTS "Candidates can create their own tests" ON public.tests;
    CREATE POLICY "Candidates can create their own tests"
    ON public.tests FOR INSERT
    WITH CHECK (auth.uid() = candidate_id);

    DROP POLICY IF EXISTS "Admins and teachers can update tests" ON public.tests;
    CREATE POLICY "Admins and teachers can update tests"
    ON public.tests FOR UPDATE
    USING (public.get_user_role(auth.uid()) IN ('admin', 'teacher'));

    -- RLS Policies for test_responses
    DROP POLICY IF EXISTS "Users can view their own test responses" ON public.test_responses;
    CREATE POLICY "Users can view their own test responses"
    ON public.test_responses FOR SELECT
    USING (
      EXISTS (
        SELECT 1 FROM public.tests 
        WHERE tests.id = test_responses.test_id 
        AND (tests.candidate_id = auth.uid() OR public.get_user_role(auth.uid()) IN ('admin', 'teacher'))
      )
    );

    DROP POLICY IF EXISTS "Candidates can create test responses" ON public.test_responses;
    CREATE POLICY "Candidates can create test responses"
    ON public.test_responses FOR INSERT
    WITH CHECK (
      EXISTS (
        SELECT 1 FROM public.tests 
        WHERE tests.id = test_responses.test_id 
        AND tests.candidate_id = auth.uid()
      )
    );

    -- RLS Policies for evaluations
    DROP POLICY IF EXISTS "Users can view evaluations of their tests" ON public.evaluations;
    CREATE POLICY "Users can view evaluations of their tests"
    ON public.evaluations FOR SELECT
    USING (
      EXISTS (
        SELECT 1 FROM public.tests 
        WHERE tests.id = evaluations.test_id 
        AND (tests.candidate_id = auth.uid() OR public.get_user_role(auth.uid()) IN ('admin', 'teacher'))
      )
    );

    DROP POLICY IF EXISTS "Teachers and admins can create evaluations" ON public.evaluations;
    CREATE POLICY "Teachers and admins can create evaluations"
    ON public.evaluations FOR INSERT
    WITH CHECK (public.get_user_role(auth.uid()) IN ('admin', 'teacher'));

    DROP POLICY IF EXISTS "Teachers and admins can update evaluations" ON public.evaluations;
    CREATE POLICY "Teachers and admins can update evaluations"
    ON public.evaluations FOR UPDATE
    USING (public.get_user_role(auth.uid()) IN ('admin', 'teacher'));

    -- RLS Policies for payments
    DROP POLICY IF EXISTS "Users can view their own payments" ON public.payments;
    CREATE POLICY "Users can view their own payments"
    ON public.payments FOR SELECT
    USING (auth.uid() = user_id OR public.get_user_role(auth.uid()) = 'admin');

    DROP POLICY IF EXISTS "Users can create their own payments" ON public.payments;
    CREATE POLICY "Users can create their own payments"
    ON public.payments FOR INSERT
    WITH CHECK (auth.uid() = user_id);

    DROP POLICY IF EXISTS "Admins can update payments" ON public.payments;
    CREATE POLICY "Admins can update payments"
    ON public.payments FOR UPDATE
    USING (public.get_user_role(auth.uid()) = 'admin');

    -- RLS Policies for notifications
    DROP POLICY IF EXISTS "Admins can manage notifications" ON public.notifications;
    CREATE POLICY "Admins can manage notifications"
    ON public.notifications FOR ALL
    USING (public.get_user_role(auth.uid()) = 'admin');
END $$;

-- Create function to automatically create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
$$;

-- Create trigger for new user signup (drop if exists first)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create function to update updated_at timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Create triggers for updated_at (drop if exist first)
DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_test_categories_updated_at ON public.test_categories;
CREATE TRIGGER update_test_categories_updated_at
  BEFORE UPDATE ON public.test_categories
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_tests_updated_at ON public.tests;
CREATE TRIGGER update_tests_updated_at
  BEFORE UPDATE ON public.tests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_payments_updated_at ON public.payments;
CREATE TRIGGER update_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Insert sample test categories (only if table is empty) with proper type casting
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.test_categories LIMIT 1) THEN
    INSERT INTO public.test_categories (name, category, description, instructions, duration_minutes) VALUES
    ('Psychological Test', 'psychology'::test_category_type, 'Assess psychological readiness and mental aptitude', 'Complete all sections within the time limit. Be honest in your responses.', 90),
    ('Group Testing Officer (GTO)', 'gto'::test_category_type, 'Leadership and teamwork assessment', 'Participate actively in group activities and demonstrate leadership qualities.', 120),
    ('Personal Interview', 'interview'::test_category_type, 'One-on-one assessment with interviewing officer', 'Be confident, honest, and articulate your thoughts clearly.', 30),
    ('Lecturette', 'lecturette'::test_category_type, 'Public speaking and knowledge demonstration', 'Prepare to speak on given topics for 3 minutes each.', 15),
    ('Planning Exercise', 'planning'::test_category_type, 'Strategic thinking and problem-solving assessment', 'Analyze the situation and provide practical solutions.', 45),
    ('Group Discussion', 'group_discussion'::test_category_type, 'Communication and analytical skills assessment', 'Express your views clearly while respecting others opinions.', 25);
  END IF;
END $$;