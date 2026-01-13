import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    
    // Create admin client with service role
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)
    
    // Verify the requesting user is an admin
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'No authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const token = authHeader.replace('Bearer ', '')
    const { data: { user: requestingUser }, error: authError } = await supabaseAdmin.auth.getUser(token)
    
    if (authError || !requestingUser) {
      return new Response(
        JSON.stringify({ error: 'Invalid token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Check if requesting user is admin
    const { data: roleData } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', requestingUser.id)
      .single()

    if (roleData?.role !== 'admin') {
      return new Response(
        JSON.stringify({ error: 'Only admins can delete users' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { userId } = await req.json()
    
    if (!userId) {
      return new Response(
        JSON.stringify({ error: 'User ID is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Prevent self-deletion
    if (userId === requestingUser.id) {
      return new Response(
        JSON.stringify({ error: 'Cannot delete your own account' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Delete related records first
    // Get tests for this user to delete test_responses
    const { data: testsData } = await supabaseAdmin
      .from('tests')
      .select('id')
      .or(`candidate_id.eq.${userId},assigned_teacher_id.eq.${userId}`)

    const testIds = testsData?.map(t => t.id) || []

    if (testIds.length > 0) {
      await supabaseAdmin.from('test_responses').delete().in('test_id', testIds)
      await supabaseAdmin.from('evaluations').delete().in('test_id', testIds)
    }

    // Delete evaluations where user is evaluator
    await supabaseAdmin.from('evaluations').delete().eq('evaluator_id', userId)
    
    // Delete tests
    await supabaseAdmin.from('tests').delete().eq('candidate_id', userId)
    await supabaseAdmin.from('tests').delete().eq('assigned_teacher_id', userId)
    
    // Delete payments
    await supabaseAdmin.from('payments').delete().eq('user_id', userId)
    
    // Delete support tickets
    await supabaseAdmin.from('support_tickets').delete().eq('user_id', userId)
    
    // Delete mentorship requests
    await supabaseAdmin.from('mentorship_requests').delete().eq('candidate_id', userId)
    
    // Delete community posts and replies
    await supabaseAdmin.from('votes').delete().eq('user_id', userId)
    await supabaseAdmin.from('replies').delete().eq('user_id', userId)
    await supabaseAdmin.from('posts').delete().eq('user_id', userId)
    
    // Delete user_roles
    await supabaseAdmin.from('user_roles').delete().eq('user_id', userId)
    
    // Delete profile
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .delete()
      .eq('user_id', userId)

    if (profileError) {
      console.error('Error deleting profile:', profileError)
    }

    // Delete auth user using admin API
    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(userId)
    
    if (deleteError) {
      console.error('Error deleting auth user:', deleteError)
      return new Response(
        JSON.stringify({ error: 'Failed to delete auth user: ' + deleteError.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    return new Response(
      JSON.stringify({ success: true, message: 'User permanently deleted' }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Error:', error)
    const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})