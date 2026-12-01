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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      accounts: {
        Row: {
          address1: string | null
          address2: string | null
          city: string | null
          commission_model: string
          country: string | null
          created_at: string
          id: string
          kurv_per_txn_fee: number | null
          kurv_residual_split: number | null
          kurv_volume_rate_pct: number | null
          name: string
          nmi_merchant_id: string | null
          referrer_id: string | null
          state: string | null
          status: string | null
          tenant_id: string
          updated_at: string
          website: string | null
          zip: string | null
        }
        ComputedFields: never
        Insert: {
          address1?: string | null
          address2?: string | null
          city?: string | null
          commission_model?: string
          country?: string | null
          created_at?: string
          id?: string
          kurv_per_txn_fee?: number | null
          kurv_residual_split?: number | null
          kurv_volume_rate_pct?: number | null
          name: string
          nmi_merchant_id?: string | null
          referrer_id?: string | null
          state?: string | null
          status?: string | null
          tenant_id?: string
          updated_at?: string
          website?: string | null
          zip?: string | null
        }
        Update: {
          address1?: string | null
          address2?: string | null
          city?: string | null
          commission_model?: string
          country?: string | null
          created_at?: string
          id?: string
          kurv_per_txn_fee?: number | null
          kurv_residual_split?: number | null
          kurv_volume_rate_pct?: number | null
          name?: string
          nmi_merchant_id?: string | null
          referrer_id?: string | null
          state?: string | null
          status?: string | null
          tenant_id?: string
          updated_at?: string
          website?: string | null
          zip?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "accounts_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "referrer_balances"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "accounts_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "referrers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accounts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      action_items: {
        Row: {
          assigned_to: string[]
          attachment_name: string | null
          attachment_size: number | null
          attachment_type: string | null
          attachment_url: string | null
          completed: boolean
          completed_at: string | null
          created_at: string
          created_by: string
          created_by_email: string
          id: string
          sort_order: number
          tenant_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string[]
          attachment_name?: string | null
          attachment_size?: number | null
          attachment_type?: string | null
          attachment_url?: string | null
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          created_by: string
          created_by_email: string
          id?: string
          sort_order?: number
          tenant_id?: string
          title: string
        }
        Update: {
          assigned_to?: string[]
          attachment_name?: string | null
          attachment_size?: number | null
          attachment_type?: string | null
          attachment_url?: string | null
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          created_by?: string
          created_by_email?: string
          id?: string
          sort_order?: number
          tenant_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "action_items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      activities: {
        Row: {
          assigned_to: string | null
          created_at: string
          description: string | null
          due_at: string | null
          id: string
          opportunity_id: string
          tenant_id: string
          type: string
          user_email: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          created_at?: string
          description?: string | null
          due_at?: string | null
          id?: string
          opportunity_id: string
          tenant_id?: string
          type: string
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          assigned_to?: string | null
          created_at?: string
          description?: string | null
          due_at?: string | null
          id?: string
          opportunity_id?: string
          tenant_id?: string
          type?: string
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "activities_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_popup_acknowledgments: {
        Row: {
          acknowledged_at: string
          id: string
          popup_id: string
          tenant_id: string
          user_email: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          acknowledged_at?: string
          id?: string
          popup_id: string
          tenant_id?: string
          user_email: string
          user_id: string
        }
        Update: {
          acknowledged_at?: string
          id?: string
          popup_id?: string
          tenant_id?: string
          user_email?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_popup_acknowledgments_popup_id_fkey"
            columns: ["popup_id"]
            isOneToOne: false
            referencedRelation: "admin_popups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_popup_acknowledgments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_popups: {
        Row: {
          content: string
          created_at: string
          created_by: string
          created_by_email: string
          expires_at: string | null
          id: string
          is_active: boolean
          min_display_seconds: number
          tenant_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          created_by: string
          created_by_email: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          min_display_seconds?: number
          tenant_id?: string
          title: string
        }
        Update: {
          content?: string
          created_at?: string
          created_by?: string
          created_by_email?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          min_display_seconds?: number
          tenant_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_popups_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      agenda_items: {
        Row: {
          admin_notes: string | null
          category: string
          created_at: string
          description: string | null
          id: string
          status: string
          submitted_by: string
          submitted_by_email: string
          tenant_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          status?: string
          submitted_by: string
          submitted_by_email: string
          tenant_id?: string
          title: string
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          status?: string
          submitted_by?: string
          submitted_by_email?: string
          tenant_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agenda_items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      application_documents: {
        Row: {
          application_id: string
          content_type: string | null
          created_at: string
          document_type: string
          file_name: string
          file_path: string
          file_size: number | null
          id: string
          ip_address: string | null
          tenant_id: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          application_id: string
          content_type?: string | null
          created_at?: string
          document_type?: string
          file_name: string
          file_path: string
          file_size?: number | null
          id?: string
          ip_address?: string | null
          tenant_id?: string
          user_agent?: string | null
        }
        Update: {
          application_id?: string
          content_type?: string | null
          created_at?: string
          document_type?: string
          file_name?: string
          file_path?: string
          file_size?: number | null
          id?: string
          ip_address?: string | null
          tenant_id?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "application_documents_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "application_documents_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      application_secrets: {
        Row: {
          account_enc: string | null
          application_id: string
          created_at: string
          key_version: number | null
          purged_at: string | null
          routing_enc: string | null
          ssn_enc: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          account_enc?: string | null
          application_id: string
          created_at?: string
          key_version?: number | null
          purged_at?: string | null
          routing_enc?: string | null
          ssn_enc?: string | null
          tenant_id?: string
        }
        Update: {
          account_enc?: string | null
          application_id?: string
          created_at?: string
          key_version?: number | null
          purged_at?: string | null
          routing_enc?: string | null
          ssn_enc?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "application_secrets_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: true
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "application_secrets_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      applications: {
        Row: {
          accepted_cards: string | null
          address: string | null
          address2: string | null
          avg_ticket: string | null
          business_structure: string | null
          business_type: string | null
          city: string | null
          company_name: string | null
          created_at: string
          current_processor: string | null
          date_established: string | null
          dba_name: string | null
          ecommerce_percent: string | null
          email: string
          federal_tax_id: string | null
          full_name: string
          high_ticket: string | null
          id: string
          in_person_percent: string | null
          keyed_percent: string | null
          legal_name: string | null
          message: string | null
          monthly_volume: string | null
          nature_of_business: string | null
          notes: string | null
          owner_address: string | null
          owner_city: string | null
          owner_dob: string | null
          owner_name: string | null
          owner_ssn_last4: string | null
          owner_state: string | null
          owner_title: string | null
          owner_zip: string | null
          phone: string | null
          portal_merchant_id: string | null
          products: string | null
          raw_portal_data: Json | null
          referral_source: string | null
          referrer_id: string | null
          service_type: string | null
          source: string | null
          state: string | null
          state_of_incorporation: string | null
          status: string | null
          submitted_at: string | null
          tenant_id: string
          underwriting_status: string | null
          updated_at: string
          website: string | null
          zip: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_cards?: string | null
          address?: string | null
          address2?: string | null
          avg_ticket?: string | null
          business_structure?: string | null
          business_type?: string | null
          city?: string | null
          company_name?: string | null
          created_at?: string
          current_processor?: string | null
          date_established?: string | null
          dba_name?: string | null
          ecommerce_percent?: string | null
          email: string
          federal_tax_id?: string | null
          full_name: string
          high_ticket?: string | null
          id?: string
          in_person_percent?: string | null
          keyed_percent?: string | null
          legal_name?: string | null
          message?: string | null
          monthly_volume?: string | null
          nature_of_business?: string | null
          notes?: string | null
          owner_address?: string | null
          owner_city?: string | null
          owner_dob?: string | null
          owner_name?: string | null
          owner_ssn_last4?: string | null
          owner_state?: string | null
          owner_title?: string | null
          owner_zip?: string | null
          phone?: string | null
          portal_merchant_id?: string | null
          products?: string | null
          raw_portal_data?: Json | null
          referral_source?: string | null
          referrer_id?: string | null
          service_type?: string | null
          source?: string | null
          state?: string | null
          state_of_incorporation?: string | null
          status?: string | null
          submitted_at?: string | null
          tenant_id?: string
          underwriting_status?: string | null
          updated_at?: string
          website?: string | null
          zip?: string | null
        }
        Update: {
          accepted_cards?: string | null
          address?: string | null
          address2?: string | null
          avg_ticket?: string | null
          business_structure?: string | null
          business_type?: string | null
          city?: string | null
          company_name?: string | null
          created_at?: string
          current_processor?: string | null
          date_established?: string | null
          dba_name?: string | null
          ecommerce_percent?: string | null
          email?: string
          federal_tax_id?: string | null
          full_name?: string
          high_ticket?: string | null
          id?: string
          in_person_percent?: string | null
          keyed_percent?: string | null
          legal_name?: string | null
          message?: string | null
          monthly_volume?: string | null
          nature_of_business?: string | null
          notes?: string | null
          owner_address?: string | null
          owner_city?: string | null
          owner_dob?: string | null
          owner_name?: string | null
          owner_ssn_last4?: string | null
          owner_state?: string | null
          owner_title?: string | null
          owner_zip?: string | null
          phone?: string | null
          portal_merchant_id?: string | null
          products?: string | null
          raw_portal_data?: Json | null
          referral_source?: string | null
          referrer_id?: string | null
          service_type?: string | null
          source?: string | null
          state?: string | null
          state_of_incorporation?: string | null
          status?: string | null
          submitted_at?: string | null
          tenant_id?: string
          underwriting_status?: string | null
          updated_at?: string
          website?: string | null
          zip?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "applications_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "referrer_balances"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "applications_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "referrers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "applications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_entries: {
        Row: {
          audit_date: string
          created_at: string
          description: string
          expected_outcome: string
          id: string
          item_id: string
          prompt: string
          resolved_at: string | null
          resolved_by: string | null
          status: string
          tenant_id: string
          title: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          audit_date?: string
          created_at?: string
          description?: string
          expected_outcome?: string
          id?: string
          item_id: string
          prompt?: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          tenant_id?: string
          title: string
          type?: string
          updated_at?: string
        }
        Update: {
          audit_date?: string
          created_at?: string
          description?: string
          expected_outcome?: string
          id?: string
          item_id?: string
          prompt?: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          tenant_id?: string
          title?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_entries_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      backup_change_queue: {
        Row: {
          created_at: string
          flushed_at: string | null
          id: number
          op: string
          payload: NonNullable<Json>
          row_pk: string | null
          table_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          flushed_at?: string | null
          id?: number
          op: string
          payload: NonNullable<Json>
          row_pk?: string | null
          table_name: string
        }
        Update: {
          created_at?: string
          flushed_at?: string | null
          id?: number
          op?: string
          payload?: NonNullable<Json>
          row_pk?: string | null
          table_name?: string
        }
        Relationships: []
      }
      backup_runs: {
        Row: {
          bytes: number | null
          drive_file_id: string | null
          drive_file_name: string | null
          drive_web_link: string | null
          duration_ms: number | null
          error: string | null
          finished_at: string | null
          id: string
          kind: string
          rows_flushed: number | null
          started_at: string
          status: string
          table_counts: Json | null
          triggered_by: string | null
        }
        ComputedFields: never
        Insert: {
          bytes?: number | null
          drive_file_id?: string | null
          drive_file_name?: string | null
          drive_web_link?: string | null
          duration_ms?: number | null
          error?: string | null
          finished_at?: string | null
          id?: string
          kind: string
          rows_flushed?: number | null
          started_at?: string
          status: string
          table_counts?: Json | null
          triggered_by?: string | null
        }
        Update: {
          bytes?: number | null
          drive_file_id?: string | null
          drive_file_name?: string | null
          drive_web_link?: string | null
          duration_ms?: number | null
          error?: string | null
          finished_at?: string | null
          id?: string
          kind?: string
          rows_flushed?: number | null
          started_at?: string
          status?: string
          table_counts?: Json | null
          triggered_by?: string | null
        }
        Relationships: []
      }
      bank_accounts: {
        Row: {
          account_holder_name: string | null
          account_last4: string | null
          application_id: string
          bank_name: string | null
          created_at: string
          id: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_holder_name?: string | null
          account_last4?: string | null
          application_id: string
          bank_name?: string | null
          created_at?: string
          id?: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          account_holder_name?: string | null
          account_last4?: string | null
          application_id?: string
          bank_name?: string | null
          created_at?: string
          id?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bank_accounts_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: true
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bank_accounts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      beneficial_owners: {
        Row: {
          address_city: string | null
          address_country: string | null
          address_line1: string | null
          address_state: string | null
          address_zip: string | null
          created_at: string
          date_of_birth: string | null
          full_name: string
          id: string
          opportunity_id: string
          ownership_percentage: number
          tenant_id: string
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address_city?: string | null
          address_country?: string | null
          address_line1?: string | null
          address_state?: string | null
          address_zip?: string | null
          created_at?: string
          date_of_birth?: string | null
          full_name: string
          id?: string
          opportunity_id: string
          ownership_percentage: number
          tenant_id?: string
          title?: string | null
          updated_at?: string
        }
        Update: {
          address_city?: string | null
          address_country?: string | null
          address_line1?: string | null
          address_state?: string | null
          address_zip?: string | null
          created_at?: string
          date_of_birth?: string | null
          full_name?: string
          id?: string
          opportunity_id?: string
          ownership_percentage?: number
          tenant_id?: string
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "beneficial_owners_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "beneficial_owners_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_doc_sequences: {
        Row: {
          doc_type: string
          last_value: number
          year: number
        }
        ComputedFields: never
        Insert: {
          doc_type: string
          last_value?: number
          year: number
        }
        Update: {
          doc_type?: string
          last_value?: number
          year?: number
        }
        Relationships: []
      }
      billing_documents: {
        Row: {
          account_id: string
          amount_paid: number
          ancillary_fees: NonNullable<Json>
          billing_cycle: string | null
          created_at: string
          created_by: string | null
          currency: string
          doc_number: string
          doc_type: string
          due_date: string | null
          gateway_tier: string | null
          id: string
          issued_date: string
          line_items: NonNullable<Json>
          merchant_email: string | null
          merchant_name: string | null
          merchant_phone: string | null
          notes: string | null
          opportunity_id: string | null
          paid_date: string | null
          pdf_path: string | null
          period_end: string | null
          period_start: string | null
          sender: Json | null
          sent_at: string | null
          sent_to: string[] | null
          status: string
          subtotal: number
          tax: number
          tenant_id: string
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          amount_paid?: number
          ancillary_fees?: NonNullable<Json>
          billing_cycle?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          doc_number: string
          doc_type: string
          due_date?: string | null
          gateway_tier?: string | null
          id?: string
          issued_date?: string
          line_items?: NonNullable<Json>
          merchant_email?: string | null
          merchant_name?: string | null
          merchant_phone?: string | null
          notes?: string | null
          opportunity_id?: string | null
          paid_date?: string | null
          pdf_path?: string | null
          period_end?: string | null
          period_start?: string | null
          sender?: Json | null
          sent_at?: string | null
          sent_to?: string[] | null
          status?: string
          subtotal?: number
          tax?: number
          tenant_id?: string
          total?: number
          updated_at?: string
        }
        Update: {
          account_id?: string
          amount_paid?: number
          ancillary_fees?: NonNullable<Json>
          billing_cycle?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          doc_number?: string
          doc_type?: string
          due_date?: string | null
          gateway_tier?: string | null
          id?: string
          issued_date?: string
          line_items?: NonNullable<Json>
          merchant_email?: string | null
          merchant_name?: string | null
          merchant_phone?: string | null
          notes?: string | null
          opportunity_id?: string | null
          paid_date?: string | null
          pdf_path?: string | null
          period_end?: string | null
          period_start?: string | null
          sender?: Json | null
          sent_at?: string | null
          sent_to?: string[] | null
          status?: string
          subtotal?: number
          tax?: number
          tenant_id?: string
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_documents_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_documents_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "billing_documents_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      broadcast_acknowledgments: {
        Row: {
          acknowledged_at: string
          broadcast_key: string
          id: string
          tenant_id: string
          user_email: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          acknowledged_at?: string
          broadcast_key: string
          id?: string
          tenant_id?: string
          user_email: string
          user_id: string
        }
        Update: {
          acknowledged_at?: string
          broadcast_key?: string
          id?: string
          tenant_id?: string
          user_email?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "broadcast_acknowledgments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      cadence_steps: {
        Row: {
          body_html: string
          campaign_id: string
          created_at: string
          delay_days: number
          id: string
          step_number: number
          subject: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          body_html: string
          campaign_id: string
          created_at?: string
          delay_days?: number
          id?: string
          step_number?: number
          subject: string
          tenant_id?: string
        }
        Update: {
          body_html?: string
          campaign_id?: string
          created_at?: string
          delay_days?: number
          id?: string
          step_number?: number
          subject?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cadence_steps_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "outreach_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadence_steps_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_events: {
        Row: {
          account_id: string | null
          all_day: boolean
          attendees: Json | null
          calendar_id: string | null
          calendar_owner_email: string | null
          color: string | null
          contact_id: string | null
          created_at: string
          description: string | null
          end_time: string
          google_event_id: string | null
          html_link: string | null
          id: string
          location: string | null
          opportunity_id: string | null
          organizer_email: string | null
          reminder_1h_sent: boolean
          reminder_24h_sent: boolean
          reminder_created_sent: boolean
          start_time: string
          status: string | null
          synced_at: string | null
          tenant_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          all_day?: boolean
          attendees?: Json | null
          calendar_id?: string | null
          calendar_owner_email?: string | null
          color?: string | null
          contact_id?: string | null
          created_at?: string
          description?: string | null
          end_time: string
          google_event_id?: string | null
          html_link?: string | null
          id?: string
          location?: string | null
          opportunity_id?: string | null
          organizer_email?: string | null
          reminder_1h_sent?: boolean
          reminder_24h_sent?: boolean
          reminder_created_sent?: boolean
          start_time: string
          status?: string | null
          synced_at?: string | null
          tenant_id?: string
          title: string
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          all_day?: boolean
          attendees?: Json | null
          calendar_id?: string | null
          calendar_owner_email?: string | null
          color?: string | null
          contact_id?: string | null
          created_at?: string
          description?: string | null
          end_time?: string
          google_event_id?: string | null
          html_link?: string | null
          id?: string
          location?: string | null
          opportunity_id?: string | null
          organizer_email?: string | null
          reminder_1h_sent?: boolean
          reminder_24h_sent?: boolean
          reminder_created_sent?: boolean
          start_time?: string
          status?: string | null
          synced_at?: string | null
          tenant_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_events_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_events_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_events_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calendar_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      call_logs: {
        Row: {
          account_id: string | null
          answered_at: string | null
          completed_at: string | null
          contact_id: string | null
          created_at: string
          created_by: string | null
          direction: string
          duration: number | null
          id: string
          initiated_by: string | null
          next_steps: string[] | null
          notes: string | null
          opportunity_id: string | null
          participants: string[] | null
          phone_number: string | null
          quo_call_id: string | null
          quo_phone_number_id: string | null
          recording_url: string | null
          status: string
          summary: string[] | null
          tenant_id: string
          transcript: Json | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          answered_at?: string | null
          completed_at?: string | null
          contact_id?: string | null
          created_at?: string
          created_by?: string | null
          direction?: string
          duration?: number | null
          id?: string
          initiated_by?: string | null
          next_steps?: string[] | null
          notes?: string | null
          opportunity_id?: string | null
          participants?: string[] | null
          phone_number?: string | null
          quo_call_id?: string | null
          quo_phone_number_id?: string | null
          recording_url?: string | null
          status?: string
          summary?: string[] | null
          tenant_id?: string
          transcript?: Json | null
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          answered_at?: string | null
          completed_at?: string | null
          contact_id?: string | null
          created_at?: string
          created_by?: string | null
          direction?: string
          duration?: number | null
          id?: string
          initiated_by?: string | null
          next_steps?: string[] | null
          notes?: string | null
          opportunity_id?: string | null
          participants?: string[] | null
          phone_number?: string | null
          quo_call_id?: string | null
          quo_phone_number_id?: string | null
          recording_url?: string | null
          status?: string
          summary?: string[] | null
          tenant_id?: string
          transcript?: Json | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_logs_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_logs_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_logs_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_logs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_channels: {
        Row: {
          archived_at: string | null
          created_at: string
          created_by: string | null
          id: string
          name: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          tenant_id?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_channels_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          attachment_name: string | null
          attachment_size: number | null
          attachment_type: string | null
          attachment_url: string | null
          channel_id: string
          content: string
          created_at: string
          edited_at: string | null
          id: string
          reply_to_id: string | null
          tenant_id: string
          user_email: string
          user_id: string
          user_name: string | null
        }
        ComputedFields: never
        Insert: {
          attachment_name?: string | null
          attachment_size?: number | null
          attachment_type?: string | null
          attachment_url?: string | null
          channel_id: string
          content: string
          created_at?: string
          edited_at?: string | null
          id?: string
          reply_to_id?: string | null
          tenant_id?: string
          user_email: string
          user_id: string
          user_name?: string | null
        }
        Update: {
          attachment_name?: string | null
          attachment_size?: number | null
          attachment_type?: string | null
          attachment_url?: string | null
          channel_id?: string
          content?: string
          created_at?: string
          edited_at?: string | null
          id?: string
          reply_to_id?: string | null
          tenant_id?: string
          user_email?: string
          user_id?: string
          user_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "chat_channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_reply_to_id_fkey"
            columns: ["reply_to_id"]
            isOneToOne: false
            referencedRelation: "chat_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      client_errors: {
        Row: {
          component_stack: string | null
          created_at: string
          error_id: string
          id: number
          message: string
          release: string | null
          route: string | null
          source: string
          stack: string | null
          url: string | null
          user_agent: string | null
          user_email: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          component_stack?: string | null
          created_at?: string
          error_id: string
          id?: number
          message: string
          release?: string | null
          route?: string | null
          source?: string
          stack?: string | null
          url?: string | null
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          component_stack?: string | null
          created_at?: string
          error_id?: string
          id?: number
          message?: string
          release?: string | null
          route?: string | null
          source?: string
          stack?: string | null
          url?: string | null
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      client_interactions: {
        Row: {
          account_id: string
          channel: string | null
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          created_by: string | null
          created_by_email: string | null
          duration_minutes: number | null
          follow_up_at: string | null
          id: string
          interaction_type: string
          notes: string | null
          outcome: string | null
          priority: string
          resolution: string | null
          status: string
          subject: string
          tags: string[]
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          channel?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          created_by?: string | null
          created_by_email?: string | null
          duration_minutes?: number | null
          follow_up_at?: string | null
          id?: string
          interaction_type?: string
          notes?: string | null
          outcome?: string | null
          priority?: string
          resolution?: string | null
          status?: string
          subject: string
          tags?: string[]
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          channel?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          created_by?: string | null
          created_by_email?: string | null
          duration_minutes?: number | null
          follow_up_at?: string | null
          id?: string
          interaction_type?: string
          notes?: string | null
          outcome?: string | null
          priority?: string
          resolution?: string | null
          status?: string
          subject?: string
          tags?: string[]
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_interactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_interactions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          content: string
          created_at: string
          id: string
          opportunity_id: string
          tenant_id: string
          updated_at: string
          user_email: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          opportunity_id: string
          tenant_id?: string
          updated_at?: string
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          opportunity_id?: string
          tenant_id?: string
          updated_at?: string
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "comments_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      commission_periods: {
        Row: {
          created_at: string
          fetched_at: string | null
          id: string
          period_end: string
          period_start: string
          status: string
          tenant_id: string
          total_commission: number | null
          total_transactions: number | null
          total_volume: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fetched_at?: string | null
          id?: string
          period_end: string
          period_start: string
          status?: string
          tenant_id?: string
          total_commission?: number | null
          total_transactions?: number | null
          total_volume?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          fetched_at?: string | null
          id?: string
          period_end?: string
          period_start?: string
          status?: string
          tenant_id?: string
          total_commission?: number | null
          total_transactions?: number | null
          total_volume?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "commission_periods_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      commission_records: {
        Row: {
          account_id: string | null
          chargeback_fees: number | null
          commission_change_pct: number | null
          company_name: string | null
          created_at: string
          gateway_invoiced: number
          gateway_margin: number
          id: string
          monthly_fees: number | null
          nmi_gateway_id: string
          period_id: string
          referrer_payout: number
          residual_amount: number | null
          residual_rate: number | null
          tenant_id: string
          total_commission: number | null
          transaction_count: number | null
          transaction_fees: number | null
          transaction_volume: number | null
          volume_change_pct: number | null
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          chargeback_fees?: number | null
          commission_change_pct?: number | null
          company_name?: string | null
          created_at?: string
          gateway_invoiced?: number
          gateway_margin?: number
          id?: string
          monthly_fees?: number | null
          nmi_gateway_id: string
          period_id: string
          referrer_payout?: number
          residual_amount?: number | null
          residual_rate?: number | null
          tenant_id?: string
          total_commission?: number | null
          transaction_count?: number | null
          transaction_fees?: number | null
          transaction_volume?: number | null
          volume_change_pct?: number | null
        }
        Update: {
          account_id?: string | null
          chargeback_fees?: number | null
          commission_change_pct?: number | null
          company_name?: string | null
          created_at?: string
          gateway_invoiced?: number
          gateway_margin?: number
          id?: string
          monthly_fees?: number | null
          nmi_gateway_id?: string
          period_id?: string
          referrer_payout?: number
          residual_amount?: number | null
          residual_rate?: number | null
          tenant_id?: string
          total_commission?: number | null
          transaction_count?: number | null
          transaction_fees?: number | null
          transaction_volume?: number | null
          volume_change_pct?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "commission_records_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commission_records_period_id_fkey"
            columns: ["period_id"]
            isOneToOne: false
            referencedRelation: "commission_periods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commission_records_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      commission_sync_logs: {
        Row: {
          created_at: string
          duration_ms: number | null
          error_message: string | null
          id: string
          merchant_count: number
          period_month: number
          period_year: number
          raw_response: Json | null
          source_api: string
          status: string
          tenant_id: string
          triggered_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_ms?: number | null
          error_message?: string | null
          id?: string
          merchant_count?: number
          period_month: number
          period_year: number
          raw_response?: Json | null
          source_api?: string
          status?: string
          tenant_id?: string
          triggered_by?: string | null
        }
        Update: {
          created_at?: string
          duration_ms?: number | null
          error_message?: string | null
          id?: string
          merchant_count?: number
          period_month?: number
          period_year?: number
          raw_response?: Json | null
          source_api?: string
          status?: string
          tenant_id?: string
          triggered_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "commission_sync_logs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          account_id: string
          created_at: string
          email: string | null
          fax: string | null
          first_name: string | null
          id: string
          last_name: string | null
          phone: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          email?: string | null
          fax?: string | null
          first_name?: string | null
          id?: string
          last_name?: string | null
          phone?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          created_at?: string
          email?: string | null
          fax?: string | null
          first_name?: string | null
          id?: string
          last_name?: string | null
          phone?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contacts_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contacts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      deletion_requests: {
        Row: {
          created_at: string
          entity_id: string
          entity_name: string
          entity_type: string
          id: string
          reason: string | null
          requester_email: string
          requester_id: string
          resolved_at: string | null
          resolved_by: string | null
          status: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity_id: string
          entity_name: string
          entity_type: string
          id?: string
          reason?: string | null
          requester_email: string
          requester_id: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          tenant_id?: string
        }
        Update: {
          created_at?: string
          entity_id?: string
          entity_name?: string
          entity_type?: string
          id?: string
          reason?: string | null
          requester_email?: string
          requester_id?: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deletion_requests_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      direct_messages: {
        Row: {
          attachment_name: string | null
          attachment_size: number | null
          attachment_type: string | null
          attachment_url: string | null
          content: string
          created_at: string
          edited_at: string | null
          id: string
          read_at: string | null
          receiver_id: string
          reply_to_id: string | null
          sender_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          attachment_name?: string | null
          attachment_size?: number | null
          attachment_type?: string | null
          attachment_url?: string | null
          content: string
          created_at?: string
          edited_at?: string | null
          id?: string
          read_at?: string | null
          receiver_id: string
          reply_to_id?: string | null
          sender_id: string
          tenant_id?: string
        }
        Update: {
          attachment_name?: string | null
          attachment_size?: number | null
          attachment_type?: string | null
          attachment_url?: string | null
          content?: string
          created_at?: string
          edited_at?: string | null
          id?: string
          read_at?: string | null
          receiver_id?: string
          reply_to_id?: string | null
          sender_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "direct_messages_reply_to_id_fkey"
            columns: ["reply_to_id"]
            isOneToOne: false
            referencedRelation: "direct_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "direct_messages_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          content_type: string | null
          created_at: string
          document_type: string | null
          file_name: string
          file_path: string
          file_size: number | null
          id: string
          opportunity_id: string
          tenant_id: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          content_type?: string | null
          created_at?: string
          document_type?: string | null
          file_name: string
          file_path: string
          file_size?: number | null
          id?: string
          opportunity_id: string
          tenant_id?: string
          uploaded_by?: string | null
        }
        Update: {
          content_type?: string | null
          created_at?: string
          document_type?: string | null
          file_name?: string
          file_path?: string
          file_size?: number | null
          id?: string
          opportunity_id?: string
          tenant_id?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "documents_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      google_calendar_tokens: {
        Row: {
          access_token: string
          created_at: string | null
          expires_at: string
          id: string
          refresh_token: string
          scopes: string | null
          tenant_id: string
          updated_at: string | null
          user_email: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          access_token: string
          created_at?: string | null
          expires_at: string
          id?: string
          refresh_token: string
          scopes?: string | null
          tenant_id?: string
          updated_at?: string | null
          user_email: string
          user_id?: string | null
        }
        Update: {
          access_token?: string
          created_at?: string | null
          expires_at?: string
          id?: string
          refresh_token?: string
          scopes?: string | null
          tenant_id?: string
          updated_at?: string | null
          user_email?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "google_calendar_tokens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      internal_cron_tokens: {
        Row: {
          created_at: string
          id: string
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          token: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          token?: string
          updated_at?: string
        }
        Relationships: []
      }
      kurv_api_tokens: {
        Row: {
          created_at: string
          environment: string
          expires_at: string
          id: string
          tenant_id: string
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          environment: string
          expires_at: string
          id?: string
          tenant_id?: string
          token: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          environment?: string
          expires_at?: string
          id?: string
          tenant_id?: string
          token?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "kurv_api_tokens_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      kurv_deal_submissions: {
        Row: {
          created_at: string
          deal_id: string | null
          deal_type: string
          error: string | null
          id: string
          idempotency_key: string | null
          opportunity_id: string | null
          payload: NonNullable<Json>
          response: Json | null
          status: string
          submitted_by: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deal_id?: string | null
          deal_type: string
          error?: string | null
          id?: string
          idempotency_key?: string | null
          opportunity_id?: string | null
          payload?: NonNullable<Json>
          response?: Json | null
          status?: string
          submitted_by?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          deal_id?: string | null
          deal_type?: string
          error?: string | null
          id?: string
          idempotency_key?: string | null
          opportunity_id?: string | null
          payload?: NonNullable<Json>
          response?: Json | null
          status?: string
          submitted_by?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "kurv_deal_submissions_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kurv_deal_submissions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      kurv_merchants: {
        Row: {
          account_id: string | null
          boarded_at: string | null
          created_at: string
          dba_name: string | null
          id: string
          last_synced_at: string
          legal_name: string | null
          mcc: string | null
          mid: string
          opportunity_id: string | null
          processor: string | null
          raw: NonNullable<Json>
          status: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          boarded_at?: string | null
          created_at?: string
          dba_name?: string | null
          id?: string
          last_synced_at?: string
          legal_name?: string | null
          mcc?: string | null
          mid: string
          opportunity_id?: string | null
          processor?: string | null
          raw?: NonNullable<Json>
          status?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          boarded_at?: string | null
          created_at?: string
          dba_name?: string | null
          id?: string
          last_synced_at?: string
          legal_name?: string | null
          mcc?: string | null
          mid?: string
          opportunity_id?: string | null
          processor?: string | null
          raw?: NonNullable<Json>
          status?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "kurv_merchants_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kurv_merchants_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kurv_merchants_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      kurv_sync_logs: {
        Row: {
          created_at: string
          details: Json | null
          duration_ms: number | null
          error: string | null
          id: string
          job: string
          rows_processed: number | null
          status: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: Json | null
          duration_ms?: number | null
          error?: string | null
          id?: string
          job: string
          rows_processed?: number | null
          status: string
          tenant_id?: string
        }
        Update: {
          created_at?: string
          details?: Json | null
          duration_ms?: number | null
          error?: string | null
          id?: string
          job?: string
          rows_processed?: number | null
          status?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "kurv_sync_logs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      kurv_transactions_daily: {
        Row: {
          business_date: string
          created_at: string
          deposit_amount: number | null
          id: string
          interchange_amount: number | null
          last_synced_at: string
          mid: string
          raw: NonNullable<Json>
          refunds_amount: number | null
          refunds_count: number | null
          sales_amount: number | null
          sales_count: number | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          business_date: string
          created_at?: string
          deposit_amount?: number | null
          id?: string
          interchange_amount?: number | null
          last_synced_at?: string
          mid: string
          raw?: NonNullable<Json>
          refunds_amount?: number | null
          refunds_count?: number | null
          sales_amount?: number | null
          sales_count?: number | null
          tenant_id?: string
        }
        Update: {
          business_date?: string
          created_at?: string
          deposit_amount?: number | null
          id?: string
          interchange_amount?: number | null
          last_synced_at?: string
          mid?: string
          raw?: NonNullable<Json>
          refunds_amount?: number | null
          refunds_count?: number | null
          sales_amount?: number | null
          sales_count?: number | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "kurv_transactions_daily_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_referrers: {
        Row: {
          created_at: string
          id: string
          institution: string | null
          is_active: boolean
          name: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          institution?: string | null
          is_active?: boolean
          name: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          institution?: string | null
          is_active?: boolean
          name?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_referrers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      mcp_audit_log: {
        Row: {
          args: Json | null
          created_at: string
          error: string | null
          id: string
          result_summary: string | null
          success: boolean
          tool_name: string
        }
        ComputedFields: never
        Insert: {
          args?: Json | null
          created_at?: string
          error?: string | null
          id?: string
          result_summary?: string | null
          success?: boolean
          tool_name: string
        }
        Update: {
          args?: Json | null
          created_at?: string
          error?: string | null
          id?: string
          result_summary?: string | null
          success?: boolean
          tool_name?: string
        }
        Relationships: []
      }
      merchant_consents: {
        Row: {
          accepted_at: string
          account_authorization_accepted: boolean
          applicant_email: string
          applicant_name: string
          application_id: string | null
          beneficial_ownership_accepted: boolean
          consent_type: string
          created_at: string
          id: string
          ip_address: string | null
          merchant_agreement_accepted: boolean
          tenant_id: string
          terms_version: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          account_authorization_accepted?: boolean
          applicant_email: string
          applicant_name: string
          application_id?: string | null
          beneficial_ownership_accepted?: boolean
          consent_type?: string
          created_at?: string
          id?: string
          ip_address?: string | null
          merchant_agreement_accepted?: boolean
          tenant_id?: string
          terms_version?: string
          user_agent?: string | null
        }
        Update: {
          accepted_at?: string
          account_authorization_accepted?: boolean
          applicant_email?: string
          applicant_name?: string
          application_id?: string | null
          beneficial_ownership_accepted?: boolean
          consent_type?: string
          created_at?: string
          id?: string
          ip_address?: string | null
          merchant_agreement_accepted?: boolean
          tenant_id?: string
          terms_version?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "merchant_consents_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchant_consents_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      merchants: {
        Row: {
          application_id: string
          average_transaction: string | null
          business_formation_date: string | null
          created_at: string
          dba_address_line1: string | null
          dba_address_line2: string | null
          dba_city: string | null
          dba_contact_email: string | null
          dba_contact_first_name: string | null
          dba_contact_last_name: string | null
          dba_contact_phone: string | null
          dba_country: string | null
          dba_name: string | null
          dba_state: string | null
          dba_zip: string | null
          federal_tax_id: string | null
          high_ticket: string | null
          id: string
          legal_address_line1: string | null
          legal_address_line2: string | null
          legal_city: string | null
          legal_country: string | null
          legal_entity_name: string | null
          legal_state: string | null
          legal_zip: string | null
          monthly_volume: string | null
          nature_of_business: string | null
          ownership_type: string | null
          percent_b2b: string | null
          percent_b2c: string | null
          percent_ecommerce: string | null
          percent_keyed: string | null
          percent_moto: string | null
          percent_swiped: string | null
          product_description: string | null
          referrer_id: string | null
          sic_mcc_code: string | null
          state_incorporated: string | null
          tax_exempt: boolean | null
          tenant_id: string
          updated_at: string
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          application_id: string
          average_transaction?: string | null
          business_formation_date?: string | null
          created_at?: string
          dba_address_line1?: string | null
          dba_address_line2?: string | null
          dba_city?: string | null
          dba_contact_email?: string | null
          dba_contact_first_name?: string | null
          dba_contact_last_name?: string | null
          dba_contact_phone?: string | null
          dba_country?: string | null
          dba_name?: string | null
          dba_state?: string | null
          dba_zip?: string | null
          federal_tax_id?: string | null
          high_ticket?: string | null
          id?: string
          legal_address_line1?: string | null
          legal_address_line2?: string | null
          legal_city?: string | null
          legal_country?: string | null
          legal_entity_name?: string | null
          legal_state?: string | null
          legal_zip?: string | null
          monthly_volume?: string | null
          nature_of_business?: string | null
          ownership_type?: string | null
          percent_b2b?: string | null
          percent_b2c?: string | null
          percent_ecommerce?: string | null
          percent_keyed?: string | null
          percent_moto?: string | null
          percent_swiped?: string | null
          product_description?: string | null
          referrer_id?: string | null
          sic_mcc_code?: string | null
          state_incorporated?: string | null
          tax_exempt?: boolean | null
          tenant_id?: string
          updated_at?: string
          website_url?: string | null
        }
        Update: {
          application_id?: string
          average_transaction?: string | null
          business_formation_date?: string | null
          created_at?: string
          dba_address_line1?: string | null
          dba_address_line2?: string | null
          dba_city?: string | null
          dba_contact_email?: string | null
          dba_contact_first_name?: string | null
          dba_contact_last_name?: string | null
          dba_contact_phone?: string | null
          dba_country?: string | null
          dba_name?: string | null
          dba_state?: string | null
          dba_zip?: string | null
          federal_tax_id?: string | null
          high_ticket?: string | null
          id?: string
          legal_address_line1?: string | null
          legal_address_line2?: string | null
          legal_city?: string | null
          legal_country?: string | null
          legal_entity_name?: string | null
          legal_state?: string | null
          legal_zip?: string | null
          monthly_volume?: string | null
          nature_of_business?: string | null
          ownership_type?: string | null
          percent_b2b?: string | null
          percent_b2c?: string | null
          percent_ecommerce?: string | null
          percent_keyed?: string | null
          percent_moto?: string | null
          percent_swiped?: string | null
          product_description?: string | null
          referrer_id?: string | null
          sic_mcc_code?: string | null
          state_incorporated?: string | null
          tax_exempt?: boolean | null
          tenant_id?: string
          updated_at?: string
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "merchants_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: true
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchants_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "referrer_balances"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "merchants_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "referrers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchants_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      message_logs: {
        Row: {
          account_id: string | null
          contact_id: string | null
          content: string | null
          created_at: string
          direction: string
          from_number: string | null
          id: string
          media_urls: string[] | null
          opportunity_id: string | null
          phone_number: string | null
          quo_message_id: string | null
          quo_phone_number_id: string | null
          status: string
          tenant_id: string
          to_numbers: string[] | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          contact_id?: string | null
          content?: string | null
          created_at?: string
          direction?: string
          from_number?: string | null
          id?: string
          media_urls?: string[] | null
          opportunity_id?: string | null
          phone_number?: string | null
          quo_message_id?: string | null
          quo_phone_number_id?: string | null
          status?: string
          tenant_id?: string
          to_numbers?: string[] | null
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          contact_id?: string | null
          content?: string | null
          created_at?: string
          direction?: string
          from_number?: string | null
          id?: string
          media_urls?: string[] | null
          opportunity_id?: string | null
          phone_number?: string | null
          quo_message_id?: string | null
          quo_phone_number_id?: string | null
          status?: string
          tenant_id?: string
          to_numbers?: string[] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_logs_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_logs_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_logs_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_logs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      message_reactions: {
        Row: {
          created_at: string
          emoji: string
          id: string
          message_id: string
          message_type: string
          tenant_id: string
          user_email: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          id?: string
          message_id: string
          message_type: string
          tenant_id?: string
          user_email: string
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          message_id?: string
          message_type?: string
          tenant_id?: string
          user_email?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_reactions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      nmi_boarding_submissions: {
        Row: {
          account_id: string | null
          account_number_last4: string | null
          account_type: string | null
          address1: string
          address2: string | null
          bank_name: string | null
          city: string
          company_name: string
          country: string
          created_at: string
          dba_name: string | null
          email: string
          error_message: string | null
          first_name: string
          id: string
          language: string
          last_name: string
          merchant_type: string
          nmi_gateway_id: string | null
          nmi_response: Json | null
          nmi_status: string
          opportunity_id: string | null
          phone: string
          routing_number_last4: string | null
          state: string
          submitted_by: string
          submitted_by_email: string
          tenant_id: string
          timezone: string
          updated_at: string
          username: string
          website_url: string | null
          zip: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          account_number_last4?: string | null
          account_type?: string | null
          address1: string
          address2?: string | null
          bank_name?: string | null
          city: string
          company_name: string
          country?: string
          created_at?: string
          dba_name?: string | null
          email: string
          error_message?: string | null
          first_name: string
          id?: string
          language?: string
          last_name: string
          merchant_type?: string
          nmi_gateway_id?: string | null
          nmi_response?: Json | null
          nmi_status?: string
          opportunity_id?: string | null
          phone: string
          routing_number_last4?: string | null
          state: string
          submitted_by: string
          submitted_by_email: string
          tenant_id?: string
          timezone?: string
          updated_at?: string
          username: string
          website_url?: string | null
          zip: string
        }
        Update: {
          account_id?: string | null
          account_number_last4?: string | null
          account_type?: string | null
          address1?: string
          address2?: string | null
          bank_name?: string | null
          city?: string
          company_name?: string
          country?: string
          created_at?: string
          dba_name?: string | null
          email?: string
          error_message?: string | null
          first_name?: string
          id?: string
          language?: string
          last_name?: string
          merchant_type?: string
          nmi_gateway_id?: string | null
          nmi_response?: Json | null
          nmi_status?: string
          opportunity_id?: string | null
          phone?: string
          routing_number_last4?: string | null
          state?: string
          submitted_by?: string
          submitted_by_email?: string
          tenant_id?: string
          timezone?: string
          updated_at?: string
          username?: string
          website_url?: string | null
          zip?: string
        }
        Relationships: [
          {
            foreignKeyName: "nmi_boarding_submissions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nmi_boarding_submissions_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nmi_boarding_submissions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      nmi_partner_residuals: {
        Row: {
          account_id: string | null
          assessments: number | null
          company_name: string | null
          created_at: string
          gateway_fees: number | null
          gross_volume: number | null
          id: string
          interchange_cost: number | null
          nmi_merchant_id: string
          partner_residual: number | null
          period_month: string
          processor_fees: number | null
          raw: Json | null
          synced_at: string
          tenant_id: string
          transaction_count: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          assessments?: number | null
          company_name?: string | null
          created_at?: string
          gateway_fees?: number | null
          gross_volume?: number | null
          id?: string
          interchange_cost?: number | null
          nmi_merchant_id: string
          partner_residual?: number | null
          period_month: string
          processor_fees?: number | null
          raw?: Json | null
          synced_at?: string
          tenant_id?: string
          transaction_count?: number | null
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          assessments?: number | null
          company_name?: string | null
          created_at?: string
          gateway_fees?: number | null
          gross_volume?: number | null
          id?: string
          interchange_cost?: number | null
          nmi_merchant_id?: string
          partner_residual?: number | null
          period_month?: string
          processor_fees?: number | null
          raw?: Json | null
          synced_at?: string
          tenant_id?: string
          transaction_count?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "nmi_partner_residuals_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nmi_partner_residuals_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          link: string | null
          message: string
          read: boolean
          tenant_id: string
          title: string
          type: string
          user_email: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          link?: string | null
          message: string
          read?: boolean
          tenant_id?: string
          title: string
          type?: string
          user_email: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          link?: string | null
          message?: string
          read?: boolean
          tenant_id?: string
          title?: string
          type?: string
          user_email?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      office_avatars: {
        Row: {
          created_at: string
          desk_x: number
          desk_z: number
          email: string
          hair_color: number
          hairstyle: string | null
          name: string
          scale: number
          shirt_color: number
          skin_color: number
          tenant_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          desk_x: number
          desk_z: number
          email: string
          hair_color?: number
          hairstyle?: string | null
          name: string
          scale?: number
          shirt_color: number
          skin_color?: number
          tenant_id?: string
          title?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          desk_x?: number
          desk_z?: number
          email?: string
          hair_color?: number
          hairstyle?: string | null
          name?: string
          scale?: number
          shirt_color?: number
          skin_color?: number
          tenant_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "office_avatars_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_wizard_states: {
        Row: {
          created_at: string
          form_state: NonNullable<Json>
          id: string
          opportunity_id: string
          progress: number
          step_index: number
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          form_state?: NonNullable<Json>
          id?: string
          opportunity_id: string
          progress?: number
          step_index?: number
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          form_state?: NonNullable<Json>
          id?: string
          opportunity_id?: string
          progress?: number
          step_index?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_wizard_states_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: true
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "onboarding_wizard_states_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      opportunities: {
        Row: {
          account_id: string
          adverse_action_sent_at: string | null
          agree_to_terms: boolean | null
          assigned_to: string | null
          contact_id: string
          created_at: string
          gateway_tier: string | null
          id: string
          language: string | null
          lead_referrer_id: string | null
          outcome_closed_at: string | null
          outcome_closed_by: string | null
          outcome_notes: string | null
          outcome_reason: string | null
          outcome_status: string | null
          portal_merchant_id: string | null
          pricing_plan: string | null
          processing_services: string[] | null
          referral_source: string | null
          referrer_id: string | null
          service_type: string | null
          sla_status: string | null
          source: string | null
          stage: string
          stage_entered_at: string | null
          status: string | null
          tenant_id: string
          timezone: string | null
          updated_at: string
          username: string | null
          value_services: string[] | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          adverse_action_sent_at?: string | null
          agree_to_terms?: boolean | null
          assigned_to?: string | null
          contact_id: string
          created_at?: string
          gateway_tier?: string | null
          id?: string
          language?: string | null
          lead_referrer_id?: string | null
          outcome_closed_at?: string | null
          outcome_closed_by?: string | null
          outcome_notes?: string | null
          outcome_reason?: string | null
          outcome_status?: string | null
          portal_merchant_id?: string | null
          pricing_plan?: string | null
          processing_services?: string[] | null
          referral_source?: string | null
          referrer_id?: string | null
          service_type?: string | null
          sla_status?: string | null
          source?: string | null
          stage?: string
          stage_entered_at?: string | null
          status?: string | null
          tenant_id?: string
          timezone?: string | null
          updated_at?: string
          username?: string | null
          value_services?: string[] | null
        }
        Update: {
          account_id?: string
          adverse_action_sent_at?: string | null
          agree_to_terms?: boolean | null
          assigned_to?: string | null
          contact_id?: string
          created_at?: string
          gateway_tier?: string | null
          id?: string
          language?: string | null
          lead_referrer_id?: string | null
          outcome_closed_at?: string | null
          outcome_closed_by?: string | null
          outcome_notes?: string | null
          outcome_reason?: string | null
          outcome_status?: string | null
          portal_merchant_id?: string | null
          pricing_plan?: string | null
          processing_services?: string[] | null
          referral_source?: string | null
          referrer_id?: string | null
          service_type?: string | null
          sla_status?: string | null
          source?: string | null
          stage?: string
          stage_entered_at?: string | null
          status?: string | null
          tenant_id?: string
          timezone?: string | null
          updated_at?: string
          username?: string | null
          value_services?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "opportunities_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunities_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunities_lead_referrer_id_fkey"
            columns: ["lead_referrer_id"]
            isOneToOne: false
            referencedRelation: "lead_referrers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunities_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "referrer_balances"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "opportunities_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "referrers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opportunities_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      outreach_campaigns: {
        Row: {
          body_html: string
          bounced_count: number
          converted_count: number
          created_at: string
          created_by: string
          created_by_email: string
          from_email: string
          from_name: string
          id: string
          name: string
          replied_count: number
          scheduled_at: string | null
          sent_count: number
          status: string
          subject: string
          tenant_id: string
          total_contacts: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body_html: string
          bounced_count?: number
          converted_count?: number
          created_at?: string
          created_by: string
          created_by_email: string
          from_email?: string
          from_name?: string
          id?: string
          name: string
          replied_count?: number
          scheduled_at?: string | null
          sent_count?: number
          status?: string
          subject: string
          tenant_id?: string
          total_contacts?: number
          updated_at?: string
        }
        Update: {
          body_html?: string
          bounced_count?: number
          converted_count?: number
          created_at?: string
          created_by?: string
          created_by_email?: string
          from_email?: string
          from_name?: string
          id?: string
          name?: string
          replied_count?: number
          scheduled_at?: string | null
          sent_count?: number
          status?: string
          subject?: string
          tenant_id?: string
          total_contacts?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "outreach_campaigns_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      outreach_contacts: {
        Row: {
          address_city: string | null
          address_country: string | null
          address_country_code: string | null
          address_state: string | null
          address_state_code: string | null
          address_street: string | null
          address_zip: string | null
          bounce_reason: string | null
          bounced_at: string | null
          campaign_id: string
          company: string | null
          company_description: string | null
          company_phone_numbers: string[]
          company_primary_phone: string | null
          contact_phone_numbers: string[]
          converted_at: string | null
          created_at: string
          current_step: number
          direct_phone: string | null
          email: string
          email_quality: string | null
          employee_count: string | null
          employee_range: string | null
          estimated_online_turnover: string | null
          first_name: string | null
          id: string
          industry: string | null
          job_title: string | null
          last_name: string | null
          last_step_sent_at: string | null
          linkedin_url: string | null
          mobile_phone: string | null
          opportunity_id: string | null
          payment_providers: string | null
          phone: string | null
          replied_at: string | null
          reply_snippet: string | null
          reported_turnover: string | null
          resend_message_id: string | null
          sent_at: string | null
          source_company_id: string | null
          source_contact_id: string | null
          source_system: string | null
          status: string
          sub_industry: string | null
          tenant_id: string
          updated_at: string
          website_technology: string | null
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          address_city?: string | null
          address_country?: string | null
          address_country_code?: string | null
          address_state?: string | null
          address_state_code?: string | null
          address_street?: string | null
          address_zip?: string | null
          bounce_reason?: string | null
          bounced_at?: string | null
          campaign_id: string
          company?: string | null
          company_description?: string | null
          company_phone_numbers?: string[]
          company_primary_phone?: string | null
          contact_phone_numbers?: string[]
          converted_at?: string | null
          created_at?: string
          current_step?: number
          direct_phone?: string | null
          email: string
          email_quality?: string | null
          employee_count?: string | null
          employee_range?: string | null
          estimated_online_turnover?: string | null
          first_name?: string | null
          id?: string
          industry?: string | null
          job_title?: string | null
          last_name?: string | null
          last_step_sent_at?: string | null
          linkedin_url?: string | null
          mobile_phone?: string | null
          opportunity_id?: string | null
          payment_providers?: string | null
          phone?: string | null
          replied_at?: string | null
          reply_snippet?: string | null
          reported_turnover?: string | null
          resend_message_id?: string | null
          sent_at?: string | null
          source_company_id?: string | null
          source_contact_id?: string | null
          source_system?: string | null
          status?: string
          sub_industry?: string | null
          tenant_id?: string
          updated_at?: string
          website_technology?: string | null
          website_url?: string | null
        }
        Update: {
          address_city?: string | null
          address_country?: string | null
          address_country_code?: string | null
          address_state?: string | null
          address_state_code?: string | null
          address_street?: string | null
          address_zip?: string | null
          bounce_reason?: string | null
          bounced_at?: string | null
          campaign_id?: string
          company?: string | null
          company_description?: string | null
          company_phone_numbers?: string[]
          company_primary_phone?: string | null
          contact_phone_numbers?: string[]
          converted_at?: string | null
          created_at?: string
          current_step?: number
          direct_phone?: string | null
          email?: string
          email_quality?: string | null
          employee_count?: string | null
          employee_range?: string | null
          estimated_online_turnover?: string | null
          first_name?: string | null
          id?: string
          industry?: string | null
          job_title?: string | null
          last_name?: string | null
          last_step_sent_at?: string | null
          linkedin_url?: string | null
          mobile_phone?: string | null
          opportunity_id?: string | null
          payment_providers?: string | null
          phone?: string | null
          replied_at?: string | null
          reply_snippet?: string | null
          reported_turnover?: string | null
          resend_message_id?: string | null
          sent_at?: string | null
          source_company_id?: string | null
          source_contact_id?: string | null
          source_system?: string | null
          status?: string
          sub_industry?: string | null
          tenant_id?: string
          updated_at?: string
          website_technology?: string | null
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "outreach_contacts_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "outreach_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outreach_contacts_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outreach_contacts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      outreach_enrollments: {
        Row: {
          assigned_email: string
          assigned_user_id: string
          campaign_id: string
          contact_id: string
          contact_timezone: string
          created_at: string
          id: string
          linkedin_url: string | null
          research: NonNullable<Json>
          research_error: string | null
          research_run_id: string | null
          research_sources: NonNullable<Json>
          research_status: string
          researched_at: string | null
          start_on: string
          status: string
          tenant_id: string
          updated_at: string
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_email: string
          assigned_user_id: string
          campaign_id: string
          contact_id: string
          contact_timezone?: string
          created_at?: string
          id?: string
          linkedin_url?: string | null
          research?: NonNullable<Json>
          research_error?: string | null
          research_run_id?: string | null
          research_sources?: NonNullable<Json>
          research_status?: string
          researched_at?: string | null
          start_on: string
          status?: string
          tenant_id?: string
          updated_at?: string
          website_url?: string | null
        }
        Update: {
          assigned_email?: string
          assigned_user_id?: string
          campaign_id?: string
          contact_id?: string
          contact_timezone?: string
          created_at?: string
          id?: string
          linkedin_url?: string | null
          research?: NonNullable<Json>
          research_error?: string | null
          research_run_id?: string | null
          research_sources?: NonNullable<Json>
          research_status?: string
          researched_at?: string | null
          start_on?: string
          status?: string
          tenant_id?: string
          updated_at?: string
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "outreach_enrollments_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "outreach_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outreach_enrollments_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: true
            referencedRelation: "outreach_contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outreach_enrollments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      outreach_suppressions: {
        Row: {
          created_at: string
          created_by: string | null
          email: string
          id: string
          reason: string
          source: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          email: string
          id?: string
          reason: string
          source?: string
          tenant_id?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          email?: string
          id?: string
          reason?: string
          source?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "outreach_suppressions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      outreach_touches: {
        Row: {
          channel: string
          completed_at: string | null
          completed_by: string | null
          created_at: string
          draft_text: string
          due_at: string
          enrollment_id: string
          id: string
          notes: string | null
          notified_at: string | null
          outcome: string | null
          provider_message_id: string | null
          provider_thread_id: string | null
          reply_word_for_word: string | null
          status: string
          subject: string
          tenant_id: string
          thread_touch: number | null
          title: string
          touch_number: number
          updated_at: string
          working_day: number
        }
        ComputedFields: never
        Insert: {
          channel: string
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          draft_text?: string
          due_at: string
          enrollment_id: string
          id?: string
          notes?: string | null
          notified_at?: string | null
          outcome?: string | null
          provider_message_id?: string | null
          provider_thread_id?: string | null
          reply_word_for_word?: string | null
          status?: string
          subject?: string
          tenant_id: string
          thread_touch?: number | null
          title: string
          touch_number: number
          updated_at?: string
          working_day: number
        }
        Update: {
          channel?: string
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          draft_text?: string
          due_at?: string
          enrollment_id?: string
          id?: string
          notes?: string | null
          notified_at?: string | null
          outcome?: string | null
          provider_message_id?: string | null
          provider_thread_id?: string | null
          reply_word_for_word?: string | null
          status?: string
          subject?: string
          tenant_id?: string
          thread_touch?: number | null
          title?: string
          touch_number?: number
          updated_at?: string
          working_day?: number
        }
        Relationships: [
          {
            foreignKeyName: "outreach_touches_enrollment_id_tenant_id_fkey"
            columns: ["enrollment_id", "tenant_id"]
            isOneToOne: false
            referencedRelation: "outreach_enrollments"
            referencedColumns: ["id", "tenant_id"]
          },
          {
            foreignKeyName: "outreach_touches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_leads: {
        Row: {
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          created_by: string | null
          expected_close_date: string | null
          expected_deals: number
          expected_monthly_gateway: number
          id: string
          notes: string | null
          owner_email: string | null
          partner_name: string
          referrer_id: string | null
          source: string | null
          stage: string
          tenant_id: string
          updated_at: string
          win_likelihood: number
        }
        ComputedFields: never
        Insert: {
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          created_by?: string | null
          expected_close_date?: string | null
          expected_deals?: number
          expected_monthly_gateway?: number
          id?: string
          notes?: string | null
          owner_email?: string | null
          partner_name: string
          referrer_id?: string | null
          source?: string | null
          stage?: string
          tenant_id?: string
          updated_at?: string
          win_likelihood?: number
        }
        Update: {
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          created_by?: string | null
          expected_close_date?: string | null
          expected_deals?: number
          expected_monthly_gateway?: number
          id?: string
          notes?: string | null
          owner_email?: string | null
          partner_name?: string
          referrer_id?: string | null
          source?: string | null
          stage?: string
          tenant_id?: string
          updated_at?: string
          win_likelihood?: number
        }
        Relationships: [
          {
            foreignKeyName: "partner_leads_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "referrer_balances"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "partner_leads_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "referrers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_leads_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_admins: {
        Row: {
          created_at: string
          email: string | null
          id: string
          note: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          note?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          note?: string | null
          user_id?: string
        }
        Relationships: []
      }
      principals: {
        Row: {
          application_id: string
          created_at: string
          date_of_birth: string | null
          id: string
          ownership_percent: number | null
          principal_address_line1: string | null
          principal_address_line2: string | null
          principal_city: string | null
          principal_country: string | null
          principal_email: string | null
          principal_first_name: string | null
          principal_last_name: string | null
          principal_phone: string | null
          principal_state: string | null
          principal_title: string | null
          principal_zip: string | null
          ssn_last4: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          application_id: string
          created_at?: string
          date_of_birth?: string | null
          id?: string
          ownership_percent?: number | null
          principal_address_line1?: string | null
          principal_address_line2?: string | null
          principal_city?: string | null
          principal_country?: string | null
          principal_email?: string | null
          principal_first_name?: string | null
          principal_last_name?: string | null
          principal_phone?: string | null
          principal_state?: string | null
          principal_title?: string | null
          principal_zip?: string | null
          ssn_last4?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          application_id?: string
          created_at?: string
          date_of_birth?: string | null
          id?: string
          ownership_percent?: number | null
          principal_address_line1?: string | null
          principal_address_line2?: string | null
          principal_city?: string | null
          principal_country?: string | null
          principal_email?: string | null
          principal_first_name?: string | null
          principal_last_name?: string | null
          principal_phone?: string | null
          principal_state?: string | null
          principal_title?: string | null
          principal_zip?: string | null
          ssn_last4?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "principals_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "principals_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string | null
          full_name: string | null
          home_layout: string
          id: string
          last_seen: string | null
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          home_layout?: string
          id: string
          last_seen?: string | null
          phone?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          home_layout?: string
          id?: string
          last_seen?: string | null
          phone?: string | null
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          tenant_id: string
          updated_at: string
          user_email: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          tenant_id?: string
          updated_at?: string
          user_email: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          tenant_id?: string
          updated_at?: string
          user_email?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_acceptances: {
        Row: {
          accepted_at: string
          ach_account_holder: string | null
          ach_account_last4: string | null
          ach_account_type: string | null
          ach_authorized: boolean
          ach_bank_name: string | null
          ach_routing_last4: string | null
          agreed_to_msa: boolean
          authority_to_bind: boolean
          created_at: string
          fee_schedule_hash: string | null
          id: string
          ip_address: unknown
          notes: string | null
          quote_id: string
          signatory_email: string
          signatory_name: string
          signatory_title: string | null
          tenant_id: string
          terms_version: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          ach_account_holder?: string | null
          ach_account_last4?: string | null
          ach_account_type?: string | null
          ach_authorized?: boolean
          ach_bank_name?: string | null
          ach_routing_last4?: string | null
          agreed_to_msa?: boolean
          authority_to_bind?: boolean
          created_at?: string
          fee_schedule_hash?: string | null
          id?: string
          ip_address?: unknown
          notes?: string | null
          quote_id: string
          signatory_email: string
          signatory_name: string
          signatory_title?: string | null
          tenant_id?: string
          terms_version?: string | null
          user_agent?: string | null
        }
        Update: {
          accepted_at?: string
          ach_account_holder?: string | null
          ach_account_last4?: string | null
          ach_account_type?: string | null
          ach_authorized?: boolean
          ach_bank_name?: string | null
          ach_routing_last4?: string | null
          agreed_to_msa?: boolean
          authority_to_bind?: boolean
          created_at?: string
          fee_schedule_hash?: string | null
          id?: string
          ip_address?: unknown
          notes?: string | null
          quote_id?: string
          signatory_email?: string
          signatory_name?: string
          signatory_title?: string | null
          tenant_id?: string
          terms_version?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quote_acceptances_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quote_acceptance_summary"
            referencedColumns: ["quote_id"]
          },
          {
            foreignKeyName: "quote_acceptances_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_acceptances_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      quotes: {
        Row: {
          acceptance_token: string | null
          acceptance_token_expires_at: string | null
          accepted_at: string | null
          account_id: string | null
          annual_resale: number
          billing_cycle: string
          client_average_ticket: string | null
          client_business_name: string | null
          client_contact_name: string | null
          client_email: string | null
          client_monthly_volume: string | null
          client_notes: string | null
          client_phone: string | null
          contact_id: string | null
          created_at: string
          extras_snapshot: NonNullable<Json>
          id: string
          lines_snapshot: NonNullable<Json>
          monthly_cost: number
          monthly_margin: number
          monthly_resale: number
          opportunity_id: string | null
          pdf_filename: string | null
          quote_number: string
          rejected_at: string | null
          sender_company: string | null
          sender_email: string | null
          sender_name: string | null
          sender_phone: string | null
          sender_title: string | null
          sent_at: string | null
          sent_by: string | null
          sent_by_email: string | null
          status: string
          tenant_id: string
          tier_id: string
          tier_name: string
          updated_at: string
          valid_until: string | null
          voided_at: string | null
          voided_by: string | null
          voided_by_email: string | null
        }
        ComputedFields: never
        Insert: {
          acceptance_token?: string | null
          acceptance_token_expires_at?: string | null
          accepted_at?: string | null
          account_id?: string | null
          annual_resale?: number
          billing_cycle?: string
          client_average_ticket?: string | null
          client_business_name?: string | null
          client_contact_name?: string | null
          client_email?: string | null
          client_monthly_volume?: string | null
          client_notes?: string | null
          client_phone?: string | null
          contact_id?: string | null
          created_at?: string
          extras_snapshot?: NonNullable<Json>
          id?: string
          lines_snapshot?: NonNullable<Json>
          monthly_cost?: number
          monthly_margin?: number
          monthly_resale?: number
          opportunity_id?: string | null
          pdf_filename?: string | null
          quote_number: string
          rejected_at?: string | null
          sender_company?: string | null
          sender_email?: string | null
          sender_name?: string | null
          sender_phone?: string | null
          sender_title?: string | null
          sent_at?: string | null
          sent_by?: string | null
          sent_by_email?: string | null
          status?: string
          tenant_id?: string
          tier_id: string
          tier_name: string
          updated_at?: string
          valid_until?: string | null
          voided_at?: string | null
          voided_by?: string | null
          voided_by_email?: string | null
        }
        Update: {
          acceptance_token?: string | null
          acceptance_token_expires_at?: string | null
          accepted_at?: string | null
          account_id?: string | null
          annual_resale?: number
          billing_cycle?: string
          client_average_ticket?: string | null
          client_business_name?: string | null
          client_contact_name?: string | null
          client_email?: string | null
          client_monthly_volume?: string | null
          client_notes?: string | null
          client_phone?: string | null
          contact_id?: string | null
          created_at?: string
          extras_snapshot?: NonNullable<Json>
          id?: string
          lines_snapshot?: NonNullable<Json>
          monthly_cost?: number
          monthly_margin?: number
          monthly_resale?: number
          opportunity_id?: string | null
          pdf_filename?: string | null
          quote_number?: string
          rejected_at?: string | null
          sender_company?: string | null
          sender_email?: string | null
          sender_name?: string | null
          sender_phone?: string | null
          sender_title?: string | null
          sent_at?: string | null
          sent_by?: string | null
          sent_by_email?: string | null
          status?: string
          tenant_id?: string
          tier_id?: string
          tier_name?: string
          updated_at?: string
          valid_until?: string | null
          voided_at?: string | null
          voided_by?: string | null
          voided_by_email?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quotes_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_limit_events: {
        Row: {
          created_at: string
          endpoint: string
          id: number
          ip: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          endpoint: string
          id?: number
          ip: string
        }
        Update: {
          created_at?: string
          endpoint?: string
          id?: number
          ip?: string
        }
        Relationships: []
      }
      referrer_impersonation_logs: {
        Row: {
          admin_email: string
          admin_user_id: string
          created_at: string
          id: string
          referrer_email: string
          referrer_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          admin_email: string
          admin_user_id: string
          created_at?: string
          id?: string
          referrer_email: string
          referrer_id: string
          tenant_id?: string
        }
        Update: {
          admin_email?: string
          admin_user_id?: string
          created_at?: string
          id?: string
          referrer_email?: string
          referrer_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrer_impersonation_logs_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "referrer_balances"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "referrer_impersonation_logs_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "referrers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrer_impersonation_logs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      referrer_ledger_entries: {
        Row: {
          account_id: string | null
          amount: number
          commission_record_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          entry_type: string
          id: string
          paid_at: string | null
          payable_on: string | null
          payout_run_id: string | null
          period_end: string | null
          period_start: string | null
          referrer_id: string
          status: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          amount: number
          commission_record_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          entry_type: string
          id?: string
          paid_at?: string | null
          payable_on?: string | null
          payout_run_id?: string | null
          period_end?: string | null
          period_start?: string | null
          referrer_id: string
          status?: string
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          amount?: number
          commission_record_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          entry_type?: string
          id?: string
          paid_at?: string | null
          payable_on?: string | null
          payout_run_id?: string | null
          period_end?: string | null
          period_start?: string | null
          referrer_id?: string
          status?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrer_ledger_entries_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrer_ledger_entries_commission_record_id_fkey"
            columns: ["commission_record_id"]
            isOneToOne: false
            referencedRelation: "commission_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrer_ledger_entries_commission_record_id_fkey"
            columns: ["commission_record_id"]
            isOneToOne: false
            referencedRelation: "referrer_commission_records"
            referencedColumns: ["record_id"]
          },
          {
            foreignKeyName: "referrer_ledger_entries_payout_run_id_fkey"
            columns: ["payout_run_id"]
            isOneToOne: false
            referencedRelation: "referrer_payout_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrer_ledger_entries_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "referrer_balances"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "referrer_ledger_entries_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "referrers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referrer_ledger_entries_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      referrer_payout_runs: {
        Row: {
          approved_at: string | null
          created_at: string
          created_by: string | null
          id: string
          minimum_payout: number
          notes: string | null
          paid_at: string | null
          partner_count: number
          period_end: string
          period_start: string
          reference: string | null
          status: string
          tenant_id: string
          total_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          minimum_payout?: number
          notes?: string | null
          paid_at?: string | null
          partner_count?: number
          period_end: string
          period_start: string
          reference?: string | null
          status?: string
          tenant_id?: string
          total_amount?: number
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          minimum_payout?: number
          notes?: string | null
          paid_at?: string | null
          partner_count?: number
          period_end?: string
          period_start?: string
          reference?: string | null
          status?: string
          tenant_id?: string
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrer_payout_runs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      referrers: {
        Row: {
          active: boolean
          alias: string | null
          attribution_only: boolean
          auth_user_id: string | null
          bank_account_last4: string | null
          bank_account_name: string | null
          bank_name: string | null
          bank_routing_last4: string | null
          bonus_amount: number
          bonus_milestone_count: number
          clawback_window_days: number
          commission_rate: number
          created_at: string
          email: string | null
          full_name: string
          id: string
          minimum_payout: number
          monthly_cap_per_merchant: number
          notes: string | null
          payout_method: string
          payout_notes: string | null
          phone: string | null
          tenant_id: string
          tier: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          alias?: string | null
          attribution_only?: boolean
          auth_user_id?: string | null
          bank_account_last4?: string | null
          bank_account_name?: string | null
          bank_name?: string | null
          bank_routing_last4?: string | null
          bonus_amount?: number
          bonus_milestone_count?: number
          clawback_window_days?: number
          commission_rate?: number
          created_at?: string
          email?: string | null
          full_name: string
          id?: string
          minimum_payout?: number
          monthly_cap_per_merchant?: number
          notes?: string | null
          payout_method?: string
          payout_notes?: string | null
          phone?: string | null
          tenant_id?: string
          tier?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          alias?: string | null
          attribution_only?: boolean
          auth_user_id?: string | null
          bank_account_last4?: string | null
          bank_account_name?: string | null
          bank_name?: string | null
          bank_routing_last4?: string | null
          bonus_amount?: number
          bonus_milestone_count?: number
          clawback_window_days?: number
          commission_rate?: number
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          minimum_payout?: number
          monthly_cap_per_merchant?: number
          notes?: string | null
          payout_method?: string
          payout_notes?: string | null
          phone?: string | null
          tenant_id?: string
          tier?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      scoping_submissions: {
        Row: {
          account_id: string | null
          accounting_system: string | null
          acknowledgement_name: string
          acknowledgement_title: string | null
          additional_notes: string | null
          assigned_to: string | null
          average_ticket: string | null
          budget_expectation: string | null
          business_address_line1: string | null
          business_city: string | null
          business_state: string | null
          business_zip: string | null
          channel_mix: string[] | null
          channel_split_notes: string | null
          chargeback_count_12mo: string | null
          chargeback_management_provider: string | null
          chargeback_ratio: string | null
          client_ip: string | null
          contact_email: string
          contact_first_name: string
          contact_id: string | null
          contact_last_name: string
          contact_phone: string
          contact_title: string | null
          contract_end_date: string | null
          created_at: string
          crm_or_erp: string | null
          currency_geography: string[] | null
          current_effective_rate: string | null
          current_processor: string | null
          currently_processing: string | null
          data_collected: string[] | null
          dba_name: string | null
          decision_makers: string[] | null
          deposit_structure: string | null
          disclosures_accepted: boolean
          employee_count: string | null
          entity_type: string | null
          estimated_mcc: string | null
          existing_fraud_tooling: string | null
          first_response_at: string | null
          foreign_ownership: string | null
          fulfilment_timeframe: string | null
          funding_timeline: string | null
          gateway_capabilities: string[] | null
          hard_deadline_reason: string | null
          has_developer_resource: string | null
          highest_ticket: string | null
          id: string
          industry_vertical: string | null
          integration_route: string[] | null
          legal_business_name: string
          location_mid_count: string | null
          monthly_transaction_count: string | null
          monthly_volume: string | null
          opportunity_id: string | null
          other_providers_evaluated: string | null
          payment_methods: string[] | null
          pci_status: string | null
          prior_terminations: string | null
          process_stage: string | null
          product_description: string
          projected_volume_12mo: string | null
          reconciliation_owner: string | null
          refund_policy_summary: string | null
          reporting_frequency: string | null
          reporting_requirements: string | null
          restricted_verticals: string[] | null
          seasonal_peak_months: string | null
          state_of_incorporation: string | null
          status: string
          storefront_platform: string | null
          target_go_live_date: string | null
          technical_contact_email: string | null
          technical_contact_name: string | null
          tenant_id: string
          terminal_count: string | null
          typical_refund_rate: string | null
          unusual_flow_notes: string | null
          updated_at: string
          user_agent: string | null
          utm: Json | null
          website_url: string | null
          years_in_operation: string | null
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          accounting_system?: string | null
          acknowledgement_name: string
          acknowledgement_title?: string | null
          additional_notes?: string | null
          assigned_to?: string | null
          average_ticket?: string | null
          budget_expectation?: string | null
          business_address_line1?: string | null
          business_city?: string | null
          business_state?: string | null
          business_zip?: string | null
          channel_mix?: string[] | null
          channel_split_notes?: string | null
          chargeback_count_12mo?: string | null
          chargeback_management_provider?: string | null
          chargeback_ratio?: string | null
          client_ip?: string | null
          contact_email: string
          contact_first_name: string
          contact_id?: string | null
          contact_last_name: string
          contact_phone: string
          contact_title?: string | null
          contract_end_date?: string | null
          created_at?: string
          crm_or_erp?: string | null
          currency_geography?: string[] | null
          current_effective_rate?: string | null
          current_processor?: string | null
          currently_processing?: string | null
          data_collected?: string[] | null
          dba_name?: string | null
          decision_makers?: string[] | null
          deposit_structure?: string | null
          disclosures_accepted?: boolean
          employee_count?: string | null
          entity_type?: string | null
          estimated_mcc?: string | null
          existing_fraud_tooling?: string | null
          first_response_at?: string | null
          foreign_ownership?: string | null
          fulfilment_timeframe?: string | null
          funding_timeline?: string | null
          gateway_capabilities?: string[] | null
          hard_deadline_reason?: string | null
          has_developer_resource?: string | null
          highest_ticket?: string | null
          id?: string
          industry_vertical?: string | null
          integration_route?: string[] | null
          legal_business_name: string
          location_mid_count?: string | null
          monthly_transaction_count?: string | null
          monthly_volume?: string | null
          opportunity_id?: string | null
          other_providers_evaluated?: string | null
          payment_methods?: string[] | null
          pci_status?: string | null
          prior_terminations?: string | null
          process_stage?: string | null
          product_description: string
          projected_volume_12mo?: string | null
          reconciliation_owner?: string | null
          refund_policy_summary?: string | null
          reporting_frequency?: string | null
          reporting_requirements?: string | null
          restricted_verticals?: string[] | null
          seasonal_peak_months?: string | null
          state_of_incorporation?: string | null
          status?: string
          storefront_platform?: string | null
          target_go_live_date?: string | null
          technical_contact_email?: string | null
          technical_contact_name?: string | null
          tenant_id?: string
          terminal_count?: string | null
          typical_refund_rate?: string | null
          unusual_flow_notes?: string | null
          updated_at?: string
          user_agent?: string | null
          utm?: Json | null
          website_url?: string | null
          years_in_operation?: string | null
        }
        Update: {
          account_id?: string | null
          accounting_system?: string | null
          acknowledgement_name?: string
          acknowledgement_title?: string | null
          additional_notes?: string | null
          assigned_to?: string | null
          average_ticket?: string | null
          budget_expectation?: string | null
          business_address_line1?: string | null
          business_city?: string | null
          business_state?: string | null
          business_zip?: string | null
          channel_mix?: string[] | null
          channel_split_notes?: string | null
          chargeback_count_12mo?: string | null
          chargeback_management_provider?: string | null
          chargeback_ratio?: string | null
          client_ip?: string | null
          contact_email?: string
          contact_first_name?: string
          contact_id?: string | null
          contact_last_name?: string
          contact_phone?: string
          contact_title?: string | null
          contract_end_date?: string | null
          created_at?: string
          crm_or_erp?: string | null
          currency_geography?: string[] | null
          current_effective_rate?: string | null
          current_processor?: string | null
          currently_processing?: string | null
          data_collected?: string[] | null
          dba_name?: string | null
          decision_makers?: string[] | null
          deposit_structure?: string | null
          disclosures_accepted?: boolean
          employee_count?: string | null
          entity_type?: string | null
          estimated_mcc?: string | null
          existing_fraud_tooling?: string | null
          first_response_at?: string | null
          foreign_ownership?: string | null
          fulfilment_timeframe?: string | null
          funding_timeline?: string | null
          gateway_capabilities?: string[] | null
          hard_deadline_reason?: string | null
          has_developer_resource?: string | null
          highest_ticket?: string | null
          id?: string
          industry_vertical?: string | null
          integration_route?: string[] | null
          legal_business_name?: string
          location_mid_count?: string | null
          monthly_transaction_count?: string | null
          monthly_volume?: string | null
          opportunity_id?: string | null
          other_providers_evaluated?: string | null
          payment_methods?: string[] | null
          pci_status?: string | null
          prior_terminations?: string | null
          process_stage?: string | null
          product_description?: string
          projected_volume_12mo?: string | null
          reconciliation_owner?: string | null
          refund_policy_summary?: string | null
          reporting_frequency?: string | null
          reporting_requirements?: string | null
          restricted_verticals?: string[] | null
          seasonal_peak_months?: string | null
          state_of_incorporation?: string | null
          status?: string
          storefront_platform?: string | null
          target_go_live_date?: string | null
          technical_contact_email?: string | null
          technical_contact_name?: string | null
          tenant_id?: string
          terminal_count?: string | null
          typical_refund_rate?: string | null
          unusual_flow_notes?: string | null
          updated_at?: string
          user_agent?: string | null
          utm?: Json | null
          website_url?: string | null
          years_in_operation?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "scoping_submissions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scoping_submissions_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scoping_submissions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      shared_todos: {
        Row: {
          completed_at: string | null
          completed_by_email: string | null
          created_at: string
          created_by_email: string | null
          id: string
          tenant_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          completed_by_email?: string | null
          created_at?: string
          created_by_email?: string | null
          id?: string
          tenant_id?: string
          title: string
        }
        Update: {
          completed_at?: string | null
          completed_by_email?: string | null
          created_at?: string
          created_by_email?: string | null
          id?: string
          tenant_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "shared_todos_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      sop_change_requests: {
        Row: {
          created_at: string
          id: string
          original_content: string | null
          proposed_content: string
          reason: string | null
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          section_id: string
          section_title: string
          status: string
          submitted_by: string
          submitted_by_name: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          original_content?: string | null
          proposed_content: string
          reason?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          section_id: string
          section_title: string
          status?: string
          submitted_by: string
          submitted_by_name?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          original_content?: string | null
          proposed_content?: string
          reason?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          section_id?: string
          section_title?: string
          status?: string
          submitted_by?: string
          submitted_by_name?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sop_change_requests_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      support_blocked_domains: {
        Row: {
          created_at: string
          created_by: string | null
          created_by_email: string | null
          domain: string
          id: string
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          created_by_email?: string | null
          domain: string
          id?: string
          tenant_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          created_by_email?: string | null
          domain?: string
          id?: string
          tenant_id?: string | null
        }
        Relationships: []
      }
      support_ticket_comments: {
        Row: {
          author_id: string | null
          author_name: string | null
          author_type: string
          body: string
          created_at: string
          id: string
          is_internal: boolean
          tenant_id: string
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          author_name?: string | null
          author_type?: string
          body: string
          created_at?: string
          id?: string
          is_internal?: boolean
          tenant_id?: string
          ticket_id: string
        }
        Update: {
          author_id?: string | null
          author_name?: string | null
          author_type?: string
          body?: string
          created_at?: string
          id?: string
          is_internal?: boolean
          tenant_id?: string
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_ticket_comments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_ticket_comments_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          account_id: string | null
          archived_at: string | null
          assigned_to: string | null
          assigned_to_email: string | null
          assigned_to_name: string | null
          category: string
          claimed_at: string | null
          closed_at: string | null
          contact_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          gmail_message_id: string | null
          gmail_thread_id: string | null
          id: string
          priority: string
          quarantine_reason: string | null
          quarantined_at: string | null
          requester_email: string
          requester_name: string | null
          source: string
          spam_marked_at: string | null
          spam_marked_by: string | null
          spam_marked_by_email: string | null
          spam_reason: string | null
          status: string
          subject: string
          tenant_id: string
          ticket_number: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          archived_at?: string | null
          assigned_to?: string | null
          assigned_to_email?: string | null
          assigned_to_name?: string | null
          category?: string
          claimed_at?: string | null
          closed_at?: string | null
          contact_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          gmail_message_id?: string | null
          gmail_thread_id?: string | null
          id?: string
          priority?: string
          quarantine_reason?: string | null
          quarantined_at?: string | null
          requester_email: string
          requester_name?: string | null
          source?: string
          spam_marked_at?: string | null
          spam_marked_by?: string | null
          spam_marked_by_email?: string | null
          spam_reason?: string | null
          status?: string
          subject: string
          tenant_id?: string
          ticket_number: string
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          archived_at?: string | null
          assigned_to?: string | null
          assigned_to_email?: string | null
          assigned_to_name?: string | null
          category?: string
          claimed_at?: string | null
          closed_at?: string | null
          contact_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          gmail_message_id?: string | null
          gmail_thread_id?: string | null
          id?: string
          priority?: string
          quarantine_reason?: string | null
          quarantined_at?: string | null
          requester_email?: string
          requester_name?: string | null
          source?: string
          spam_marked_at?: string | null
          spam_marked_by?: string | null
          spam_marked_by_email?: string | null
          spam_reason?: string | null
          status?: string
          subject?: string
          tenant_id?: string
          ticket_number?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_tickets_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_tickets_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      synced_emails: {
        Row: {
          activity_created: boolean | null
          attachment_count: number | null
          attachment_names: string[] | null
          body_text: string | null
          cc_emails: string[] | null
          created_at: string | null
          from_email: string | null
          from_name: string | null
          gmail_message_id: string
          gmail_thread_id: string | null
          has_attachments: boolean | null
          id: string
          lead_created: boolean | null
          matched_account_id: string | null
          matched_contact_id: string | null
          matched_opportunity_id: string | null
          received_at: string | null
          snippet: string | null
          subject: string | null
          synced_at: string | null
          tenant_id: string
          to_emails: string[] | null
          user_email: string
        }
        ComputedFields: never
        Insert: {
          activity_created?: boolean | null
          attachment_count?: number | null
          attachment_names?: string[] | null
          body_text?: string | null
          cc_emails?: string[] | null
          created_at?: string | null
          from_email?: string | null
          from_name?: string | null
          gmail_message_id: string
          gmail_thread_id?: string | null
          has_attachments?: boolean | null
          id?: string
          lead_created?: boolean | null
          matched_account_id?: string | null
          matched_contact_id?: string | null
          matched_opportunity_id?: string | null
          received_at?: string | null
          snippet?: string | null
          subject?: string | null
          synced_at?: string | null
          tenant_id?: string
          to_emails?: string[] | null
          user_email: string
        }
        Update: {
          activity_created?: boolean | null
          attachment_count?: number | null
          attachment_names?: string[] | null
          body_text?: string | null
          cc_emails?: string[] | null
          created_at?: string | null
          from_email?: string | null
          from_name?: string | null
          gmail_message_id?: string
          gmail_thread_id?: string | null
          has_attachments?: boolean | null
          id?: string
          lead_created?: boolean | null
          matched_account_id?: string | null
          matched_contact_id?: string | null
          matched_opportunity_id?: string | null
          received_at?: string | null
          snippet?: string | null
          subject?: string | null
          synced_at?: string | null
          tenant_id?: string
          to_emails?: string[] | null
          user_email?: string
        }
        Relationships: [
          {
            foreignKeyName: "synced_emails_matched_account_id_fkey"
            columns: ["matched_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "synced_emails_matched_contact_id_fkey"
            columns: ["matched_contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "synced_emails_matched_opportunity_id_fkey"
            columns: ["matched_opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "synced_emails_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          assignee: string | null
          comments: string | null
          created_at: string
          created_by: string | null
          description: string | null
          due_at: string | null
          id: string
          priority: string | null
          related_contact_id: string | null
          related_opportunity_id: string | null
          source: string | null
          status: string
          tenant_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          assignee?: string | null
          comments?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_at?: string | null
          id?: string
          priority?: string | null
          related_contact_id?: string | null
          related_opportunity_id?: string | null
          source?: string | null
          status?: string
          tenant_id?: string
          title: string
        }
        Update: {
          assignee?: string | null
          comments?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_at?: string | null
          id?: string
          priority?: string | null
          related_contact_id?: string | null
          related_opportunity_id?: string | null
          source?: string | null
          status?: string
          tenant_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_related_contact_id_fkey"
            columns: ["related_contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_related_opportunity_id_fkey"
            columns: ["related_opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      team_roster: {
        Row: {
          active: boolean
          aliases: string[] | null
          color_token: string | null
          display_name: string
          email: string
          id: string
          is_external: boolean
          legacy_names: string[] | null
          sort_order: number
          tenant_id: string
          title: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          aliases?: string[] | null
          color_token?: string | null
          display_name: string
          email: string
          id: string
          is_external?: boolean
          legacy_names?: string[] | null
          sort_order?: number
          tenant_id?: string
          title?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          active?: boolean
          aliases?: string[] | null
          color_token?: string | null
          display_name?: string
          email?: string
          id?: string
          is_external?: boolean
          legacy_names?: string[] | null
          sort_order?: number
          tenant_id?: string
          title?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "team_roster_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_audit_events: {
        Row: {
          action: string
          actor_email: string | null
          actor_user_id: string | null
          created_at: string
          detail: NonNullable<Json>
          id: string
          target_id: string | null
          target_type: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_email?: string | null
          actor_user_id?: string | null
          created_at?: string
          detail?: NonNullable<Json>
          id?: string
          target_id?: string | null
          target_type?: string | null
          tenant_id?: string | null
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_user_id?: string | null
          created_at?: string
          detail?: NonNullable<Json>
          id?: string
          target_id?: string | null
          target_type?: string | null
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tenant_audit_events_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_invitations: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string | null
          revoked_at: string | null
          role: Database["public"]["Enums"]["tenant_member_role"]
          tenant_id: string
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["tenant_member_role"]
          tenant_id: string
          token?: string
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["tenant_member_role"]
          tenant_id?: string
          token?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_invitations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_memberships: {
        Row: {
          created_at: string
          email: string | null
          id: string
          invited_by: string | null
          is_default: boolean
          joined_at: string
          role: Database["public"]["Enums"]["tenant_member_role"]
          status: Database["public"]["Enums"]["tenant_membership_status"]
          tenant_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          invited_by?: string | null
          is_default?: boolean
          joined_at?: string
          role?: Database["public"]["Enums"]["tenant_member_role"]
          status?: Database["public"]["Enums"]["tenant_membership_status"]
          tenant_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          invited_by?: string | null
          is_default?: boolean
          joined_at?: string
          role?: Database["public"]["Enums"]["tenant_member_role"]
          status?: Database["public"]["Enums"]["tenant_membership_status"]
          tenant_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_memberships_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_onboarding_state: {
        Row: {
          completed_at: string | null
          completed_steps: string[]
          created_at: string
          current_step: string
          data: NonNullable<Json>
          id: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          completed_steps?: string[]
          created_at?: string
          current_step?: string
          data?: NonNullable<Json>
          id?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          completed_steps?: string[]
          created_at?: string
          current_step?: string
          data?: NonNullable<Json>
          id?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_onboarding_state_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_pricing_items: {
        Row: {
          active: boolean
          cadence: string
          category: string
          code: string
          cost: number
          created_at: string
          id: string
          label: string
          notes: string | null
          resale: number
          sort_order: number
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          cadence?: string
          category?: string
          code: string
          cost?: number
          created_at?: string
          id?: string
          label: string
          notes?: string | null
          resale?: number
          sort_order?: number
          tenant_id?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          cadence?: string
          category?: string
          code?: string
          cost?: number
          created_at?: string
          id?: string
          label?: string
          notes?: string | null
          resale?: number
          sort_order?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_pricing_items_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_provisioning_runs: {
        Row: {
          attempt: number
          created_at: string
          error: string | null
          finished_at: string | null
          id: string
          idempotency_key: string
          payload: NonNullable<Json>
          requested_by: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["provisioning_run_status"]
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempt?: number
          created_at?: string
          error?: string | null
          finished_at?: string | null
          id?: string
          idempotency_key: string
          payload?: NonNullable<Json>
          requested_by?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["provisioning_run_status"]
          tenant_id: string
          updated_at?: string
        }
        Update: {
          attempt?: number
          created_at?: string
          error?: string | null
          finished_at?: string | null
          id?: string
          idempotency_key?: string
          payload?: NonNullable<Json>
          requested_by?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["provisioning_run_status"]
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_provisioning_runs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_provisioning_steps: {
        Row: {
          created_at: string
          detail: NonNullable<Json>
          error: string | null
          finished_at: string | null
          id: string
          run_id: string
          started_at: string | null
          status: Database["public"]["Enums"]["provisioning_step_status"]
          step_key: string
          step_order: number
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: NonNullable<Json>
          error?: string | null
          finished_at?: string | null
          id?: string
          run_id: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["provisioning_step_status"]
          step_key: string
          step_order?: number
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          detail?: NonNullable<Json>
          error?: string | null
          finished_at?: string | null
          id?: string
          run_id?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["provisioning_step_status"]
          step_key?: string
          step_order?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_provisioning_steps_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "tenant_provisioning_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenant_provisioning_steps_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          activated_at: string | null
          billing_email: string | null
          branding: NonNullable<Json>
          created_at: string
          created_by: string | null
          id: string
          is_legacy: boolean
          name: string
          primary_contact_email: string | null
          settings: NonNullable<Json>
          slug: string
          status: Database["public"]["Enums"]["tenant_status"]
          suspended_at: string | null
          suspended_reason: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          billing_email?: string | null
          branding?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          is_legacy?: boolean
          name: string
          primary_contact_email?: string | null
          settings?: NonNullable<Json>
          slug: string
          status?: Database["public"]["Enums"]["tenant_status"]
          suspended_at?: string | null
          suspended_reason?: string | null
          updated_at?: string
        }
        Update: {
          activated_at?: string | null
          billing_email?: string | null
          branding?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          is_legacy?: boolean
          name?: string
          primary_contact_email?: string | null
          settings?: NonNullable<Json>
          slug?: string
          status?: Database["public"]["Enums"]["tenant_status"]
          suspended_at?: string | null
          suspended_reason?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      terminal_updates: {
        Row: {
          created_at: string
          description: string
          icon_name: string
          id: string
          published_date: string
          tenant_id: string
          title: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          icon_name?: string
          id?: string
          published_date?: string
          tenant_id?: string
          title: string
          type?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          icon_name?: string
          id?: string
          published_date?: string
          tenant_id?: string
          title?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "terminal_updates_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      user_favorites: {
        Row: {
          created_at: string
          id: string
          shortcut_url: string
          tenant_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          shortcut_url: string
          tenant_id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          shortcut_url?: string
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_favorites_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          tenant_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          tenant_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          tenant_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      user_sessions: {
        Row: {
          duration_minutes: number | null
          id: string
          logged_in_at: string
          logged_out_at: string | null
          tenant_id: string
          user_email: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          duration_minutes?: never
          id?: string
          logged_in_at?: string
          logged_out_at?: string | null
          tenant_id?: string
          user_email: string
          user_id: string
        }
        Update: {
          duration_minutes?: never
          id?: string
          logged_in_at?: string
          logged_out_at?: string | null
          tenant_id?: string
          user_email?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_sessions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      validation_reports: {
        Row: {
          classification_issues: NonNullable<Json>
          confidence: string | null
          created_at: string
          data_gaps: NonNullable<Json>
          document_completeness: NonNullable<Json>
          id: string
          no_change: boolean
          opportunity_id: string
          readiness_score: string
          recommendation: string | null
          recommended_actions: NonNullable<Json>
          risk_flags: NonNullable<Json>
          risk_tier: string | null
          score: number | null
          summary: string | null
          tenant_id: string
          triggered_by: string
          website_score: number | null
        }
        ComputedFields: never
        Insert: {
          classification_issues?: NonNullable<Json>
          confidence?: string | null
          created_at?: string
          data_gaps?: NonNullable<Json>
          document_completeness?: NonNullable<Json>
          id?: string
          no_change?: boolean
          opportunity_id: string
          readiness_score?: string
          recommendation?: string | null
          recommended_actions?: NonNullable<Json>
          risk_flags?: NonNullable<Json>
          risk_tier?: string | null
          score?: number | null
          summary?: string | null
          tenant_id?: string
          triggered_by: string
          website_score?: number | null
        }
        Update: {
          classification_issues?: NonNullable<Json>
          confidence?: string | null
          created_at?: string
          data_gaps?: NonNullable<Json>
          document_completeness?: NonNullable<Json>
          id?: string
          no_change?: boolean
          opportunity_id?: string
          readiness_score?: string
          recommendation?: string | null
          recommended_actions?: NonNullable<Json>
          risk_flags?: NonNullable<Json>
          risk_tier?: string | null
          score?: number | null
          summary?: string | null
          tenant_id?: string
          triggered_by?: string
          website_score?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "validation_reports_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "validation_reports_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      website_scrutiny_reports: {
        Row: {
          created_at: string
          id: string
          no_change: boolean
          opportunity_id: string
          recommendations: NonNullable<Json>
          red_flags: NonNullable<Json>
          requirements_met: NonNullable<Json>
          score: number
          score_label: string
          summary: string | null
          tenant_id: string
          triggered_by: string
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          no_change?: boolean
          opportunity_id: string
          recommendations?: NonNullable<Json>
          red_flags?: NonNullable<Json>
          requirements_met?: NonNullable<Json>
          score?: number
          score_label?: string
          summary?: string | null
          tenant_id?: string
          triggered_by?: string
          website_url?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          no_change?: boolean
          opportunity_id?: string
          recommendations?: NonNullable<Json>
          red_flags?: NonNullable<Json>
          requirements_met?: NonNullable<Json>
          score?: number
          score_label?: string
          summary?: string | null
          tenant_id?: string
          triggered_by?: string
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "website_scrutiny_reports_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "website_scrutiny_reports_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      quote_acceptance_summary: {
        Row: {
          acceptance_id: string | null
          accepted_at: string | null
          account_id: string | null
          ach_authorized: boolean | null
          client_business_name: string | null
          contact_id: string | null
          fee_schedule_hash: string | null
          ip_address: unknown
          is_void: boolean | null
          opportunity_id: string | null
          quote_id: string | null
          quote_number: string | null
          sender_email: string | null
          signatory_email: string | null
          signatory_name: string | null
          signatory_title: string | null
          status: string | null
          terms_version: string | null
          voided_at: string | null
          voided_by_email: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "quotes_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_opportunity_id_fkey"
            columns: ["opportunity_id"]
            isOneToOne: false
            referencedRelation: "opportunities"
            referencedColumns: ["id"]
          },
        ]
      }
      referrer_balances: {
        Row: {
          active: boolean | null
          attribution_only: boolean | null
          balance_amount: number | null
          commission_entries: number | null
          email: string | null
          full_name: string | null
          last_paid_at: string | null
          last_period_end: string | null
          lifetime_amount: number | null
          minimum_payout: number | null
          paid_amount: number | null
          payable_amount: number | null
          pending_amount: number | null
          referrer_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      referrer_commission_records: {
        Row: {
          account_id: string | null
          at_cap: boolean | null
          commission_rate: number | null
          company_commission: number | null
          company_name: string | null
          gateway_invoiced: number | null
          gateway_margin: number | null
          monthly_cap_per_merchant: number | null
          payout: number | null
          period_end: string | null
          period_id: string | null
          period_start: string | null
          processing_residual: number | null
          record_id: string | null
          referrer_id: string | null
          transaction_count: number | null
          transaction_volume: number | null
          uncapped_payout: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "accounts_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "referrer_balances"
            referencedColumns: ["referrer_id"]
          },
          {
            foreignKeyName: "accounts_referrer_id_fkey"
            columns: ["referrer_id"]
            isOneToOne: false
            referencedRelation: "referrers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commission_records_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commission_records_period_id_fkey"
            columns: ["period_id"]
            isOneToOne: false
            referencedRelation: "commission_periods"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      account_downstream_void_month: {
        Args: { _account_id: string }
        Returns: string
      }
      archive_stale_closed_tickets: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      build_referrer_ledger: {
        Args: Record<PropertyKey, never>
        Returns: {
          inserted: number
          promoted: number
        }[]
      }
      can_read_chat_attachment: { Args: { _name: string }; Returns: boolean }
      can_read_merchant_file: { Args: { _name: string }; Returns: boolean }
      current_referrer_id: { Args: Record<PropertyKey, never>; Returns: string }
      current_tenant_id: { Args: Record<PropertyKey, never>; Returns: string }
      current_user_email: { Args: Record<PropertyKey, never>; Returns: string }
      default_tenant_id: { Args: Record<PropertyKey, never>; Returns: string }
      ensure_office_avatar: {
        Args: { p_email: string }
        Returns: {
          created_at: string
          desk_x: number
          desk_z: number
          email: string
          hair_color: number
          hairstyle: string | null
          name: string
          scale: number
          shirt_color: number
          skin_color: number
          tenant_id: string
          title: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "office_avatars"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      gateway_billed: { Args: { _txn_count: number }; Returns: number }
      gateway_cost: { Args: { _txn_count: number }; Returns: number }
      gateway_net: { Args: { _txn_count: number }; Returns: number }
      get_or_create_general_channel: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_tenant_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _tenant_id: string
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_admin_email: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_blocked_recipient: { Args: { _email: string }; Returns: boolean }
      is_blocked_support_domain: { Args: { _email: string }; Returns: boolean }
      is_internal_staff: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_merchanthaus_staff: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_platform_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_referrer: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_tenant_admin: { Args: { _tenant_id: string }; Returns: boolean }
      is_tenant_member: { Args: { _tenant_id: string }; Returns: boolean }
      link_opportunity_to_referrer: {
        Args: { p_application_email: string; p_opportunity_id: string }
        Returns: undefined
      }
      next_billing_doc_number: {
        Args: { p_doc_type: string; p_year: number }
        Returns: string
      }
      outreach_due_at: {
        Args: {
          contact_zone?: string
          day_number: number
          start_on: string
          touch_channel: string
          touch_no?: number
        }
        Returns: string
      }
      outreach_email_suppressed: {
        Args: { p_email: string; p_tenant: string }
        Returns: boolean
      }
      outreach_notify_due: { Args: Record<PropertyKey, never>; Returns: number }
      outreach_touch_template: {
        Args: Record<PropertyKey, never>
        Returns: {
          channel: string
          thread_touch: number
          title: string
          touch_number: number
          working_day: number
        }[]
      }
      outreach_working_day: { Args: { d: string }; Returns: boolean }
      partner_commission_rate: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      partner_share: {
        Args: { _cap?: number; _net: number; _rate?: number }
        Returns: number
      }
      post_system_chat_message: {
        Args: { p_channel_name?: string; p_content: string }
        Returns: undefined
      }
      prune_client_errors: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      prune_rate_limit_events: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      referrer_owns: { Args: { _referrer_id: string }; Returns: boolean }
      referrer_owns_account: { Args: { _account_id: string }; Returns: boolean }
      referrer_payable_on: { Args: { _period_end: string }; Returns: string }
      resolve_assignee_email: { Args: { input: string }; Returns: string }
      send_system_dm: {
        Args: { p_content: string; p_receiver_email: string }
        Returns: undefined
      }
      support_email_domain: { Args: { _email: string }; Returns: string }
      tenant_visible: { Args: { _tenant_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "user" | "staff" | "finance"
      provisioning_run_status:
        | "pending"
        | "running"
        | "succeeded"
        | "failed"
        | "cancelled"
      provisioning_step_status:
        | "pending"
        | "running"
        | "succeeded"
        | "failed"
        | "skipped"
      tenant_member_role: "owner" | "admin" | "member"
      tenant_membership_status: "invited" | "active" | "suspended" | "revoked"
      tenant_status:
        | "pending"
        | "provisioning"
        | "ready"
        | "active"
        | "suspended"
        | "failed"
        | "deactivated"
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
      app_role: ["admin", "user", "staff", "finance"],
      provisioning_run_status: [
        "pending",
        "running",
        "succeeded",
        "failed",
        "cancelled",
      ],
      provisioning_step_status: [
        "pending",
        "running",
        "succeeded",
        "failed",
        "skipped",
      ],
      tenant_member_role: ["owner", "admin", "member"],
      tenant_membership_status: ["invited", "active", "suspended", "revoked"],
      tenant_status: [
        "pending",
        "provisioning",
        "ready",
        "active",
        "suspended",
        "failed",
        "deactivated",
      ],
    },
  },
} as const
