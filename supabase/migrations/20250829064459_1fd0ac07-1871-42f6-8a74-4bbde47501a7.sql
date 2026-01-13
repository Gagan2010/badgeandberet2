-- Fix the function search path issue by setting proper search_path
CREATE OR REPLACE FUNCTION public.check_overdue_evaluations()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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