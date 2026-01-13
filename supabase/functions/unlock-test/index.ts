import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Validation functions
const isValidTestType = (testType: unknown): testType is string => {
  return typeof testType === 'string' && 
         testType.length > 0 && 
         testType.length <= 50;
};

const sanitizeTestType = (testType: string): string => {
  return testType.toLowerCase().trim().replace(/[^a-z_]/g, '');
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    let body;
    try {
      body = await req.json();
    } catch (e) {
      console.error('Invalid JSON body:', e);
      return new Response(
        JSON.stringify({ error: 'Invalid request body' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { test_type } = body;

    // Validate test_type
    if (!test_type || !isValidTestType(test_type)) {
      console.error('Invalid test type:', test_type);
      return new Response(
        JSON.stringify({ error: 'Invalid test type' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const sanitizedTestType = sanitizeTestType(test_type);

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

    // Fetch token price from test_categories table based on category name
    const { data: categoryData, error: categoryError } = await supabase
      .from('test_categories')
      .select('token_price, category')
      .eq('category', sanitizedTestType)
      .eq('is_active', true)
      .maybeSingle()

    let cost = 50; // Default fallback cost
    
    if (categoryError) {
      console.error('Error fetching category:', categoryError);
      // Continue with default cost
    } else if (categoryData) {
      cost = categoryData.token_price;
      console.log('Found category price:', sanitizedTestType, 'cost:', cost);
    } else {
      console.log('Category not found, using default cost:', sanitizedTestType);
    }

    // Use atomic database function with row locking to prevent race conditions
    const { data: deductResult, error: deductError } = await supabase.rpc('deduct_coins_for_unlock', {
      p_user_id: user.id,
      p_amount: cost,
      p_test_type: sanitizedTestType
    })

    if (deductError) {
      console.error('Deduction error:', deductError)
      return new Response(
        JSON.stringify({ error: 'Failed to process coin deduction' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const result = deductResult?.[0]
    
    if (!result?.success) {
      const errorMsg = result?.error_message || 'Unknown error'
      console.log('Deduction failed:', errorMsg)
      
      if (errorMsg === 'Already unlocked') {
        return new Response(
          JSON.stringify({ error: 'Test already unlocked', already_unlocked: true }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
      
      if (errorMsg === 'Insufficient balance') {
        return new Response(
          JSON.stringify({ 
            error: 'Not enough coins', 
            insufficient_balance: true,
            required: cost,
            current: result?.new_balance || 0
          }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
      
      return new Response(
        JSON.stringify({ error: errorMsg }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('Test unlocked atomically:', sanitizedTestType, 'for user:', user.id, 'cost:', cost, 'new balance:', result.new_balance)

    return new Response(
      JSON.stringify({ success: true, new_balance: result.new_balance, test_type: sanitizedTestType }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Error in unlock-test:', error)
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
