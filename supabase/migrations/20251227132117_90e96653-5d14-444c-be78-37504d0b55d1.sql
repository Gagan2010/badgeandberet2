-- Create atomic coin deduction function with row locking to prevent race conditions
CREATE OR REPLACE FUNCTION deduct_coins_for_test(
  p_user_id UUID,
  p_amount INTEGER,
  p_test_library_id UUID,
  p_category_id UUID
) RETURNS TABLE(success BOOLEAN, new_balance INTEGER, error_message TEXT) AS $$
DECLARE
  v_current_balance INTEGER;
  v_new_balance INTEGER;
BEGIN
  -- Lock row to prevent concurrent modifications (FOR UPDATE)
  SELECT wallet_balance INTO v_current_balance
  FROM profiles
  WHERE user_id = p_user_id
  FOR UPDATE;
  
  -- Check if balance exists
  IF v_current_balance IS NULL THEN
    RETURN QUERY SELECT false::BOOLEAN, 0::INTEGER, 'User profile not found'::TEXT;
    RETURN;
  END IF;
  
  -- Validate sufficient balance
  IF v_current_balance < p_amount THEN
    RETURN QUERY SELECT false::BOOLEAN, v_current_balance, 'Insufficient balance'::TEXT;
    RETURN;
  END IF;
  
  -- Atomically deduct coins
  v_new_balance := v_current_balance - p_amount;
  UPDATE profiles 
  SET wallet_balance = v_new_balance,
      free_tests_used = COALESCE(free_tests_used, 0) + 1
  WHERE user_id = p_user_id;
  
  -- Log the transaction
  INSERT INTO coin_transactions (user_id, coins, amount, transaction_type, status)
  VALUES (p_user_id, -p_amount, p_amount, 'test_submission', 'completed');
  
  RETURN QUERY SELECT true::BOOLEAN, v_new_balance, NULL::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Add constraint to prevent negative wallet balance
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS wallet_balance_non_negative;
ALTER TABLE profiles ADD CONSTRAINT wallet_balance_non_negative CHECK (wallet_balance >= 0);