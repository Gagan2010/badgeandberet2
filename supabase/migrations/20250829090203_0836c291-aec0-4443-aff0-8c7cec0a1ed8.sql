-- Fix payment table RLS policies for enhanced security
-- Remove existing policies first
DROP POLICY IF EXISTS "Users can view their own payments" ON public.payments;
DROP POLICY IF EXISTS "Users can create their own payments" ON public.payments;
DROP POLICY IF EXISTS "Admins can update payments" ON public.payments;

-- Create secure RLS policies for payments table

-- SELECT: Users can view their own payments, admins can view all payments
CREATE POLICY "Users can view their own payments"
ON public.payments
FOR SELECT
USING (
  (auth.uid() = user_id) OR 
  (public.get_user_role(auth.uid()) = 'admin')
);

-- INSERT: Only service role can create payments (via edge functions)
-- This prevents users from directly creating payment records
CREATE POLICY "Service role can create payments"
ON public.payments
FOR INSERT
WITH CHECK (
  auth.role() = 'service_role'
);

-- UPDATE: Only service role can update payments (via edge functions)
-- This prevents unauthorized modification of payment status/data
CREATE POLICY "Service role can update payments"
ON public.payments
FOR UPDATE
USING (
  auth.role() = 'service_role'
);

-- DELETE: Keep existing restriction - no deletes allowed
-- Payment records should be preserved for audit trail