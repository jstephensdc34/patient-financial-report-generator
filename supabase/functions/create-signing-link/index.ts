import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface CreateLinkRequest {
  verification_id: string;
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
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

    const body: CreateLinkRequest = await req.json();
    const { verification_id } = body;

    console.log("Creating signing link for verification:", verification_id);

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

    // Use service role for creating/updating signature record
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Check if there's already a signature request (any status except signed)
    const { data: existingSignature } = await supabaseAdmin
      .from("verification_signatures")
      .select("id, status, signing_token, token_expires_at")
      .eq("verification_id", verification_id)
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    let signingToken: string;

    if (existingSignature && existingSignature.status !== "signed") {
      // Check if token is still valid
      const isExpired = new Date(existingSignature.token_expires_at) < new Date();
      
      if (!isExpired) {
        // Reuse existing valid token
        signingToken = existingSignature.signing_token;
      } else {
        // Generate new token for expired one
        signingToken = crypto.randomUUID();
        const tokenExpiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000); // 48 hours

        const { error: updateError } = await supabaseAdmin
          .from("verification_signatures")
          .update({
            signing_token: signingToken,
            token_expires_at: tokenExpiresAt.toISOString(),
            status: "pending",
          })
          .eq("id", existingSignature.id);

        if (updateError) {
          console.error("Error updating signature record:", updateError);
          throw updateError;
        }
      }
    } else if (existingSignature && existingSignature.status === "signed") {
      // Already signed
      return new Response(
        JSON.stringify({ error: "This document has already been signed" }),
        { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    } else {
      // Create new signature record
      signingToken = crypto.randomUUID();
      const tokenExpiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000); // 48 hours

      const { error: insertError } = await supabaseAdmin
        .from("verification_signatures")
        .insert({
          verification_id,
          signing_token: signingToken,
          token_expires_at: tokenExpiresAt.toISOString(),
          status: "pending",
        });

      if (insertError) {
        console.error("Error creating signature record:", insertError);
        throw insertError;
      }
    }

    console.log("Signing link created successfully");

    return new Response(
      JSON.stringify({ success: true, signing_token: signingToken }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error: unknown) {
    console.error("Error in create-signing-link:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
};

serve(handler);
