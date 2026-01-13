import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.56.0';
import { Resend } from "https://esm.sh/resend@3.2.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

// Simple validation functions
const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email) && email.length <= 255;
};

const isValidName = (name: string): boolean => {
  return typeof name === 'string' && name.length >= 1 && name.length <= 200;
};

const isValidUUID = (id: string): boolean => {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(id);
};

const sanitizeString = (str: string): string => {
  return str
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .trim();
};

interface NotificationEmailRequest {
  candidateEmail: string;
  candidateName: string;
  testCategory: string;
  evaluationId: string;
}

const handler = async (req: Request): Promise<Response> => {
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

    // Check if user has teacher or admin role using user_roles table
    const { data: roleData, error: roleError } = await supabaseClient
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .single();

    if (roleError || !roleData) {
      console.error("Error fetching role:", roleError?.message);
      return new Response(
        JSON.stringify({ error: 'Insufficient permissions' }),
        { status: 403, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    if (!['teacher', 'admin'].includes(roleData.role)) {
      console.error("User does not have required role:", roleData.role);
      return new Response(
        JSON.stringify({ error: 'Insufficient permissions' }),
        { status: 403, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    console.log("Authenticated user:", user.id, "with role:", roleData.role);

    const body = await req.json();
    
    // Validate required fields exist
    if (!body.candidateEmail || !body.candidateName || !body.testCategory || !body.evaluationId) {
      console.error("Missing required fields:", { 
        hasEmail: !!body.candidateEmail, 
        hasName: !!body.candidateName, 
        hasCategory: !!body.testCategory,
        hasEvaluationId: !!body.evaluationId 
      });
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const { candidateEmail, candidateName, testCategory, evaluationId } = body as NotificationEmailRequest;

    // Validate email format
    if (!isValidEmail(candidateEmail)) {
      console.error("Invalid email format:", candidateEmail);
      return new Response(
        JSON.stringify({ error: "Invalid email format" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Validate name
    if (!isValidName(candidateName)) {
      console.error("Invalid candidate name:", candidateName);
      return new Response(
        JSON.stringify({ error: "Invalid candidate name" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Validate testCategory
    if (typeof testCategory !== 'string' || testCategory.length === 0 || testCategory.length > 100) {
      console.error("Invalid test category:", testCategory);
      return new Response(
        JSON.stringify({ error: "Invalid test category" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Validate evaluationId (should be UUID)
    if (!isValidUUID(evaluationId)) {
      console.error("Invalid evaluation ID:", evaluationId);
      return new Response(
        JSON.stringify({ error: "Invalid evaluation ID" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Sanitize strings for HTML output
    const safeName = sanitizeString(candidateName);
    const safeCategory = sanitizeString(testCategory);

    console.log("Sending notification email to:", candidateEmail);

    const emailResponse = await resend.emails.send({
      from: "BadgeAndBeret <noreply@badgeandberet.com>",
      to: [candidateEmail],
      subject: "Your Test Has Been Evaluated - BadgeAndBeret",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #2563eb; margin: 0;">BadgeAndBeret</h1>
            <p style="color: #6b7280; margin: 5px 0;">SSB Preparation Excellence</p>
          </div>
          
          <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h2 style="color: #1f2937; margin-top: 0;">Test Evaluation Complete!</h2>
            <p style="color: #4b5563; margin-bottom: 15px;">Dear ${safeName},</p>
            <p style="color: #4b5563; margin-bottom: 15px;">
              Great news! Your <strong>${safeCategory}</strong> test has been evaluated by our expert faculty.
            </p>
            <p style="color: #4b5563; margin-bottom: 15px;">
              You can now log in to your BadgeAndBeret portal to view the evaluated test, feedback, and your performance score.
            </p>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="https://badgeandberet.com/dashboard/candidate" 
               style="background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; font-weight: bold;">
              View Your Results
            </a>
          </div>
          
          <div style="background: #fef3c7; padding: 15px; border-radius: 6px; margin: 20px 0;">
            <h3 style="color: #92400e; margin-top: 0; font-size: 16px;">Next Steps:</h3>
            <ul style="color: #92400e; margin: 10px 0; padding-left: 20px;">
              <li>Review your evaluated test and feedback</li>
              <li>Focus on areas highlighted for improvement</li>
              <li>Continue practicing with our expert guidance</li>
              <li>Schedule additional tests as needed</li>
            </ul>
          </div>
          
          <div style="border-top: 1px solid #e5e7eb; padding-top: 20px; margin-top: 30px; text-align: center;">
            <p style="color: #6b7280; font-size: 14px; margin: 0;">
              This is an automated notification from BadgeAndBeret.<br>
              If you have any questions, please contact our support team.
            </p>
            <p style="color: #6b7280; font-size: 12px; margin: 10px 0 0 0;">
              © 2024 BadgeAndBeret. Built for excellence in defense preparation.
            </p>
          </div>
        </div>
      `,
    });

    console.log("Email sent successfully:", emailResponse);

    return new Response(JSON.stringify({ success: true, emailResponse }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error in send-notification-email function:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
