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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      affiliates: {
        Row: {
          code: string
          created_at: string
          id: string
          pix_key: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          code: string
          created_at?: string
          id?: string
          pix_key?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          pix_key?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_chat_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          role: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_usage: {
        Row: {
          count: number
          created_at: string
          id: string
          month: string
          updated_at: string
          user_id: string
        }
        Insert: {
          count?: number
          created_at?: string
          id?: string
          month: string
          updated_at?: string
          user_id: string
        }
        Update: {
          count?: number
          created_at?: string
          id?: string
          month?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      card_installments: {
        Row: {
          alert_enabled: boolean
          card_name: string | null
          category: string | null
          created_at: string
          current_installment: number
          due_day: number
          id: string
          installment_value: number
          is_active: boolean
          name: string
          start_date: string
          total_installments: number
          total_value: number
          updated_at: string
          user_id: string
        }
        Insert: {
          alert_enabled?: boolean
          card_name?: string | null
          category?: string | null
          created_at?: string
          current_installment?: number
          due_day: number
          id?: string
          installment_value: number
          is_active?: boolean
          name: string
          start_date: string
          total_installments: number
          total_value: number
          updated_at?: string
          user_id: string
        }
        Update: {
          alert_enabled?: boolean
          card_name?: string | null
          category?: string | null
          created_at?: string
          current_installment?: number
          due_day?: number
          id?: string
          installment_value?: number
          is_active?: boolean
          name?: string
          start_date?: string
          total_installments?: number
          total_value?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      changelog: {
        Row: {
          attachment_url: string | null
          created_at: string
          description: string
          id: string
          is_published: boolean | null
          published_at: string
          title: string
          type: string
          version: string
        }
        Insert: {
          attachment_url?: string | null
          created_at?: string
          description: string
          id?: string
          is_published?: boolean | null
          published_at?: string
          title: string
          type?: string
          version: string
        }
        Update: {
          attachment_url?: string | null
          created_at?: string
          description?: string
          id?: string
          is_published?: boolean | null
          published_at?: string
          title?: string
          type?: string
          version?: string
        }
        Relationships: []
      }
      changelog_reads: {
        Row: {
          changelog_id: string
          id: string
          read_at: string
          user_id: string
        }
        Insert: {
          changelog_id: string
          id?: string
          read_at?: string
          user_id: string
        }
        Update: {
          changelog_id?: string
          id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "changelog_reads_changelog_id_fkey"
            columns: ["changelog_id"]
            isOneToOne: false
            referencedRelation: "changelog"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_sessions: {
        Row: {
          closed_at: string | null
          created_at: string | null
          id: string
          status: string | null
          support_agent_id: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          closed_at?: string | null
          created_at?: string | null
          id?: string
          status?: string | null
          support_agent_id?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          closed_at?: string | null
          created_at?: string | null
          id?: string
          status?: string | null
          support_agent_id?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      commissions: {
        Row: {
          affiliate_id: string
          amount_cents: number
          available_at: string
          created_at: string
          currency: string
          id: string
          period_end: string | null
          period_start: string | null
          referral_id: string
          status: string
          stripe_invoice_id: string
          updated_at: string
        }
        Insert: {
          affiliate_id: string
          amount_cents: number
          available_at: string
          created_at?: string
          currency?: string
          id?: string
          period_end?: string | null
          period_start?: string | null
          referral_id: string
          status?: string
          stripe_invoice_id: string
          updated_at?: string
        }
        Update: {
          affiliate_id?: string
          amount_cents?: number
          available_at?: string
          created_at?: string
          currency?: string
          id?: string
          period_end?: string | null
          period_start?: string | null
          referral_id?: string
          status?: string
          stripe_invoice_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "commissions_affiliate_id_fkey"
            columns: ["affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commissions_referral_id_fkey"
            columns: ["referral_id"]
            isOneToOne: false
            referencedRelation: "referrals"
            referencedColumns: ["id"]
          },
        ]
      }
      couple_achievements: {
        Row: {
          code: string
          couple_id: string
          created_at: string
          id: string
          progress: number
          unlocked: boolean
          unlocked_at: string | null
        }
        Insert: {
          code: string
          couple_id: string
          created_at?: string
          id?: string
          progress?: number
          unlocked?: boolean
          unlocked_at?: string | null
        }
        Update: {
          code?: string
          couple_id?: string
          created_at?: string
          id?: string
          progress?: number
          unlocked?: boolean
          unlocked_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "couple_achievements_couple_id_fkey"
            columns: ["couple_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      couple_activities: {
        Row: {
          action: string
          actor_id: string
          couple_id: string
          created_at: string
          entity_id: string | null
          entity_type: string | null
          id: string
          metadata: Json
        }
        Insert: {
          action: string
          actor_id: string
          couple_id: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          metadata?: Json
        }
        Update: {
          action?: string
          actor_id?: string
          couple_id?: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          metadata?: Json
        }
        Relationships: [
          {
            foreignKeyName: "couple_activities_couple_id_fkey"
            columns: ["couple_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      couple_assets: {
        Row: {
          category: string
          couple_id: string
          created_at: string
          created_by: string
          id: string
          name: string
          notes: string | null
          updated_at: string
          value: number
        }
        Insert: {
          category: string
          couple_id: string
          created_at?: string
          created_by: string
          id?: string
          name: string
          notes?: string | null
          updated_at?: string
          value?: number
        }
        Update: {
          category?: string
          couple_id?: string
          created_at?: string
          created_by?: string
          id?: string
          name?: string
          notes?: string | null
          updated_at?: string
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "couple_assets_couple_id_fkey"
            columns: ["couple_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      couple_checkins: {
        Row: {
          completed: boolean
          completed_at: string | null
          completed_by: string
          couple_id: string
          created_at: string
          id: string
          summary: Json
          week_start: string
        }
        Insert: {
          completed?: boolean
          completed_at?: string | null
          completed_by: string
          couple_id: string
          created_at?: string
          id?: string
          summary?: Json
          week_start: string
        }
        Update: {
          completed?: boolean
          completed_at?: string | null
          completed_by?: string
          couple_id?: string
          created_at?: string
          id?: string
          summary?: Json
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "couple_checkins_couple_id_fkey"
            columns: ["couple_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      couple_dream_contributions: {
        Row: {
          amount: number
          contributed_on: string
          couple_id: string
          created_at: string
          dream_id: string
          id: string
          member_id: string
          notes: string | null
        }
        Insert: {
          amount: number
          contributed_on?: string
          couple_id: string
          created_at?: string
          dream_id: string
          id?: string
          member_id: string
          notes?: string | null
        }
        Update: {
          amount?: number
          contributed_on?: string
          couple_id?: string
          created_at?: string
          dream_id?: string
          id?: string
          member_id?: string
          notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "couple_dream_contributions_couple_id_fkey"
            columns: ["couple_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "couple_dream_contributions_dream_id_fkey"
            columns: ["dream_id"]
            isOneToOne: false
            referencedRelation: "couple_dreams"
            referencedColumns: ["id"]
          },
        ]
      }
      couple_dreams: {
        Row: {
          achieved: boolean
          achieved_at: string | null
          couple_id: string
          created_at: string
          created_by: string
          current_amount: number
          deadline: string | null
          id: string
          image_url: string | null
          name: string
          target_amount: number
          updated_at: string
          url: string | null
        }
        Insert: {
          achieved?: boolean
          achieved_at?: string | null
          couple_id: string
          created_at?: string
          created_by: string
          current_amount?: number
          deadline?: string | null
          id?: string
          image_url?: string | null
          name: string
          target_amount?: number
          updated_at?: string
          url?: string | null
        }
        Update: {
          achieved?: boolean
          achieved_at?: string | null
          couple_id?: string
          created_at?: string
          created_by?: string
          current_amount?: number
          deadline?: string | null
          id?: string
          image_url?: string | null
          name?: string
          target_amount?: number
          updated_at?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "couple_dreams_couple_id_fkey"
            columns: ["couple_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      couple_expenses: {
        Row: {
          amount: number
          category: string | null
          couple_id: string
          created_at: string
          created_by: string
          expense_date: string
          id: string
          installments_current: number | null
          installments_total: number | null
          name: string
          notes: string | null
          recurrence: string
          responsible: string
          status: string
          updated_at: string
        }
        Insert: {
          amount?: number
          category?: string | null
          couple_id: string
          created_at?: string
          created_by: string
          expense_date?: string
          id?: string
          installments_current?: number | null
          installments_total?: number | null
          name: string
          notes?: string | null
          recurrence?: string
          responsible?: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          category?: string | null
          couple_id?: string
          created_at?: string
          created_by?: string
          expense_date?: string
          id?: string
          installments_current?: number | null
          installments_total?: number | null
          name?: string
          notes?: string | null
          recurrence?: string
          responsible?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "couple_expenses_couple_id_fkey"
            columns: ["couple_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      couple_incomes: {
        Row: {
          amount: number
          couple_id: string
          created_at: string
          id: string
          member_id: string
          name: string
          notes: string | null
          received_on: string | null
          recurrence: string
          updated_at: string
        }
        Insert: {
          amount?: number
          couple_id: string
          created_at?: string
          id?: string
          member_id: string
          name: string
          notes?: string | null
          received_on?: string | null
          recurrence?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          couple_id?: string
          created_at?: string
          id?: string
          member_id?: string
          name?: string
          notes?: string | null
          received_on?: string | null
          recurrence?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "couple_incomes_couple_id_fkey"
            columns: ["couple_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      couple_investments: {
        Row: {
          couple_id: string
          created_at: string
          created_by: string
          current_amount: number
          id: string
          institution: string | null
          invested_amount: number
          name: string
          notes: string | null
          type: string
          updated_at: string
        }
        Insert: {
          couple_id: string
          created_at?: string
          created_by: string
          current_amount?: number
          id?: string
          institution?: string | null
          invested_amount?: number
          name: string
          notes?: string | null
          type: string
          updated_at?: string
        }
        Update: {
          couple_id?: string
          created_at?: string
          created_by?: string
          current_amount?: number
          id?: string
          institution?: string | null
          invested_amount?: number
          name?: string
          notes?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "couple_investments_couple_id_fkey"
            columns: ["couple_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      couple_invites: {
        Row: {
          accepted_at: string | null
          couple_id: string
          created_at: string
          expires_at: string
          id: string
          invitee_email: string
          sender_id: string
          status: string
          token: string
        }
        Insert: {
          accepted_at?: string | null
          couple_id: string
          created_at?: string
          expires_at?: string
          id?: string
          invitee_email: string
          sender_id: string
          status?: string
          token?: string
        }
        Update: {
          accepted_at?: string | null
          couple_id?: string
          created_at?: string
          expires_at?: string
          id?: string
          invitee_email?: string
          sender_id?: string
          status?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "couple_invites_couple_id_fkey"
            columns: ["couple_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      couples: {
        Row: {
          couple_name: string | null
          created_at: string
          id: string
          owner_id: string
          partner_id: string | null
          started_at: string
          status: string
          updated_at: string
        }
        Insert: {
          couple_name?: string | null
          created_at?: string
          id?: string
          owner_id: string
          partner_id?: string | null
          started_at?: string
          status?: string
          updated_at?: string
        }
        Update: {
          couple_name?: string | null
          created_at?: string
          id?: string
          owner_id?: string
          partner_id?: string | null
          started_at?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      credit_card_bills: {
        Row: {
          amount: number
          card_name: string
          created_at: string
          due_date: string | null
          id: string
          is_paid: boolean
          notes: string | null
          paid_at: string | null
          reference_month: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount?: number
          card_name: string
          created_at?: string
          due_date?: string | null
          id?: string
          is_paid?: boolean
          notes?: string | null
          paid_at?: string | null
          reference_month: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          card_name?: string
          created_at?: string
          due_date?: string | null
          id?: string
          is_paid?: boolean
          notes?: string | null
          paid_at?: string | null
          reference_month?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      debts: {
        Row: {
          alert_enabled: boolean
          created_at: string
          current_installment: number | null
          debt_date: string
          debt_name: string
          description: string | null
          id: string
          installment_value: number | null
          is_installment: boolean
          is_paid: boolean
          paid_at: string | null
          payment_date: string
          person_name: string
          total_installments: number | null
          total_value: number
          type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          alert_enabled?: boolean
          created_at?: string
          current_installment?: number | null
          debt_date: string
          debt_name: string
          description?: string | null
          id?: string
          installment_value?: number | null
          is_installment?: boolean
          is_paid?: boolean
          paid_at?: string | null
          payment_date: string
          person_name: string
          total_installments?: number | null
          total_value: number
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          alert_enabled?: boolean
          created_at?: string
          current_installment?: number | null
          debt_date?: string
          debt_name?: string
          description?: string | null
          id?: string
          installment_value?: number | null
          is_installment?: boolean
          is_paid?: boolean
          paid_at?: string | null
          payment_date?: string
          person_name?: string
          total_installments?: number | null
          total_value?: number
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      financing_payments: {
        Row: {
          amount_paid: number
          created_at: string
          financing_id: string
          id: string
          installment_number: number
          interest_paid: number
          notes: string | null
          paid_at: string
          principal_paid: number
          remaining_balance: number
          updated_at: string
          user_id: string
        }
        Insert: {
          amount_paid: number
          created_at?: string
          financing_id: string
          id?: string
          installment_number: number
          interest_paid?: number
          notes?: string | null
          paid_at?: string
          principal_paid?: number
          remaining_balance?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_paid?: number
          created_at?: string
          financing_id?: string
          id?: string
          installment_number?: number
          interest_paid?: number
          notes?: string | null
          paid_at?: string
          principal_paid?: number
          remaining_balance?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "financing_payments_financing_id_fkey"
            columns: ["financing_id"]
            isOneToOne: false
            referencedRelation: "financings"
            referencedColumns: ["id"]
          },
        ]
      }
      financings: {
        Row: {
          alert_enabled: boolean
          asset_type: string
          created_at: string
          current_installment: number
          down_payment: number
          due_day: number
          financed_amount: number
          id: string
          installment_value: number
          institution: string | null
          interest_rate: number
          name: string
          notes: string | null
          start_date: string
          status: string
          term_months: number
          updated_at: string
          user_id: string
        }
        Insert: {
          alert_enabled?: boolean
          asset_type?: string
          created_at?: string
          current_installment?: number
          down_payment?: number
          due_day: number
          financed_amount: number
          id?: string
          installment_value: number
          institution?: string | null
          interest_rate?: number
          name: string
          notes?: string | null
          start_date: string
          status?: string
          term_months: number
          updated_at?: string
          user_id: string
        }
        Update: {
          alert_enabled?: boolean
          asset_type?: string
          created_at?: string
          current_installment?: number
          down_payment?: number
          due_day?: number
          financed_amount?: number
          id?: string
          installment_value?: number
          institution?: string | null
          interest_rate?: number
          name?: string
          notes?: string | null
          start_date?: string
          status?: string
          term_months?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      invites: {
        Row: {
          accepted_at: string | null
          covered_by: string | null
          covered_name: string | null
          created_at: string | null
          from_user_id: string
          id: string
          sent_at: string
          shared_subscription_id: string
          status: string
          to_email: string | null
          token: string | null
          updated_at: string | null
        }
        Insert: {
          accepted_at?: string | null
          covered_by?: string | null
          covered_name?: string | null
          created_at?: string | null
          from_user_id: string
          id?: string
          sent_at?: string
          shared_subscription_id: string
          status?: string
          to_email?: string | null
          token?: string | null
          updated_at?: string | null
        }
        Update: {
          accepted_at?: string | null
          covered_by?: string | null
          covered_name?: string | null
          created_at?: string | null
          from_user_id?: string
          id?: string
          sent_at?: string
          shared_subscription_id?: string
          status?: string
          to_email?: string | null
          token?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invites_shared_subscription_id_fkey"
            columns: ["shared_subscription_id"]
            isOneToOne: false
            referencedRelation: "shared_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      loan_payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          installment_number: number
          loan_id: string
          notes: string | null
          paid_at: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount?: number
          created_at?: string
          id?: string
          installment_number?: number
          loan_id: string
          notes?: string | null
          paid_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          installment_number?: number
          loan_id?: string
          notes?: string | null
          paid_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "loan_payments_loan_id_fkey"
            columns: ["loan_id"]
            isOneToOne: false
            referencedRelation: "loans"
            referencedColumns: ["id"]
          },
        ]
      }
      loans: {
        Row: {
          created_at: string
          due_day: number
          id: string
          installment_value: number
          interest_rate: number
          lender: string | null
          loan_type: string
          name: string
          notes: string | null
          paid_installments: number
          principal_amount: number
          start_date: string
          status: string
          total_amount: number
          total_installments: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          due_day?: number
          id?: string
          installment_value?: number
          interest_rate?: number
          lender?: string | null
          loan_type?: string
          name: string
          notes?: string | null
          paid_installments?: number
          principal_amount?: number
          start_date?: string
          status?: string
          total_amount?: number
          total_installments?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          due_day?: number
          id?: string
          installment_value?: number
          interest_rate?: number
          lender?: string | null
          loan_type?: string
          name?: string
          notes?: string | null
          paid_installments?: number
          principal_amount?: number
          start_date?: string
          status?: string
          total_amount?: number
          total_installments?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      password_reset_codes: {
        Row: {
          code: string
          created_at: string
          email: string
          expires_at: string
          id: string
          used: boolean
        }
        Insert: {
          code: string
          created_at?: string
          email: string
          expires_at: string
          id?: string
          used?: boolean
        }
        Update: {
          code?: string
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          used?: boolean
        }
        Relationships: []
      }
      payout_requests: {
        Row: {
          affiliate_id: string
          amount_cents: number
          created_at: string
          id: string
          notes: string | null
          paid_at: string | null
          pix_key: string
          status: string
          updated_at: string
        }
        Insert: {
          affiliate_id: string
          amount_cents: number
          created_at?: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          pix_key: string
          status?: string
          updated_at?: string
        }
        Update: {
          affiliate_id?: string
          amount_cents?: number
          created_at?: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          pix_key?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payout_requests_affiliate_id_fkey"
            columns: ["affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliates"
            referencedColumns: ["id"]
          },
        ]
      }
      pluggy_accounts: {
        Row: {
          balance: number | null
          created_at: string
          currency: string | null
          id: string
          item_id: string
          name: string | null
          pluggy_account_id: string
          subtype: string | null
          type: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          balance?: number | null
          created_at?: string
          currency?: string | null
          id?: string
          item_id: string
          name?: string | null
          pluggy_account_id: string
          subtype?: string | null
          type?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number | null
          created_at?: string
          currency?: string | null
          id?: string
          item_id?: string
          name?: string | null
          pluggy_account_id?: string
          subtype?: string | null
          type?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pluggy_accounts_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "pluggy_items"
            referencedColumns: ["id"]
          },
        ]
      }
      pluggy_items: {
        Row: {
          connector_id: number | null
          created_at: string
          id: string
          institution_logo: string | null
          institution_name: string | null
          last_synced_at: string | null
          pluggy_item_id: string
          status: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          connector_id?: number | null
          created_at?: string
          id?: string
          institution_logo?: string | null
          institution_name?: string | null
          last_synced_at?: string | null
          pluggy_item_id: string
          status?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          connector_id?: number | null
          created_at?: string
          id?: string
          institution_logo?: string | null
          institution_name?: string | null
          last_synced_at?: string | null
          pluggy_item_id?: string
          status?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      pluggy_transactions: {
        Row: {
          account_id: string
          amount: number
          category: string | null
          created_at: string
          currency: string | null
          date: string
          description: string | null
          id: string
          pluggy_transaction_id: string
          type: string | null
          user_id: string
        }
        Insert: {
          account_id: string
          amount: number
          category?: string | null
          created_at?: string
          currency?: string | null
          date: string
          description?: string | null
          id?: string
          pluggy_transaction_id: string
          type?: string | null
          user_id: string
        }
        Update: {
          account_id?: string
          amount?: number
          category?: string | null
          created_at?: string
          currency?: string | null
          date?: string
          description?: string | null
          id?: string
          pluggy_transaction_id?: string
          type?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pluggy_transactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "pluggy_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_ticket_seen: {
        Row: {
          seen_at: string
          signature: string
          user_id: string
        }
        Insert: {
          seen_at?: string
          signature: string
          user_id: string
        }
        Update: {
          seen_at?: string
          signature?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          email: string | null
          full_name: string | null
          id: string
          phone_number: string | null
          updated_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id: string
          phone_number?: string | null
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          full_name?: string | null
          id?: string
          phone_number?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      referrals: {
        Row: {
          affiliate_id: string
          approved_at: string | null
          created_at: string
          first_seen_at: string
          id: string
          referred_user_id: string
          signup_at: string | null
          status: string
          updated_at: string
        }
        Insert: {
          affiliate_id: string
          approved_at?: string | null
          created_at?: string
          first_seen_at?: string
          id?: string
          referred_user_id: string
          signup_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          affiliate_id?: string
          approved_at?: string | null
          created_at?: string
          first_seen_at?: string
          id?: string
          referred_user_id?: string
          signup_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrals_affiliate_id_fkey"
            columns: ["affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliates"
            referencedColumns: ["id"]
          },
        ]
      }
      shared_subscription_partners: {
        Row: {
          covers: string[]
          created_at: string | null
          email: string
          id: string
          name: string
          shared_subscription_id: string
          status: string
          updated_at: string | null
          user_id: string | null
          value: number
        }
        Insert: {
          covers?: string[]
          created_at?: string | null
          email: string
          id?: string
          name: string
          shared_subscription_id: string
          status?: string
          updated_at?: string | null
          user_id?: string | null
          value: number
        }
        Update: {
          covers?: string[]
          created_at?: string | null
          email?: string
          id?: string
          name?: string
          shared_subscription_id?: string
          status?: string
          updated_at?: string | null
          user_id?: string | null
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "shared_subscription_partners_shared_subscription_id_fkey"
            columns: ["shared_subscription_id"]
            isOneToOne: false
            referencedRelation: "shared_subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      shared_subscriptions: {
        Row: {
          created_at: string | null
          frequency: string
          id: string
          is_active: boolean | null
          name: string
          payment_method: string
          recurring_billing: boolean | null
          renewal_date: string
          split_mode: string
          total_value: number
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          frequency: string
          id?: string
          is_active?: boolean | null
          name: string
          payment_method: string
          recurring_billing?: boolean | null
          renewal_date: string
          split_mode?: string
          total_value: number
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          frequency?: string
          id?: string
          is_active?: boolean | null
          name?: string
          payment_method?: string
          recurring_billing?: boolean | null
          renewal_date?: string
          split_mode?: string
          total_value?: number
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          id: string
          key: string
          updated_at: string
          updated_by: string | null
          value: Json
        }
        Insert: {
          id?: string
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Update: {
          id?: string
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Relationships: []
      }
      subscription_plans: {
        Row: {
          billing_interval: string
          created_at: string | null
          description: string | null
          features: Json | null
          id: string
          is_active: boolean | null
          is_popular: boolean | null
          max_subscriptions: number | null
          name: string
          price: number
          stripe_price_id: string | null
          updated_at: string | null
        }
        Insert: {
          billing_interval?: string
          created_at?: string | null
          description?: string | null
          features?: Json | null
          id?: string
          is_active?: boolean | null
          is_popular?: boolean | null
          max_subscriptions?: number | null
          name: string
          price?: number
          stripe_price_id?: string | null
          updated_at?: string | null
        }
        Update: {
          billing_interval?: string
          created_at?: string | null
          description?: string | null
          features?: Json | null
          id?: string
          is_active?: boolean | null
          is_popular?: boolean | null
          max_subscriptions?: number | null
          name?: string
          price?: number
          stripe_price_id?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          created_at: string | null
          frequency: string
          id: string
          is_active: boolean | null
          name: string
          next_value: number | null
          payment_method: string
          plan_to_cancel: boolean
          renewal_date: string
          trial_end_date: string | null
          updated_at: string | null
          user_id: string
          value: number
          website: string | null
        }
        Insert: {
          created_at?: string | null
          frequency: string
          id?: string
          is_active?: boolean | null
          name: string
          next_value?: number | null
          payment_method: string
          plan_to_cancel?: boolean
          renewal_date: string
          trial_end_date?: string | null
          updated_at?: string | null
          user_id: string
          value: number
          website?: string | null
        }
        Update: {
          created_at?: string | null
          frequency?: string
          id?: string
          is_active?: boolean | null
          name?: string
          next_value?: number | null
          payment_method?: string
          plan_to_cancel?: boolean
          renewal_date?: string
          trial_end_date?: string | null
          updated_at?: string | null
          user_id?: string
          value?: number
          website?: string | null
        }
        Relationships: []
      }
      support_contacts: {
        Row: {
          created_at: string | null
          email: string
          id: string
          message: string
          name: string
          status: string | null
          subject: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          email: string
          id?: string
          message: string
          name: string
          status?: string | null
          subject: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string
          id?: string
          message?: string
          name?: string
          status?: string | null
          subject?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      support_messages: {
        Row: {
          created_at: string | null
          id: string
          is_read: boolean | null
          message: string
          sender_type: string
          session_id: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          message: string
          sender_type: string
          session_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          message?: string
          sender_type?: string
          session_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "support_messages_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "chat_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          category: string | null
          completed: boolean
          completed_at: string | null
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          priority: string
          reminder_date: string | null
          reminder_enabled: boolean
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string | null
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: string
          reminder_date?: string | null
          reminder_enabled?: boolean
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string | null
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: string
          reminder_date?: string | null
          reminder_enabled?: boolean
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_2fa: {
        Row: {
          backup_codes: string[] | null
          created_at: string | null
          id: string
          is_enabled: boolean
          secret: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          backup_codes?: string[] | null
          created_at?: string | null
          id?: string
          is_enabled?: boolean
          secret?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          backup_codes?: string[] | null
          created_at?: string | null
          id?: string
          is_enabled?: boolean
          secret?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_feedback: {
        Row: {
          comment: string | null
          created_at: string
          emoji: string
          feature: string | null
          id: string
          page: string
          show_on_landing: boolean | null
          user_id: string | null
        }
        Insert: {
          comment?: string | null
          created_at?: string
          emoji: string
          feature?: string | null
          id?: string
          page: string
          show_on_landing?: boolean | null
          user_id?: string | null
        }
        Update: {
          comment?: string | null
          created_at?: string
          emoji?: string
          feature?: string | null
          id?: string
          page?: string
          show_on_landing?: boolean | null
          user_id?: string | null
        }
        Relationships: []
      }
      user_dashboard_prefs: {
        Row: {
          answers: Json
          created_at: string
          layout: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          answers?: Json
          created_at?: string
          layout?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          answers?: Json
          created_at?: string
          layout?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_notification_preferences: {
        Row: {
          created_at: string | null
          email_enabled: boolean
          id: string
          phone_number: string | null
          reminder_days: number[]
          reminder_time: string
          sms_enabled: boolean
          updated_at: string | null
          user_id: string
          whatsapp_enabled: boolean
        }
        Insert: {
          created_at?: string | null
          email_enabled?: boolean
          id?: string
          phone_number?: string | null
          reminder_days?: number[]
          reminder_time?: string
          sms_enabled?: boolean
          updated_at?: string | null
          user_id: string
          whatsapp_enabled?: boolean
        }
        Update: {
          created_at?: string | null
          email_enabled?: boolean
          id?: string
          phone_number?: string | null
          reminder_days?: number[]
          reminder_time?: string
          sms_enabled?: boolean
          updated_at?: string | null
          user_id?: string
          whatsapp_enabled?: boolean
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          created_by: string | null
          id: string
          role: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          role: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      user_subscriptions: {
        Row: {
          created_at: string | null
          current_period_end: string | null
          current_period_start: string | null
          id: string
          plan: Database["public"]["Enums"]["subscription_plan"]
          status: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          plan?: Database["public"]["Enums"]["subscription_plan"]
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          plan?: Database["public"]["Enums"]["subscription_plan"]
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      user_2fa_status: {
        Row: {
          created_at: string | null
          is_enabled: boolean | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          is_enabled?: boolean | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          is_enabled?: boolean | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      accept_couple_invite: { Args: { _token: string }; Returns: string }
      accept_share_invite: { Args: { p_token: string }; Returns: Json }
      get_share_invite: { Args: { p_token: string }; Returns: Json }
      get_share_partner_profiles: {
        Args: { p_sub_ids: string[] }
        Returns: { user_id: string; full_name: string | null; avatar_url: string | null }[]
      }
      cleanup_expired_reset_codes: { Args: never; Returns: undefined }
      generate_affiliate_code: { Args: never; Returns: string }
      get_affiliate_stats: {
        Args: { affiliate_user_id: string }
        Returns: Json
      }
      has_role: { Args: { _role: string; _user_id: string }; Returns: boolean }
      is_couple_member: {
        Args: { _couple_id: string; _user_id: string }
        Returns: boolean
      }
      is_subscription_partner: {
        Args: { _subscription_id: string; _user_id: string }
        Returns: boolean
      }
      release_pending_commissions: { Args: never; Returns: number }
    }
    Enums: {
      subscription_plan: "free" | "basic" | "premium" | "lifetime"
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
      subscription_plan: ["free", "basic", "premium", "lifetime"],
    },
  },
} as const
