import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { Resend } from "https://esm.sh/resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface SignatureRequest {
  verification_id: string;
  patient_email: string;
  patient_name: string;
  insurance_company: string;
  verification_date: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    if (!resendApiKey) {
      console.error("RESEND_API_KEY not configured");
      throw new Error("Email service not configured");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    
    // Verify the user is authenticated
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create client with user's token to verify ownership
    const supabaseUser = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: userError } = await supabaseUser.auth.getUser();
    if (userError || !user) {
      console.error("Auth error:", userError);
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body: SignatureRequest = await req.json();
    const { verification_id, patient_email, patient_name, insurance_company, verification_date } = body;

    console.log("Sending signature request for verification:", verification_id, "to:", patient_email);

    // Verify user owns this verification
    const { data: verification, error: verificationError } = await supabaseUser
      .from("verifications")
      .select("id, user_id")
      .eq("id", verification_id)
      .single();

    if (verificationError || !verification) {
      console.error("Verification not found or access denied:", verificationError);
      return new Response(
        JSON.stringify({ error: "Verification not found or access denied" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Use service role for creating signature record
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Generate unique signing token
    const signingToken = crypto.randomUUID();
    const tokenExpiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000); // 48 hours

    // Check if there's already a pending signature request
    const { data: existingSignature } = await supabaseAdmin
      .from("verification_signatures")
      .select("id, status")
      .eq("verification_id", verification_id)
      .eq("status", "sent")
      .single();

    if (existingSignature) {
      // Update the existing one with new token
      const { error: updateError } = await supabaseAdmin
        .from("verification_signatures")
        .update({
          signing_token: signingToken,
          token_expires_at: tokenExpiresAt.toISOString(),
          email_sent_at: new Date().toISOString(),
          status: "sent",
        })
        .eq("id", existingSignature.id);

      if (updateError) {
        console.error("Error updating signature record:", updateError);
        throw updateError;
      }
    } else {
      // Create new signature record
      const { error: insertError } = await supabaseAdmin
        .from("verification_signatures")
        .insert({
          verification_id,
          signing_token: signingToken,
          token_expires_at: tokenExpiresAt.toISOString(),
          email_sent_at: new Date().toISOString(),
          status: "sent",
        });

      if (insertError) {
        console.error("Error creating signature record:", insertError);
        throw insertError;
      }
    }

    // Update patient email on verification
    await supabaseAdmin
      .from("verifications")
      .update({ patient_email })
      .eq("id", verification_id);

    // Build signing URL
    const appUrl = Deno.env.get("APP_URL") || "https://benefit-buddy-form.lovable.app";
    const signingUrl = `${appUrl}/sign/${signingToken}`;

    // Send email via Resend
    const resend = new Resend(resendApiKey);
    
    const emailResponse = await resend.emails.send({
      from: "Chiro Specialists <benefits@info.chiropracticspecialistsmn.com>",
      to: [patient_email],
      subject: "Action Required: Chiropractic Benefits Verification",
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #2a9d8f, #1a7f74); padding: 30px; text-align: center; border-radius: 12px 12px 0 0;">
            <img 
              src="https://benefit-buddy-form.lovable.app/images/chiropractic_specialists_logo.jpg" 
              alt="Chiropractic Specialists"
              style="max-height: 60px; width: auto; margin-bottom: 15px;"
            />
            <h1 style="color: white; margin: 0; font-size: 24px;">Insurance Benefits Verification</h1>
          </div>
          
          <div style="background: #ffffff; padding: 30px; border: 1px solid #e0e0e0; border-top: none; border-radius: 0 0 12px 12px;">
            <p style="font-size: 16px; margin-bottom: 20px;">Dear <strong>${patient_name}</strong>,</p>
            
            <p style="font-size: 16px; margin-bottom: 20px;">Your insurance benefits verification is ready for your review and signature.</p>
            
            <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 25px;">
              <h3 style="margin: 0 0 10px 0; color: #2a9d8f; font-size: 14px; text-transform: uppercase;">Verification Details</h3>
              <p style="margin: 5px 0; font-size: 14px;"><strong>Patient:</strong> ${patient_name}</p>
              <p style="margin: 5px 0; font-size: 14px;"><strong>Insurance:</strong> ${insurance_company}</p>
              <p style="margin: 5px 0; font-size: 14px;"><strong>Date:</strong> ${verification_date}</p>
            </div>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${signingUrl}" style="display: inline-block; background: linear-gradient(135deg, #2a9d8f, #1a7f74); color: white; text-decoration: none; padding: 15px 40px; border-radius: 8px; font-weight: 600; font-size: 16px;">
                Review &amp; Sign Document
              </a>
            </div>
            
            <div style="background: #fff3cd; border: 1px solid #ffc107; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
              <p style="margin: 0; font-size: 14px; color: #856404;">
                <strong>⚠️ Important:</strong> This link will expire in 48 hours. Please complete your signature before then.
              </p>
            </div>
            
            <p style="font-size: 14px; color: #666;">If you have any questions about your benefits verification, please contact our office directly.</p>
            
            <hr style="border: none; border-top: 1px solid #e0e0e0; margin: 25px 0;">
            
            <p style="font-size: 12px; color: #999; text-align: center;">
              If you did not expect this email or have concerns, please contact our office.
            </p>
          </div>
        </body>
        </html>
      `,
    });

    console.log("Email sent successfully:", emailResponse);

    return new Response(
      JSON.stringify({ success: true, message: "Signature request sent successfully" }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error: unknown) {
    console.error("Error in send-signature-request:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
};

serve(handler);
