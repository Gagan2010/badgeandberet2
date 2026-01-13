-- Fix coin_transactions RLS policies to properly protect financial data
-- Drop existing RESTRICTIVE policies
DROP POLICY IF EXISTS "Users can view their own transactions" ON public.coin_transactions;
DROP POLICY IF EXISTS "Service role can manage transactions" ON public.coin_transactions;

-- Create PERMISSIVE policies with proper authentication
-- Users can only view their own transactions
CREATE POLICY "Users can view their own transactions"
ON public.coin_transactions
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Admins can view all transactions
CREATE POLICY "Admins can view all transactions"
ON public.coin_transactions
FOR SELECT
TO authenticated
USING (get_user_role(auth.uid()) = 'admin'::user_role);

-- Service role can manage all transactions (for edge functions)
CREATE POLICY "Service role can manage transactions"
ON public.coin_transactions
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);