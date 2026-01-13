-- Fix RLS policies for tests table - candidates should be able to insert their own tests
CREATE POLICY "Candidates can insert their own tests"
ON public.tests
FOR INSERT 
WITH CHECK (candidate_id = auth.uid());

-- Create payments table for Razorpay integration
CREATE TABLE public.payments (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  razorpay_order_id text,
  razorpay_payment_id text,
  razorpay_signature text,
  amount integer NOT NULL,
  currency text NOT NULL DEFAULT 'INR',
  status text NOT NULL DEFAULT 'pending',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on payments table
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- Create policies for payments table
CREATE POLICY "Users can view their own payments"
ON public.payments
FOR SELECT 
USING (user_id = auth.uid());

CREATE POLICY "Users can insert their own payments"
ON public.payments
FOR INSERT 
WITH CHECK (user_id = auth.uid());

CREATE POLICY "System can update payments"
ON public.payments
FOR UPDATE 
USING (true);

CREATE POLICY "Admins can view all payments"
ON public.payments
FOR SELECT 
USING (get_user_role(auth.uid()) = 'admin'::user_role);

-- Add trigger for payments updated_at
CREATE TRIGGER update_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create notifications table if not exists (for deadline notifications)
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'info',
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on notifications if not already enabled
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Add deadline tracking columns to evaluations table
ALTER TABLE public.evaluations 
ADD COLUMN IF NOT EXISTS deadline timestamp with time zone,
ADD COLUMN IF NOT EXISTS is_overdue boolean DEFAULT false;

-- Create function to check and update overdue evaluations
CREATE OR REPLACE FUNCTION public.check_overdue_evaluations()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Update overdue status for evaluations past deadline
  UPDATE public.evaluations 
  SET is_overdue = true 
  WHERE deadline < now() 
    AND status = 'pending'::evaluation_status 
    AND is_overdue = false;
    
  -- Create notifications for overdue evaluations
  INSERT INTO public.notifications (user_id, title, message, type)
  SELECT 
    '00000000-0000-0000-0000-000000000000'::uuid, -- System admin notification
    'Evaluation Deadline Missed',
    'Teacher ' || p.full_name || ' has missed the deadline for evaluation ID: ' || e.id,
    'warning'
  FROM public.evaluations e
  JOIN public.profiles p ON p.user_id = e.teacher_id
  WHERE e.deadline < now() 
    AND e.status = 'pending'::evaluation_status 
    AND e.is_overdue = false;
END;
$$;