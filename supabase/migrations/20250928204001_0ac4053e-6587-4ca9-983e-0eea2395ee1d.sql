-- Create support tickets table
CREATE TABLE public.support_tickets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('technical', 'account', 'payment', 'general')),
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  assigned_to UUID REFERENCES auth.users(id),
  resolution TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  resolved_at TIMESTAMP WITH TIME ZONE
);

-- Enable RLS
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their own tickets" 
ON public.support_tickets 
FOR SELECT 
USING (auth.uid() = user_id OR get_user_role(auth.uid()) = ANY(ARRAY['admin'::user_role, 'teacher'::user_role]));

CREATE POLICY "Users can create their own tickets" 
ON public.support_tickets 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own tickets" 
ON public.support_tickets 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all tickets" 
ON public.support_tickets 
FOR ALL 
USING (get_user_role(auth.uid()) = 'admin'::user_role);

-- Create FAQs table
CREATE TABLE public.faqs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('general', 'candidate', 'teacher', 'technical', 'payment')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS for FAQs
ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;

-- Create policy for FAQs (public read, admin write)
CREATE POLICY "Anyone can view active FAQs" 
ON public.faqs 
FOR SELECT 
USING (is_active = true);

CREATE POLICY "Admins can manage FAQs" 
ON public.faqs 
FOR ALL 
USING (get_user_role(auth.uid()) = 'admin'::user_role);

-- Add update trigger for support_tickets
CREATE TRIGGER update_support_tickets_updated_at
  BEFORE UPDATE ON public.support_tickets
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Add update trigger for faqs
CREATE TRIGGER update_faqs_updated_at
  BEFORE UPDATE ON public.faqs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert some sample FAQs
INSERT INTO public.faqs (question, answer, category, order_index) VALUES
('How do I register for SSB tests?', 'To register for SSB tests, go to the candidate portal and click on "Take Test". Select your desired test category and follow the instructions.', 'candidate', 1),
('What documents do I need for SSB preparation?', 'You need a valid ID proof, educational certificates, and passport-size photographs. Specific requirements may vary by test type.', 'candidate', 2),
('How long does test evaluation take?', 'Test evaluation typically takes 2-3 working days. You will receive a notification once your results are ready.', 'candidate', 3),
('How do I evaluate student tests?', 'As a teacher, go to your dashboard and click on "Pending Evaluations". Select a test to review and provide your evaluation and feedback.', 'teacher', 1),
('What criteria should I use for evaluation?', 'Follow the standardized evaluation criteria provided in the test guidelines. Focus on accuracy, presentation, and adherence to instructions.', 'teacher', 2),
('How do I reset my password?', 'Click on "Forgot Password" on the login page and follow the instructions sent to your registered email address.', 'general', 1),
('Is my data secure on this platform?', 'Yes, we use industry-standard encryption and security measures to protect your personal information and test data.', 'general', 2);