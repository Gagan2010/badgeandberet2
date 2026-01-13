-- Add RLS policy for admins to insert coin transactions (for adding coins to student wallets)
CREATE POLICY "Admins can insert transactions"
ON public.coin_transactions
FOR INSERT
WITH CHECK (get_user_role(auth.uid()) = 'admin'::user_role);