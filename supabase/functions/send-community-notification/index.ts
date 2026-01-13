import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.56.0';
import { Resend } from "https://esm.sh/resend@4.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface NotificationRequest {
  user_id: string;
  post_id: string;
  reply_id?: string;
  type: 'post_reply' | 'nested_reply';
}

const handler = async (req: Request): Promise<Response> => {
  console.log('Community notification function invoked');

  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Authentication check
    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      console.error("Missing authorization header");
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Verify the user token
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (authError || !user) {
      console.error("Invalid token:", authError?.message);
      return new Response(
        JSON.stringify({ error: 'Invalid token' }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    console.log("Authenticated user:", user.id);

    const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

    const { user_id, post_id, reply_id, type }: NotificationRequest = await req.json();
    console.log('Processing notification for:', { user_id, post_id, reply_id, type });

    // Verify that the authenticated user owns the reply they're sending notification for
    if (reply_id) {
      const { data: replyData, error: replyError } = await supabaseClient
        .from('replies')
        .select('user_id')
        .eq('id', reply_id)
        .single();

      if (replyError || !replyData) {
        console.error("Reply not found:", replyError?.message);
        return new Response(
          JSON.stringify({ error: 'Reply not found' }),
          { status: 404, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }

      // User must own the reply they're triggering notification for
      if (replyData.user_id !== user.id) {
        console.error("User does not own this reply");
        return new Response(
          JSON.stringify({ error: 'Unauthorized - you can only send notifications for your own replies' }),
          { status: 403, headers: { "Content-Type": "application/json", ...corsHeaders } }
        );
      }
    }

    // Get the user's email and notification preferences
    const { data: userProfile, error: userError } = await supabaseClient
      .from('profiles')
      .select('email, full_name')
      .eq('user_id', user_id)
      .single();

    if (userError || !userProfile?.email) {
      console.error('Error fetching user profile:', userError);
      return new Response(
        JSON.stringify({ error: 'User profile not found' }),
        { status: 404, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Get post details
    const { data: post, error: postError } = await supabaseClient
      .from('posts')
      .select('title, description')
      .eq('id', post_id)
      .single();

    if (postError || !post) {
      console.error('Error fetching post:', postError);
      return new Response(
        JSON.stringify({ error: 'Post not found' }),
        { status: 404, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Get reply details and replier info
    let replyDetails = null;
    let replierName = '';
    
    if (reply_id) {
      // First get the reply
      const { data: reply, error: replyError } = await supabaseClient
        .from('replies')
        .select('content, user_id')
        .eq('id', reply_id)
        .single();

      if (reply && !replyError) {
        replyDetails = reply;
        
        // Then get the replier's profile
        const { data: replierProfile } = await supabaseClient
          .from('profiles')
          .select('full_name')
          .eq('user_id', reply.user_id)
          .single();
          
        replierName = replierProfile?.full_name || 'Someone';
      }
    }

    // Prepare email content based on notification type
    let subject = '';
    let htmlContent = '';

    if (type === 'post_reply') {
      subject = `New reply on your post: ${post.title}`;
      htmlContent = `
        <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif;">
          <h2 style="color: #2563eb;">New Reply on Your Post</h2>
          <p>Hi ${userProfile.full_name || 'there'},</p>
          <p><strong>${replierName}</strong> replied to your post <strong>"${post.title}"</strong></p>
          ${replyDetails ? `
            <div style="background-color: #f3f4f6; padding: 16px; border-radius: 8px; margin: 16px 0;">
              <p style="margin: 0;"><strong>Reply:</strong></p>
              <p style="margin: 8px 0 0 0;">${replyDetails.content}</p>
            </div>
          ` : ''}
          <div style="background-color: #f9fafb; padding: 16px; border-radius: 8px; margin: 16px 0;">
            <p style="margin: 0;"><strong>Your original post:</strong></p>
            <h3 style="margin: 8px 0 4px 0;">${post.title}</h3>
            <p style="margin: 4px 0 0 0;">${post.description.substring(0, 200)}${post.description.length > 200 ? '...' : ''}</p>
          </div>
          <p style="margin-top: 24px;">
            <a href="${Deno.env.get('SITE_URL') || 'https://your-site.com'}/community" 
               style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">
              View in Community
            </a>
          </p>
          <p style="color: #6b7280; font-size: 14px; margin-top: 24px;">
            You're receiving this because someone replied to your post. You can manage your notification preferences in your account settings.
          </p>
        </div>
      `;
    } else if (type === 'nested_reply') {
      subject = `Someone replied to your comment`;
      htmlContent = `
        <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif;">
          <h2 style="color: #2563eb;">New Reply to Your Comment</h2>
          <p>Hi ${userProfile.full_name || 'there'},</p>
          <p><strong>${replierName}</strong> replied to your comment on the post <strong>"${post.title}"</strong></p>
          ${replyDetails ? `
            <div style="background-color: #f3f4f6; padding: 16px; border-radius: 8px; margin: 16px 0;">
              <p style="margin: 0;"><strong>Their reply:</strong></p>
              <p style="margin: 8px 0 0 0;">${replyDetails.content}</p>
            </div>
          ` : ''}
          <p style="margin-top: 24px;">
            <a href="${Deno.env.get('SITE_URL') || 'https://your-site.com'}/community" 
               style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">
              View in Community
            </a>
          </p>
          <p style="color: #6b7280; font-size: 14px; margin-top: 24px;">
            You're receiving this because someone replied to your comment. You can manage your notification preferences in your account settings.
          </p>
        </div>
      `;
    }

    // Send email using Resend
    const emailResponse = await resend.emails.send({
      from: "SSB Community <community@resend.dev>",
      to: [userProfile.email],
      subject: subject,
      html: htmlContent,
    });

    console.log("Community notification email sent successfully:", emailResponse);

    return new Response(JSON.stringify({ 
      success: true, 
      emailResponse 
    }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });

  } catch (error: any) {
    console.error("Error in send-community-notification function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
