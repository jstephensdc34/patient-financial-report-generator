export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      covered_services: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      disclosures: {
        Row: {
          content: string
          created_at: string
          id: string
          is_active: boolean
          is_default: boolean
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          title: string
          updated_at?: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      fee_schedules: {
        Row: {
          created_at: string
          fee_amount: number | null
          id: string
          insurance_company_id: string
          is_covered: boolean
          procedure_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fee_amount?: number | null
          id?: string
          insurance_company_id: string
          is_covered?: boolean
          procedure_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          fee_amount?: number | null
          id?: string
          insurance_company_id?: string
          is_covered?: boolean
          procedure_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fee_schedules_insurance_company_id_fkey"
            columns: ["insurance_company_id"]
            isOneToOne: false
            referencedRelation: "insurance_companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fee_schedules_procedure_id_fkey"
            columns: ["procedure_id"]
            isOneToOne: false
            referencedRelation: "procedures"
            referencedColumns: ["id"]
          },
        ]
      }
      insurance_companies: {
        Row: {
          created_at: string
          default_covered_acupuncture: boolean | null
          default_covered_exams: boolean | null
          default_covered_extraspinal_adjustment: boolean | null
          default_covered_massage: boolean | null
          default_covered_services: Json | null
          default_covered_spinal_adjustment: boolean | null
          default_covered_therapies: boolean | null
          default_covered_xrays: boolean | null
          id: string
          name: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_covered_acupuncture?: boolean | null
          default_covered_exams?: boolean | null
          default_covered_extraspinal_adjustment?: boolean | null
          default_covered_massage?: boolean | null
          default_covered_services?: Json | null
          default_covered_spinal_adjustment?: boolean | null
          default_covered_therapies?: boolean | null
          default_covered_xrays?: boolean | null
          id?: string
          name: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          default_covered_acupuncture?: boolean | null
          default_covered_exams?: boolean | null
          default_covered_extraspinal_adjustment?: boolean | null
          default_covered_massage?: boolean | null
          default_covered_services?: Json | null
          default_covered_spinal_adjustment?: boolean | null
          default_covered_therapies?: boolean | null
          default_covered_xrays?: boolean | null
          id?: string
          name?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      practice_settings: {
        Row: {
          address: string
          contact_email: string
          default_gfe_disclaimer: string
          email_body_template: string
          email_signature: string
          email_signature_enabled: boolean
          email_subject_template: string
          id: boolean
          logo_url: string
          phone: string
          practice_name: string
          privacy_mode: boolean
          public_app_url: string
          retention_days: number
          tagline: string
          updated_at: string
          website_url: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          contact_email?: string
          default_gfe_disclaimer?: string
          email_body_template?: string
          email_signature?: string
          email_signature_enabled?: boolean
          email_subject_template?: string
          id?: boolean
          logo_url?: string
          phone?: string
          practice_name?: string
          privacy_mode?: boolean
          public_app_url?: string
          retention_days?: number
          tagline?: string
          updated_at?: string
          website_url?: string
        }
        Update: {
          address?: string
          contact_email?: string
          default_gfe_disclaimer?: string
          email_body_template?: string
          email_signature?: string
          email_signature_enabled?: boolean
          email_subject_template?: string
          id?: boolean
          logo_url?: string
          phone?: string
          practice_name?: string
          privacy_mode?: boolean
          public_app_url?: string
          retention_days?: number
          tagline?: string
          updated_at?: string
          website_url?: string
        }
        Relationships: []
      }
      procedures: {
        Row: {
          baseline_cost: number
          cpt_code: string
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          baseline_cost?: number
          cpt_code: string
          created_at?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          baseline_cost?: number
          cpt_code?: string
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string | null
          email: string | null
          full_name: string | null
          id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      shared_report_snapshots: {
        Row: {
          created_at: string
          expires_at: string
          html: string
          id: string
          report_type: string
          revoked_at: string | null
          token_hash: string
          treatment_plan_id: string | null
          user_id: string
          verification_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          html: string
          id?: string
          report_type: string
          revoked_at?: string | null
          token_hash: string
          treatment_plan_id?: string | null
          user_id: string
          verification_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          html?: string
          id?: string
          report_type?: string
          revoked_at?: string | null
          token_hash?: string
          treatment_plan_id?: string | null
          user_id?: string
          verification_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shared_report_snapshots_treatment_plan_id_fkey"
            columns: ["treatment_plan_id"]
            isOneToOne: false
            referencedRelation: "treatment_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shared_report_snapshots_verification_id_fkey"
            columns: ["verification_id"]
            isOneToOne: false
            referencedRelation: "verifications"
            referencedColumns: ["id"]
          },
        ]
      }
      treatment_plan_procedures: {
        Row: {
          created_at: string
          id: string
          procedure_id: string
          sort_order: number
          treatment_plan_id: string
          visit_count: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          procedure_id: string
          sort_order?: number
          treatment_plan_id: string
          visit_count?: number
        }
        Update: {
          created_at?: string
          id?: string
          procedure_id?: string
          sort_order?: number
          treatment_plan_id?: string
          visit_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "treatment_plan_procedures_procedure_id_fkey"
            columns: ["procedure_id"]
            isOneToOne: false
            referencedRelation: "procedures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treatment_plan_procedures_treatment_plan_id_fkey"
            columns: ["treatment_plan_id"]
            isOneToOne: false
            referencedRelation: "treatment_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      treatment_plan_template_procedures: {
        Row: {
          created_at: string
          id: string
          procedure_id: string
          sort_order: number
          template_id: string
          visit_count: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          procedure_id: string
          sort_order?: number
          template_id: string
          visit_count?: number
        }
        Update: {
          created_at?: string
          id?: string
          procedure_id?: string
          sort_order?: number
          template_id?: string
          visit_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "treatment_plan_template_procedures_procedure_id_fkey"
            columns: ["procedure_id"]
            isOneToOne: false
            referencedRelation: "procedures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "treatment_plan_template_procedures_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "treatment_plan_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      treatment_plan_templates: {
        Row: {
          created_at: string
          id: string
          name: string
          updated_at: string
          visits_per_week: number
          weeks: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          updated_at?: string
          visits_per_week?: number
          weeks?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
          visits_per_week?: number
          weeks?: number
        }
        Relationships: []
      }
      treatment_plans: {
        Row: {
          created_at: string
          id: string
          include_payment_options: boolean
          installment_count: number
          is_good_faith_estimate: boolean
          notes: string | null
          pay_in_full_discount_percent: number
          total_visits: number
          updated_at: string
          user_id: string
          verification_id: string
          visits_per_week: number
          weeks: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          include_payment_options?: boolean
          installment_count?: number
          is_good_faith_estimate?: boolean
          notes?: string | null
          pay_in_full_discount_percent?: number
          total_visits?: number
          updated_at?: string
          user_id: string
          verification_id: string
          visits_per_week?: number
          weeks?: number
        }
        Update: {
          created_at?: string
          id?: string
          include_payment_options?: boolean
          installment_count?: number
          is_good_faith_estimate?: boolean
          notes?: string | null
          pay_in_full_discount_percent?: number
          total_visits?: number
          updated_at?: string
          user_id?: string
          verification_id?: string
          visits_per_week?: number
          weeks?: number
        }
        Relationships: [
          {
            foreignKeyName: "treatment_plans_verification_id_fkey"
            columns: ["verification_id"]
            isOneToOne: false
            referencedRelation: "verifications"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      verification_signatures: {
        Row: {
          created_at: string
          disclosure_initials: Json | null
          email_sent_at: string | null
          id: string
          signature_data: string | null
          signed_at: string | null
          signer_ip_address: unknown
          signer_user_agent: string | null
          signing_token: string
          status: Database["public"]["Enums"]["signature_status"]
          token_expires_at: string
          updated_at: string
          verification_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          disclosure_initials?: Json | null
          email_sent_at?: string | null
          id?: string
          signature_data?: string | null
          signed_at?: string | null
          signer_ip_address?: unknown
          signer_user_agent?: string | null
          signing_token: string
          status?: Database["public"]["Enums"]["signature_status"]
          token_expires_at: string
          updated_at?: string
          verification_id: string
        }
        Update: {
          created_at?: string
          disclosure_initials?: Json | null
          email_sent_at?: string | null
          id?: string
          signature_data?: string | null
          signed_at?: string | null
          signer_ip_address?: unknown
          signer_user_agent?: string | null
          signing_token?: string
          status?: Database["public"]["Enums"]["signature_status"]
          token_expires_at?: string
          updated_at?: string
          verification_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "verification_signatures_verification_id_fkey"
            columns: ["verification_id"]
            isOneToOne: false
            referencedRelation: "verifications"
            referencedColumns: ["id"]
          },
        ]
      }
      verifications: {
        Row: {
          acupuncture_coinsurance_percentage: number | null
          acupuncture_copay_amount: number | null
          acupuncture_coverage_period: string | null
          acupuncture_deductible_remaining: number | null
          acupuncture_deductible_total: number | null
          acupuncture_max_dollar_coverage: string | null
          acupuncture_oop_max_remaining: number | null
          acupuncture_oop_max_total: number | null
          acupuncture_visit_limitations: string | null
          additional_comments: string | null
          coinsurance_percentage: number | null
          copay_amount: number | null
          coverage_period: string | null
          covered_acupuncture: boolean | null
          covered_exams: boolean | null
          covered_extraspinal_adjustment: boolean | null
          covered_massage: boolean | null
          covered_services_snapshot: Json | null
          covered_spinal_adjustment: boolean | null
          covered_therapies: boolean | null
          covered_xrays: boolean | null
          created_at: string
          family_deductible_remaining: number | null
          family_deductible_total: number | null
          family_oop_max_remaining: number | null
          family_oop_max_total: number | null
          id: string
          individual_deductible_remaining: number | null
          individual_deductible_total: number | null
          individual_oop_max_remaining: number | null
          individual_oop_max_total: number | null
          insurance_company_id: string | null
          max_dollar_coverage: string | null
          patient_email: string | null
          patient_name: string
          selected_disclosure_ids: string[] | null
          updated_at: string
          user_id: string | null
          verification_date: string
          visit_limitations: string | null
        }
        ComputedFields: never
        Insert: {
          acupuncture_coinsurance_percentage?: number | null
          acupuncture_copay_amount?: number | null
          acupuncture_coverage_period?: string | null
          acupuncture_deductible_remaining?: number | null
          acupuncture_deductible_total?: number | null
          acupuncture_max_dollar_coverage?: string | null
          acupuncture_oop_max_remaining?: number | null
          acupuncture_oop_max_total?: number | null
          acupuncture_visit_limitations?: string | null
          additional_comments?: string | null
          coinsurance_percentage?: number | null
          copay_amount?: number | null
          coverage_period?: string | null
          covered_acupuncture?: boolean | null
          covered_exams?: boolean | null
          covered_extraspinal_adjustment?: boolean | null
          covered_massage?: boolean | null
          covered_services_snapshot?: Json | null
          covered_spinal_adjustment?: boolean | null
          covered_therapies?: boolean | null
          covered_xrays?: boolean | null
          created_at?: string
          family_deductible_remaining?: number | null
          family_deductible_total?: number | null
          family_oop_max_remaining?: number | null
          family_oop_max_total?: number | null
          id?: string
          individual_deductible_remaining?: number | null
          individual_deductible_total?: number | null
          individual_oop_max_remaining?: number | null
          individual_oop_max_total?: number | null
          insurance_company_id?: string | null
          max_dollar_coverage?: string | null
          patient_email?: string | null
          patient_name: string
          selected_disclosure_ids?: string[] | null
          updated_at?: string
          user_id?: string | null
          verification_date?: string
          visit_limitations?: string | null
        }
        Update: {
          acupuncture_coinsurance_percentage?: number | null
          acupuncture_copay_amount?: number | null
          acupuncture_coverage_period?: string | null
          acupuncture_deductible_remaining?: number | null
          acupuncture_deductible_total?: number | null
          acupuncture_max_dollar_coverage?: string | null
          acupuncture_oop_max_remaining?: number | null
          acupuncture_oop_max_total?: number | null
          acupuncture_visit_limitations?: string | null
          additional_comments?: string | null
          coinsurance_percentage?: number | null
          copay_amount?: number | null
          coverage_period?: string | null
          covered_acupuncture?: boolean | null
          covered_exams?: boolean | null
          covered_extraspinal_adjustment?: boolean | null
          covered_massage?: boolean | null
          covered_services_snapshot?: Json | null
          covered_spinal_adjustment?: boolean | null
          covered_therapies?: boolean | null
          covered_xrays?: boolean | null
          created_at?: string
          family_deductible_remaining?: number | null
          family_deductible_total?: number | null
          family_oop_max_remaining?: number | null
          family_oop_max_total?: number | null
          id?: string
          individual_deductible_remaining?: number | null
          individual_deductible_total?: number | null
          individual_oop_max_remaining?: number | null
          individual_oop_max_total?: number | null
          insurance_company_id?: string | null
          max_dollar_coverage?: string | null
          patient_email?: string | null
          patient_name?: string
          selected_disclosure_ids?: string[] | null
          updated_at?: string
          user_id?: string | null
          verification_date?: string
          visit_limitations?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "verifications_insurance_company_id_fkey"
            columns: ["insurance_company_id"]
            isOneToOne: false
            referencedRelation: "insurance_companies"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      approve_staff_account: { Args: { _user_id: string }; Returns: undefined }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "staff"
      signature_status: "pending" | "sent" | "signed" | "expired"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "staff"],
      signature_status: ["pending", "sent", "signed", "expired"],
    },
  },
} as const
