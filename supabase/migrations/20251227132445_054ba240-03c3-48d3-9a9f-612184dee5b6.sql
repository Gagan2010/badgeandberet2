-- Create atomic coin deduction function for unlock-test with row locking
CREATE OR REPLACE FUNCTION deduct_coins_for_unlock(
  p_user_id UUID,
  p_amount INTEGER,
  p_test_type TEXT
) RETURNS TABLE(success BOOLEAN, new_balance INTEGER, error_message TEXT) AS $$
DECLARE
  v_current_balance INTEGER;
  v_new_balance INTEGER;
BEGIN
  -- Lock row to prevent concurrent modifications
  SELECT wallet_balance INTO v_current_balance
  FROM profiles
  WHERE user_id = p_user_id
  FOR UPDATE;
  
  IF v_current_balance IS NULL THEN
    RETURN QUERY SELECT false::BOOLEAN, 0::INTEGER, 'User profile not found'::TEXT;
    RETURN;
  END IF;
  
  -- Validate sufficient balance
  IF v_current_balance < p_amount THEN
    RETURN QUERY SELECT false::BOOLEAN, v_current_balance, 'Insufficient balance'::TEXT;
    RETURN;
  END IF;
  
  -- Check if already unlocked
  IF EXISTS (SELECT 1 FROM test_unlocks WHERE user_id = p_user_id AND test_type = p_test_type) THEN
    RETURN QUERY SELECT false::BOOLEAN, v_current_balance, 'Already unlocked'::TEXT;
    RETURN;
  END IF;
  
  -- Atomically deduct
  v_new_balance := v_current_balance - p_amount;
  UPDATE profiles SET wallet_balance = v_new_balance WHERE user_id = p_user_id;
  
  -- Create unlock record
  INSERT INTO test_unlocks (user_id, test_type, coins_spent, has_uploaded)
  VALUES (p_user_id, p_test_type, p_amount, false);
  
  -- Log transaction
  INSERT INTO coin_transactions (user_id, coins, amount, transaction_type, status)
  VALUES (p_user_id, -p_amount, p_amount, 'unlock', 'completed');
  
  RETURN QUERY SELECT true::BOOLEAN, v_new_balance, NULL::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create atomic coin addition function for topup-coins with row locking
CREATE OR REPLACE FUNCTION add_coins_atomic(
  p_user_id UUID,
  p_amount INTEGER,
  p_transaction_id UUID
) RETURNS TABLE(success BOOLEAN, new_balance INTEGER, error_message TEXT) AS $$
DECLARE
  v_new_balance INTEGER;
  v_tx_status TEXT;
BEGIN
  -- Check if transaction already completed (idempotency)
  SELECT status INTO v_tx_status
  FROM coin_transactions
  WHERE id = p_transaction_id;
  
  IF v_tx_status = 'completed' THEN
    SELECT wallet_balance INTO v_new_balance FROM profiles WHERE user_id = p_user_id;
    RETURN QUERY SELECT false::BOOLEAN, COALESCE(v_new_balance, 0), 'Transaction already completed'::TEXT;
    RETURN;
  END IF;
  
  -- Lock row and update atomically
  UPDATE profiles
  SET wallet_balance = wallet_balance + p_amount
  WHERE user_id = p_user_id
  RETURNING wallet_balance INTO v_new_balance;
  
  IF v_new_balance IS NULL THEN
    RETURN QUERY SELECT false::BOOLEAN, 0::INTEGER, 'User profile not found'::TEXT;
    RETURN;
  END IF;
  
  -- Mark transaction as completed
  UPDATE coin_transactions
  SET status = 'completed'
  WHERE id = p_transaction_id;
  
  RETURN QUERY SELECT true::BOOLEAN, v_new_balance, NULL::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;