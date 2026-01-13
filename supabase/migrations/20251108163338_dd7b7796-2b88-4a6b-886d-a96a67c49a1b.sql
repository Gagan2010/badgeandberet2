-- Create test_library table to store individual tests within categories
CREATE TABLE IF NOT EXISTS public.test_library (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES public.test_categories(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  difficulty_level TEXT NOT NULL CHECK (difficulty_level IN ('easy', 'medium', 'hard')),
  video_url TEXT NOT NULL,
  duration_minutes INTEGER DEFAULT 60,
  instructions TEXT,
  is_active BOOLEAN DEFAULT true,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Add index for faster queries
CREATE INDEX idx_test_library_category ON public.test_library(category_id);
CREATE INDEX idx_test_library_difficulty ON public.test_library(difficulty_level);
CREATE INDEX idx_test_library_active ON public.test_library(is_active);

-- Update tests table to reference test_library instead of just category
ALTER TABLE public.tests ADD COLUMN IF NOT EXISTS test_library_id UUID REFERENCES public.test_library(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_tests_library ON public.tests(test_library_id);

-- Enable RLS
ALTER TABLE public.test_library ENABLE ROW LEVEL SECURITY;

-- RLS Policies for test_library
CREATE POLICY "Anyone can view active tests"
  ON public.test_library
  FOR SELECT
  USING (is_active = true OR get_user_role(auth.uid()) = 'admin');

CREATE POLICY "Admins can manage test library"
  ON public.test_library
  FOR ALL
  USING (get_user_role(auth.uid()) = 'admin');

-- Add trigger for updated_at
CREATE TRIGGER update_test_library_updated_at
  BEFORE UPDATE ON public.test_library
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();