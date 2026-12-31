import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const token = url.searchParams.get("token");

    if (!token) {
      return new Response(
        JSON.stringify({ error: "Missing token" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Fetching verification for token:", token.substring(0, 8) + "...");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Find the signature record by token
    const { data: signatureRecord, error: sigError } = await supabase
      .from("verification_signatures")
      .select("*")
      .eq("signing_token", token)
      .single();

    if (sigError || !signatureRecord) {
      console.error("Token not found:", sigError);
      return new Response(
        JSON.stringify({ error: "Invalid signing link" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Check if token has expired
    if (new Date(signatureRecord.token_expires_at) < new Date()) {
      console.log("Token expired");
      await supabase
        .from("verification_signatures")
        .update({ status: "expired" })
        .eq("id", signatureRecord.id);

      return new Response(
        JSON.stringify({ error: "This signing link has expired" }),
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

    // Get the verification data
    const { data: verification, error: verError } = await supabase
      .from("verifications")
      .select("*")
      .eq("id", signatureRecord.verification_id)
      .single();

    if (verError || !verification) {
      console.error("Verification not found:", verError);
      return new Response(
        JSON.stringify({ error: "Verification not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get insurance company info
    const { data: insuranceCompany } = await supabase
      .from("insurance_companies")
      .select("name, phone")
      .eq("id", verification.insurance_company_id)
      .single();

    // Get all disclosures
    const { data: allDisclosures } = await supabase
      .from("disclosures")
      .select("*")
      .eq("is_active", true);

    // Filter disclosures based on selected_disclosure_ids from verification
    const selectedDisclosures = allDisclosures?.filter(
      (d: { id: string }) => verification.selected_disclosure_ids?.includes(d.id)
    ) || [];

    // Get procedures
    const { data: procedures } = await supabase
      .from("procedures")
      .select("*");

    // Get fee schedules for this insurance company
    const { data: feeSchedules } = await supabase
      .from("fee_schedules")
      .select("*")
      .eq("insurance_company_id", verification.insurance_company_id);

    // Build covered and non-covered services
    const coveredServices = procedures?.filter((p: { id: string }) => {
      const feeItem = feeSchedules?.find((fs: { procedure_id: string }) => fs.procedure_id === p.id);
      return feeItem?.is_covered;
    }).map((p: { id: string; name: string; cpt_code: string }) => {
      const feeItem = feeSchedules?.find((fs: { procedure_id: string }) => fs.procedure_id === p.id);
      return {
        id: p.id,
        name: p.name,
        code: p.cpt_code,
        feeAmount: feeItem?.fee_amount || 0,
      };
    }) || [];

    const nonCoveredServices = procedures?.filter((p: { id: string }) => {
      const feeItem = feeSchedules?.find((fs: { procedure_id: string }) => fs.procedure_id === p.id);
      return !feeItem?.is_covered;
    }).map((p: { id: string; name: string; cpt_code: string; baseline_cost: number }) => ({
      id: p.id,
      name: p.name,
      code: p.cpt_code,
      baselineCost: p.baseline_cost,
    })) || [];

    console.log("Returning full verification data for signing");

    return new Response(
      JSON.stringify({
        verification: {
          id: verification.id,
          patientName: verification.patient_name,
          date: verification.verification_date,
          insuranceCompany: insuranceCompany?.name || "N/A",
          insurancePhone: insuranceCompany?.phone,
          individualDeductible: {
            total: verification.individual_deductible_total,
            remaining: verification.individual_deductible_remaining,
          },
          familyDeductible: {
            total: verification.family_deductible_total,
            remaining: verification.family_deductible_remaining,
          },
          coInsurance: verification.coinsurance_percentage,
          copay: verification.copay_amount,
          individualOOPMax: {
            total: verification.individual_oop_max_total,
            remaining: verification.individual_oop_max_remaining,
          },
          familyOOPMax: {
            total: verification.family_oop_max_total,
            remaining: verification.family_oop_max_remaining,
          },
          visitLimit: verification.visit_limitations,
          maxDollarCoverage: verification.max_dollar_coverage,
          coveragePeriod: verification.coverage_period,
          additionalComments: verification.additional_comments,
          coveredServicesSnapshot: verification.covered_services_snapshot,
          coveredServices: {
            exams: verification.covered_exams,
            xrays: verification.covered_xrays,
            therapies: verification.covered_therapies,
            massage: verification.covered_massage,
            spinalAdjustment: verification.covered_spinal_adjustment,
            extraspinalAdjustment: verification.covered_extraspinal_adjustment,
            acupuncture: verification.covered_acupuncture,
          },
          acupuncture: verification.acupuncture_deductible_total !== null ? {
            deductible: {
              total: verification.acupuncture_deductible_total,
              remaining: verification.acupuncture_deductible_remaining,
            },
            oopMax: {
              total: verification.acupuncture_oop_max_total,
              remaining: verification.acupuncture_oop_max_remaining,
            },
            coInsurance: verification.acupuncture_coinsurance_percentage,
            copay: verification.acupuncture_copay_amount,
            visitLimit: verification.acupuncture_visit_limitations,
            maxDollarCoverage: verification.acupuncture_max_dollar_coverage,
            coveragePeriod: verification.acupuncture_coverage_period,
          } : null,
        },
        disclosures: selectedDisclosures.map((d: { id: string; title: string; content: string }) => ({
          id: d.id,
          title: d.title,
          content: d.content,
        })),
        coveredServicesList: coveredServices,
        nonCoveredServicesList: nonCoveredServices,
        expiresAt: signatureRecord.token_expires_at,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error: unknown) {
    console.error("Error in get-verification-for-signing:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
};

serve(handler);
