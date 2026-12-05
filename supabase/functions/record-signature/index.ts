import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface RecordSignatureRequest {
  signing_token: string;
  signature_data: string;
  disclosure_initials?: Record<string, string>;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body: RecordSignatureRequest = await req.json();
    const { signing_token, signature_data, disclosure_initials } = body;

    console.log("Recording signature for token:", signing_token?.substring(0, 8) + "...");

    if (!signing_token || !signature_data) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Find the signature record by token
    const { data: signatureRecord, error: fetchError } = await supabase
      .from("verification_signatures")
      .select("*")
      .eq("signing_token", signing_token)
      .single();

    if (fetchError || !signatureRecord) {
      console.error("Signature record not found:", fetchError);
      return new Response(
        JSON.stringify({ error: "Invalid or expired signing link" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check if token has expired
    if (new Date(signatureRecord.token_expires_at) < new Date()) {
      console.log("Token has expired");
      // Update status to expired
      await supabase
        .from("verification_signatures")
        .update({ status: "expired" })
        .eq("id", signatureRecord.id);

      return new Response(
        JSON.stringify({ error: "This signing link has expired. Please request a new one." }),
        { status: 410, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check if already signed
    if (signatureRecord.status === "signed") {
      return new Response(
        JSON.stringify({ error: "This document has already been signed" }),
        { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get signer information from request headers
    const signerIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() 
      || req.headers.get("cf-connecting-ip") 
      || req.headers.get("x-real-ip")
      || "unknown";
    const signerUserAgent = req.headers.get("user-agent") || "unknown";

    console.log("Recording signature from IP:", signerIp);

    // Update the signature record
    const { error: updateError } = await supabase
      .from("verification_signatures")
      .update({
        signed_at: new Date().toISOString(),
        signature_data,
        disclosure_initials: disclosure_initials || null,
        signer_ip_address: signerIp === "unknown" ? null : signerIp,
        signer_user_agent: signerUserAgent,
        status: "signed",
        // Invalidate the token by setting new random one (one-time use)
        signing_token: crypto.randomUUID(),
      })
      .eq("id", signatureRecord.id);

    if (updateError) {
      console.error("Error updating signature:", updateError);
      throw updateError;
    }

    console.log("Signature recorded successfully");

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: "Signature recorded successfully",
        signed_at: new Date().toISOString()
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error: unknown) {
    console.error("Error in record-signature:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
};

serve(handler);
