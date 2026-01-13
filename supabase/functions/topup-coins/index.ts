import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { createHmac } from "https://deno.land/std@0.168.0/node/crypto.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Coin limits
const MIN_COINS = 10
const MAX_COINS = 10000

// Valid actions
const VALID_ACTIONS = ['create-order', 'verify-payment'] as const
type ValidAction = typeof VALID_ACTIONS[number]

// Validation functions
const isValidAction = (action: unknown): action is ValidAction => {
  return typeof action === 'string' && VALID_ACTIONS.includes(action as ValidAction)
}

const isValidCoinsAmount = (coins: unknown): coins is number => {
  const parsed = typeof coins === 'number' ? coins : parseInt(String(coins), 10)
  return !isNaN(parsed) && parsed >= MIN_COINS && parsed <= MAX_COINS && Number.isInteger(parsed)
}

const isValidRazorpayId = (id: unknown): id is string => {
  if (typeof id !== 'string') return false
  // Razorpay order IDs start with 'order_', payment IDs start with 'pay_'
  return /^(order_|pay_)[A-Za-z0-9]{14,20}$/.test(id)
}

const isValidSignature = (signature: unknown): signature is string => {
  if (typeof signature !== 'string') return false
  // Razorpay signature is a 64-character hex string
  return /^[a-f0-9]{64}$/i.test(signature)
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    let body
    try {
      body = await req.json()
    } catch (e) {
      console.error('Invalid JSON body:', e)
      return new Response(
        JSON.stringify({ error: 'Invalid request body' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { action, coins, razorpay_order_id, razorpay_payment_id, razorpay_signature } = body

    // Validate action
    if (!isValidAction(action)) {
      console.error('Invalid action:', action)
      return new Response(
        JSON.stringify({ error: 'Invalid action. Must be one of: ' + VALID_ACTIONS.join(', ') }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const RAZORPAY_KEY_ID = Deno.env.get('RAZORPAY_KEY_ID')
    const RAZORPAY_KEY_SECRET = Deno.env.get('RAZORPAY_KEY_SECRET')
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Get user from auth header
    const authHeader = req.headers.get('authorization')
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    )

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Invalid authentication' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Action: Create order
    if (action === 'create-order') {
      if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
        return new Response(
          JSON.stringify({ error: 'Payment gateway not configured' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Validate coins amount
      if (!isValidCoinsAmount(coins)) {
        console.error('Invalid coins amount:', coins)
        return new Response(
          JSON.stringify({ error: `Invalid coin amount. Must be an integer between ${MIN_COINS} and ${MAX_COINS}` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      const coinsAmount = typeof coins === 'number' ? coins : parseInt(String(coins), 10)

      // Price = coins (1:1 ratio)
      const amount = coinsAmount

      // Create Razorpay order
      const orderResponse = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Basic ' + btoa(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`)
        },
        body: JSON.stringify({
          amount: amount * 100, // in paise
          currency: 'INR',
          receipt: `c_${user.id.slice(0, 8)}_${Date.now() % 1000000000}`
        })
      })

      const order = await orderResponse.json()
      if (order.error) {
        console.error('Razorpay error:', order.error)
        return new Response(
          JSON.stringify({ error: 'Failed to create payment order' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Store pending transaction
      await supabase.from('coin_transactions').insert({
        user_id: user.id,
        amount: amount,
        coins: coinsAmount,
        razorpay_order_id: order.id,
        status: 'pending',
        transaction_type: 'topup'
      })

      console.log('Created order for user:', user.id, 'coins:', coinsAmount)

      return new Response(
        JSON.stringify({ order_id: order.id, key_id: RAZORPAY_KEY_ID, amount: amount }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Action: Verify payment
    if (action === 'verify-payment') {
      if (!RAZORPAY_KEY_SECRET) {
        return new Response(
          JSON.stringify({ error: 'Payment verification not configured' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Validate Razorpay order ID
      if (!isValidRazorpayId(razorpay_order_id)) {
        console.error('Invalid razorpay_order_id:', razorpay_order_id)
        return new Response(
          JSON.stringify({ error: 'Invalid order ID format' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Validate Razorpay payment ID
      if (!isValidRazorpayId(razorpay_payment_id)) {
        console.error('Invalid razorpay_payment_id:', razorpay_payment_id)
        return new Response(
          JSON.stringify({ error: 'Invalid payment ID format' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Validate Razorpay signature
      if (!isValidSignature(razorpay_signature)) {
        console.error('Invalid razorpay_signature format')
        return new Response(
          JSON.stringify({ error: 'Invalid signature format' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Verify signature
      const signatureBody = razorpay_order_id + "|" + razorpay_payment_id
      const expectedSignature = createHmac('sha256', RAZORPAY_KEY_SECRET)
        .update(signatureBody)
        .digest('hex')

      if (expectedSignature !== razorpay_signature) {
        console.error('Signature verification failed')
        return new Response(
          JSON.stringify({ error: 'Payment verification failed' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Get the transaction
      const { data: transaction, error: txError } = await supabase
        .from('coin_transactions')
        .select('*')
        .eq('razorpay_order_id', razorpay_order_id)
        .eq('user_id', user.id)
        .single()

      if (txError || !transaction) {
        console.error('Transaction not found:', txError)
        return new Response(
          JSON.stringify({ error: 'Transaction not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Check if already completed to prevent double-spend
      if (transaction.status === 'completed') {
        console.log('Transaction already completed:', transaction.id)
        return new Response(
          JSON.stringify({ success: true, message: 'Payment already processed', coins_added: transaction.coins }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      // Update razorpay_payment_id first (separate from atomic balance update)
      await supabase
        .from('coin_transactions')
        .update({ razorpay_payment_id })
        .eq('id', transaction.id)

      // Use atomic database function with row locking to prevent race conditions
      const { data: addResult, error: addError } = await supabase.rpc('add_coins_atomic', {
        p_user_id: user.id,
        p_amount: transaction.coins,
        p_transaction_id: transaction.id
      })

      if (addError) {
        console.error('Atomic add coins error:', addError)
        return new Response(
          JSON.stringify({ error: 'Failed to add coins' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      const result = addResult?.[0]
      
      if (!result?.success) {
        // Transaction already completed is actually a success case (idempotency)
        if (result?.error_message === 'Transaction already completed') {
          console.log('Transaction already completed (idempotent):', transaction.id)
          return new Response(
            JSON.stringify({ success: true, message: 'Payment already processed', coins_added: transaction.coins }),
            { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          )
        }
        
        console.error('Add coins failed:', result?.error_message)
        return new Response(
          JSON.stringify({ error: result?.error_message || 'Failed to add coins' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      console.log('Payment verified atomically, coins added:', transaction.coins, 'new balance:', result.new_balance)

      return new Response(
        JSON.stringify({ success: true, coins_added: transaction.coins, new_balance: result.new_balance }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    return new Response(
      JSON.stringify({ error: 'Invalid action' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Error in topup-coins:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
