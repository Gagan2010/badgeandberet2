-- Add wallet_balance to profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS wallet_balance integer NOT NULL DEFAULT 0;

-- Create coin_transactions table for top-up history
CREATE TABLE public.coin_transactions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  amount integer NOT NULL,
  coins integer NOT NULL,
  transaction_type text NOT NULL DEFAULT 'topup',
  razorpay_payment_id text,
  razorpay_order_id text,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.coin_transactions ENABLE ROW LEVEL SECURITY;

-- Policies for coin_transactions
CREATE POLICY "Users can view their own transactions" 
ON public.coin_transactions 
FOR SELECT 
USING (auth.uid() = user_id OR get_user_role(auth.uid()) = 'admin'::user_role);

CREATE POLICY "Service role can manage transactions" 
ON public.coin_transactions 
FOR ALL 
USING (auth.role() = 'service_role'::text);

-- Add has_uploaded column to test_unlocks to track if student uploaded
ALTER TABLE public.test_unlocks 
ADD COLUMN IF NOT EXISTS has_uploaded boolean NOT NULL DEFAULT false;

-- Add coins_spent column to test_unlocks
ALTER TABLE public.test_unlocks 
ADD COLUMN IF NOT EXISTS coins_spent integer NOT NULL DEFAULT 0;