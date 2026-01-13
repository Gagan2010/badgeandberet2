-- Create a table for WAT test configurations
CREATE TABLE public.wat_tests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  word_count INTEGER NOT NULL DEFAULT 60,
  time_per_word_seconds INTEGER NOT NULL DEFAULT 15,
  created_by UUID REFERENCES auth.users(id),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create a table for WAT words
CREATE TABLE public.wat_words (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  test_id UUID NOT NULL REFERENCES public.wat_tests(id) ON DELETE CASCADE,
  word TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on wat_tests
ALTER TABLE public.wat_tests ENABLE ROW LEVEL SECURITY;

-- Enable RLS on wat_words
ALTER TABLE public.wat_words ENABLE ROW LEVEL SECURITY;

-- Policies for wat_tests - admins can do everything, others can read active tests
CREATE POLICY "Anyone can view active wat_tests"
ON public.wat_tests
FOR SELECT
USING (is_active = true);

CREATE POLICY "Admins can manage wat_tests"
ON public.wat_tests
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);

-- Policies for wat_words - anyone can read, admins can manage
CREATE POLICY "Anyone can view wat_words"
ON public.wat_words
FOR SELECT
USING (true);

CREATE POLICY "Admins can manage wat_words"
ON public.wat_words
FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role = 'admin'
  )
);

-- Create indexes for better performance
CREATE INDEX idx_wat_words_test_id ON public.wat_words(test_id);
CREATE INDEX idx_wat_words_order ON public.wat_words(test_id, order_index);

-- Create trigger for updating updated_at on wat_tests
CREATE TRIGGER update_wat_tests_updated_at
BEFORE UPDATE ON public.wat_tests
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();