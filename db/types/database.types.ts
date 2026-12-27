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
      admissions: {
        Row: {
          aiou_student_id: string | null
          campus_code: string | null
          cancel_note: string | null
          cancel_reason: Database["public"]["Enums"]["cancel_reason"] | null
          checked_at: string | null
          checked_by: string | null
          confirmed_on: string | null
          created_at: string
          created_by: string | null
          delivery_mode: Database["public"]["Enums"]["delivery_mode"]
          discount_type: string | null
          discount_value: number
          id: string
          needs_check: boolean
          notes: string | null
          programme_code: string
          programme_name: string
          semester_count: number
          terms_per_year: number
          start_session: string
          status: Database["public"]["Enums"]["admission_status"]
          student_id: string
          submitted_on: string | null
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          aiou_student_id?: string | null
          campus_code?: string | null
          cancel_note?: string | null
          cancel_reason?: Database["public"]["Enums"]["cancel_reason"] | null
          checked_at?: string | null
          checked_by?: string | null
          confirmed_on?: string | null
          created_at?: string
          created_by?: string | null
          delivery_mode?: Database["public"]["Enums"]["delivery_mode"]
          discount_type?: string | null
          discount_value?: number
          id?: string
          needs_check?: boolean
          notes?: string | null
          programme_code: string
          programme_name: string
          semester_count: number
          terms_per_year?: number
          start_session: string
          status?: Database["public"]["Enums"]["admission_status"]
          student_id: string
          submitted_on?: string | null
          updated_at?: string
          version?: number
        }
        Update: {
          aiou_student_id?: string | null
          campus_code?: string | null
          cancel_note?: string | null
          cancel_reason?: Database["public"]["Enums"]["cancel_reason"] | null
          checked_at?: string | null
          checked_by?: string | null
          confirmed_on?: string | null
          created_at?: string
          created_by?: string | null
          delivery_mode?: Database["public"]["Enums"]["delivery_mode"]
          discount_type?: string | null
          discount_value?: number
          id?: string
          needs_check?: boolean
          notes?: string | null
          programme_code?: string
          programme_name?: string
          semester_count?: number
          terms_per_year?: number
          start_session?: string
          status?: Database["public"]["Enums"]["admission_status"]
          student_id?: string
          submitted_on?: string | null
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "admissions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      app_errors: {
        Row: {
          digest: string | null
          id: number
          kind: string
          message: string
          occurred_at: string
          route: string
        }
        Insert: {
          digest?: string | null
          id?: never
          kind: string
          message: string
          occurred_at?: string
          route: string
        }
        Update: {
          digest?: string | null
          id?: never
          kind?: string
          message?: string
          occurred_at?: string
          route?: string
        }
        Relationships: []
      }
      app_migrations: {
        Row: {
          applied_at: string
          version: string
        }
        ComputedFields: never
        Insert: {
          applied_at?: string
          version: string
        }
        Update: {
          applied_at?: string
          version?: string
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          id: number
          new_row: Json | null
          occurred_at: string
          old_row: Json | null
          record_id: string
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          id?: never
          new_row?: Json | null
          occurred_at?: string
          old_row?: Json | null
          record_id: string
          table_name: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          id?: never
          new_row?: Json | null
          occurred_at?: string
          old_row?: Json | null
          record_id?: string
          table_name?: string
        }
        Relationships: []
      }
      credential_reveals: {
        Row: {
          id: number
          revealed_at: string
          revealed_by: string | null
          student_id: string
          system: string
        }
        ComputedFields: never
        Insert: {
          id?: never
          revealed_at?: string
          revealed_by?: string | null
          student_id: string
          system: string
        }
        Update: {
          id?: never
          revealed_at?: string
          revealed_by?: string | null
          student_id?: string
          system?: string
        }
        Relationships: []
      }
      documents: {
        Row: {
          category: Database["public"]["Enums"]["document_category"]
          created_at: string
          created_by: string | null
          id: string
          mime_type: string
          original_name: string | null
          other_name: string | null
          replaced_at: string | null
          size_bytes: number
          storage_path: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          category: Database["public"]["Enums"]["document_category"]
          created_at?: string
          created_by?: string | null
          id?: string
          mime_type: string
          original_name?: string | null
          other_name?: string | null
          replaced_at?: string | null
          size_bytes: number
          storage_path: string
          student_id: string
        }
        Update: {
          category?: Database["public"]["Enums"]["document_category"]
          created_at?: string
          created_by?: string | null
          id?: string
          mime_type?: string
          original_name?: string | null
          other_name?: string | null
          replaced_at?: string | null
          size_bytes?: number
          storage_path?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "documents_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      enrolment_drafts: {
        Row: {
          created_at: string
          data: Json
          expires_at: string
          id: string
          owner_id: string
          step: number
          student_id: string | null
          title: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: Json
          expires_at?: string
          id?: string
          owner_id?: string
          step?: number
          student_id?: string | null
          title?: string
          updated_at?: string
          version?: number
        }
        Update: {
          created_at?: string
          data?: Json
          expires_at?: string
          id?: string
          owner_id?: string
          step?: number
          student_id?: string | null
          title?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "enrolment_drafts_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      fee_items: {
        Row: {
          admission_id: string
          created_at: string
          created_by: string | null
          description: string
          due_date: string | null
          id: string
          kind: Database["public"]["Enums"]["fee_item_kind"]
          semester_number: number | null
          session_code: string | null
          student_fee: number
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          admission_id: string
          created_at?: string
          created_by?: string | null
          description: string
          due_date?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["fee_item_kind"]
          semester_number?: number | null
          session_code?: string | null
          student_fee: number
          updated_at?: string
          version?: number
        }
        Update: {
          admission_id?: string
          created_at?: string
          created_by?: string | null
          description?: string
          due_date?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["fee_item_kind"]
          semester_number?: number | null
          session_code?: string | null
          student_fee?: number
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admission_balances"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admission_list"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admission_money"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_advance"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_aiou_fees"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_balances"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_next_year"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_no_news"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_unchecked"
            referencedColumns: ["admission_id"]
          },
        ]
      }
      follow_ups: {
        Row: {
          admission_id: string
          created_at: string
          created_by: string | null
          done_at: string | null
          done_by: string | null
          due_on: string | null
          id: string
          note: string
        }
        Insert: {
          admission_id: string
          created_at?: string
          created_by?: string | null
          done_at?: string | null
          done_by?: string | null
          due_on?: string | null
          id?: string
          note: string
        }
        Update: {
          done_at?: string | null
          done_by?: string | null
        }
        Relationships: []
      }
      ledger_categories: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          kind: Database["public"]["Enums"]["ledger_kind"]
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          kind: Database["public"]["Enums"]["ledger_kind"]
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          kind?: Database["public"]["Enums"]["ledger_kind"]
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      ledger_entries: {
        Row: {
          amount: number
          category_id: string
          created_at: string
          created_by: string | null
          entry_date: string
          id: string
          kind: Database["public"]["Enums"]["ledger_kind"]
          note: string | null
          status: Database["public"]["Enums"]["payment_status"]
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          category_id: string
          created_at?: string
          created_by?: string | null
          entry_date: string
          id?: string
          kind: Database["public"]["Enums"]["ledger_kind"]
          note?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          amount?: number
          category_id?: string
          created_at?: string
          created_by?: string | null
          entry_date?: string
          id?: string
          kind?: Database["public"]["Enums"]["ledger_kind"]
          note?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ledger_entries_category_id_kind_fkey"
            columns: ["category_id", "kind"]
            isOneToOne: false
            referencedRelation: "ledger_categories"
            referencedColumns: ["id", "kind"]
          },
        ]
      }
      objections: {
        Row: {
          admission_id: string
          created_at: string
          created_by: string | null
          id: string
          note: string
          objected_on: string
          previous_status: Database["public"]["Enums"]["admission_status"]
          resolved_at: string | null
          resolution: string | null
          resolution_note: string | null
          resolved_by: string | null
        }
        ComputedFields: never
        Insert: {
          admission_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          note: string
          objected_on: string
          previous_status: Database["public"]["Enums"]["admission_status"]
          resolved_at?: string | null
          resolution?: string | null
          resolution_note?: string | null
          resolved_by?: string | null
        }
        Update: {
          admission_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string
          objected_on?: string
          previous_status?: Database["public"]["Enums"]["admission_status"]
          resolved_at?: string | null
          resolution?: string | null
          resolution_note?: string | null
          resolved_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "objections_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admission_balances"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "objections_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admission_list"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "objections_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admission_money"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "objections_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "objections_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_advance"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "objections_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_aiou_fees"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "objections_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_balances"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "objections_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_next_year"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "objections_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_no_news"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "objections_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_unchecked"
            referencedColumns: ["admission_id"]
          },
        ]
      }
      payment_allocations: {
        Row: {
          amount: number
          fee_item_id: string
          payment_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          fee_item_id: string
          payment_id: string
        }
        Update: {
          amount?: number
          fee_item_id?: string
          payment_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_allocations_fee_item_id_fkey"
            columns: ["fee_item_id"]
            isOneToOne: false
            referencedRelation: "fee_item_balances"
            referencedColumns: ["fee_item_id"]
          },
          {
            foreignKeyName: "payment_allocations_fee_item_id_fkey"
            columns: ["fee_item_id"]
            isOneToOne: false
            referencedRelation: "fee_item_status"
            referencedColumns: ["fee_item_id"]
          },
          {
            foreignKeyName: "payment_allocations_fee_item_id_fkey"
            columns: ["fee_item_id"]
            isOneToOne: false
            referencedRelation: "fee_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_allocations_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payment_ledger"
            referencedColumns: ["payment_id"]
          },
          {
            foreignKeyName: "payment_allocations_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          admission_id: string
          amount: number
          created_at: string
          created_by: string | null
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          note: string | null
          paid_direct_to_aiou: boolean
          paid_on: string
          proof_path: string | null
          receipt_no: string | null
          receipt_seq: number
          status: Database["public"]["Enums"]["payment_status"]
          updated_at: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          admission_id: string
          amount: number
          created_at?: string
          created_by?: string | null
          id?: string
          method: Database["public"]["Enums"]["payment_method"]
          note?: string | null
          paid_direct_to_aiou?: boolean
          paid_on: string
          proof_path?: string | null
          receipt_no?: never
          receipt_seq: number
          status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          admission_id?: string
          amount?: number
          created_at?: string
          created_by?: string | null
          id?: string
          method?: Database["public"]["Enums"]["payment_method"]
          note?: string | null
          paid_direct_to_aiou?: boolean
          paid_on?: string
          proof_path?: string | null
          receipt_no?: never
          receipt_seq?: number
          status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admission_balances"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "payments_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admission_list"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "payments_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admission_money"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "payments_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_advance"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "payments_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_aiou_fees"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "payments_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_balances"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "payments_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_next_year"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "payments_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_no_news"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "payments_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_unchecked"
            referencedColumns: ["admission_id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string
          id: string
          is_active: boolean
          must_change_password: boolean
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
          temp_password_expires_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string
          id: string
          is_active?: boolean
          must_change_password?: boolean
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          temp_password_expires_at?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          is_active?: boolean
          must_change_password?: boolean
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          temp_password_expires_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      rate_limits: {
        Row: {
          bucket: string
          hits: number
          window_start: string
        }
        ComputedFields: never
        Insert: {
          bucket: string
          hits?: number
          window_start: string
        }
        Update: {
          bucket?: string
          hits?: number
          window_start?: string
        }
        Relationships: []
      }
      receipt_counter: {
        Row: {
          id: boolean
          last_number: number
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          last_number?: number
        }
        Update: {
          id?: boolean
          last_number?: number
        }
        Relationships: []
      }
      refunds: {
        Row: {
          admission_id: string
          amount: number
          created_at: string
          created_by: string | null
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          note: string | null
          returned_on: string
          status: Database["public"]["Enums"]["payment_status"]
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          admission_id: string
          amount: number
          created_at?: string
          created_by?: string | null
          id?: string
          method: Database["public"]["Enums"]["payment_method"]
          note?: string | null
          returned_on: string
          status?: Database["public"]["Enums"]["payment_status"]
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          admission_id?: string
          amount?: number
          created_at?: string
          created_by?: string | null
          id?: string
          method?: Database["public"]["Enums"]["payment_method"]
          note?: string | null
          returned_on?: string
          status?: Database["public"]["Enums"]["payment_status"]
          void_reason?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "refunds_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admission_balances"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "refunds_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admission_list"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "refunds_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admission_money"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "refunds_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_advance"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "refunds_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_aiou_fees"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "refunds_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_balances"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "refunds_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_next_year"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "refunds_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_no_news"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "refunds_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_unchecked"
            referencedColumns: ["admission_id"]
          },
        ]
      }
      semester_costs: {
        Row: {
          aiou_challan_no: string | null
          aiou_fee: number | null
          aiou_fee_confirmed: boolean
          aiou_paid_on: string | null
          aiou_proof_path: string | null
          created_at: string
          fee_item_id: string
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          aiou_challan_no?: string | null
          aiou_fee?: number | null
          aiou_fee_confirmed?: boolean
          aiou_paid_on?: string | null
          aiou_proof_path?: string | null
          created_at?: string
          fee_item_id: string
          updated_at?: string
          version?: number
        }
        Update: {
          aiou_challan_no?: string | null
          aiou_fee?: number | null
          aiou_fee_confirmed?: boolean
          aiou_paid_on?: string | null
          aiou_proof_path?: string | null
          created_at?: string
          fee_item_id?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "semester_costs_fee_item_id_fkey"
            columns: ["fee_item_id"]
            isOneToOne: true
            referencedRelation: "fee_item_balances"
            referencedColumns: ["fee_item_id"]
          },
          {
            foreignKeyName: "semester_costs_fee_item_id_fkey"
            columns: ["fee_item_id"]
            isOneToOne: true
            referencedRelation: "fee_item_status"
            referencedColumns: ["fee_item_id"]
          },
          {
            foreignKeyName: "semester_costs_fee_item_id_fkey"
            columns: ["fee_item_id"]
            isOneToOne: true
            referencedRelation: "fee_items"
            referencedColumns: ["id"]
          },
        ]
      }
      session_deadlines: {
        Row: {
          admissions_close_on: string | null
          fees_close_on: string | null
          id: string
          session_code: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          admissions_close_on?: string | null
          fees_close_on?: string | null
          id?: string
          session_code: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          admissions_close_on?: string | null
          fees_close_on?: string | null
          id?: string
          session_code?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      settings: {
        Row: {
          assistant_can_see_commission: boolean
          backup_frequency: string
          backup_last_ok: boolean | null
          backup_last_status: string | null
          backup_last_synced_at: string | null
          backup_sheet_id: string | null
          business_name: string
          created_at: string
          id: boolean
          no_news_days: number
          storage_limit_mb: number
          teacher_name: string
          teacher_phone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assistant_can_see_commission?: boolean
          backup_frequency?: string
          backup_last_ok?: boolean | null
          backup_last_status?: string | null
          backup_last_synced_at?: string | null
          backup_sheet_id?: string | null
          business_name?: string
          created_at?: string
          id?: boolean
          no_news_days?: number
          storage_limit_mb?: number
          teacher_name?: string
          teacher_phone?: string
          updated_at?: string
        }
        Update: {
          assistant_can_see_commission?: boolean
          backup_frequency?: string
          backup_last_ok?: boolean | null
          backup_last_status?: string | null
          backup_last_synced_at?: string | null
          backup_sheet_id?: string | null
          business_name?: string
          created_at?: string
          id?: boolean
          no_news_days?: number
          storage_limit_mb?: number
          teacher_name?: string
          teacher_phone?: string
          updated_at?: string
        }
        Relationships: []
      }
      student_credentials: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          student_id: string
          system: string
          updated_at: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          student_id: string
          system: string
          updated_at?: string
          username?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          student_id?: string
          system?: string
          updated_at?: string
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_credentials_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_education: {
        Row: {
          created_at: string
          created_by: string | null
          degree_name: string | null
          document_id: string | null
          grade: string | null
          id: string
          institute: string
          level: string
          obtained_marks: number | null
          passing_year: number
          roll_no: string | null
          student_id: string
          total_marks: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          degree_name?: string | null
          document_id?: string | null
          grade?: string | null
          id?: string
          institute: string
          level: string
          obtained_marks?: number | null
          passing_year: number
          roll_no?: string | null
          student_id: string
          total_marks?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          degree_name?: string | null
          document_id?: string | null
          grade?: string | null
          id?: string
          institute?: string
          level?: string
          obtained_marks?: number | null
          passing_year?: number
          roll_no?: string | null
          student_id?: string
          total_marks?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_education_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_education_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          address: string | null
          cnic: string
          created_at: string
          created_by: string | null
          district_code: string | null
          email: string | null
          father_name: string
          full_name: string
          id: string
          notes: string | null
          phone: string
          referral_name: string | null
          referral_phone: string | null
          tehsil: string | null
          updated_at: string
          version: number
          whatsapp_mode: Database["public"]["Enums"]["whatsapp_mode"]
          whatsapp_number: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          cnic: string
          created_at?: string
          created_by?: string | null
          district_code?: string | null
          email?: string | null
          father_name: string
          full_name: string
          id?: string
          notes?: string | null
          phone: string
          referral_name?: string | null
          referral_phone?: string | null
          tehsil?: string | null
          updated_at?: string
          version?: number
          whatsapp_mode?: Database["public"]["Enums"]["whatsapp_mode"]
          whatsapp_number?: string | null
        }
        Update: {
          address?: string | null
          cnic?: string
          created_at?: string
          created_by?: string | null
          district_code?: string | null
          email?: string | null
          father_name?: string
          full_name?: string
          id?: string
          notes?: string | null
          phone?: string
          referral_name?: string | null
          referral_phone?: string | null
          tehsil?: string | null
          updated_at?: string
          version?: number
          whatsapp_mode?: Database["public"]["Enums"]["whatsapp_mode"]
          whatsapp_number?: string | null
        }
        Relationships: []
      }
      voucher_snapshots: {
        Row: {
          admission_id: string
          copy: Database["public"]["Enums"]["voucher_copy"]
          created_at: string
          created_by: string | null
          id: string
          kind: Database["public"]["Enums"]["voucher_kind"]
          payload: NonNullable<Json>
          payment_id: string | null
          print_count: number
        }
        ComputedFields: never
        Insert: {
          admission_id: string
          copy: Database["public"]["Enums"]["voucher_copy"]
          created_at?: string
          created_by?: string | null
          id?: string
          kind: Database["public"]["Enums"]["voucher_kind"]
          payload: NonNullable<Json>
          payment_id?: string | null
          print_count?: number
        }
        Update: {
          admission_id?: string
          copy?: Database["public"]["Enums"]["voucher_copy"]
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["voucher_kind"]
          payload?: NonNullable<Json>
          payment_id?: string | null
          print_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "voucher_snapshots_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admission_balances"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "voucher_snapshots_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admission_list"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "voucher_snapshots_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admission_money"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "voucher_snapshots_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voucher_snapshots_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_advance"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "voucher_snapshots_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_aiou_fees"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "voucher_snapshots_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_balances"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "voucher_snapshots_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_next_year"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "voucher_snapshots_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_no_news"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "voucher_snapshots_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_unchecked"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "voucher_snapshots_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payment_ledger"
            referencedColumns: ["payment_id"]
          },
          {
            foreignKeyName: "voucher_snapshots_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      admission_balances: {
        Row: {
          admission_id: string | null
          balance_due: number | null
          credit: number | null
          paid_direct_to_aiou: number | null
          paid_to_office: number | null
          paid_total: number | null
          total_discount: number | null
          total_due: number | null
          total_fees: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      admission_list: {
        Row: {
          admission_id: string | null
          aiou_unconfirmed: boolean | null
          balance_due: number | null
          campus_code: string | null
          checked_at: string | null
          cnic: string | null
          created_at: string | null
          credit: number | null
          delivery_mode: Database["public"]["Enums"]["delivery_mode"] | null
          father_name: string | null
          needs_check: boolean | null
          next_year_due: boolean | null
          no_news: boolean | null
          paid_total: number | null
          phone: string | null
          programme_code: string | null
          programme_name: string | null
          semester_count: number | null
          start_session: string | null
          status: Database["public"]["Enums"]["admission_status"] | null
          student_id: string | null
          student_name: string | null
          total_due: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "admissions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      admission_commission_by_month: {
        Row: {
          admission_id: string | null
          aiou_total: number | null
          commission: number | null
          counted_on: string | null
          fees_missing: number | null
          month: string | null
          student_total: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "admissions_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
        ]
      }
      admission_money: {
        Row: {
          admission_id: string | null
          aiou_fee_missing: number | null
          aiou_fee_unconfirmed: number | null
          aiou_total: number | null
          commission: number | null
          total_discount: number | null
          total_due: number | null
          total_fees: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      attention_advance: {
        Row: {
          admission_id: string | null
          programme_name: string | null
          start_session: string | null
          student_id: string | null
          student_name: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "admissions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      attention_aiou_fees: {
        Row: {
          admission_id: string | null
          aiou_fee_missing: number | null
          aiou_fee_unconfirmed: number | null
          programme_name: string | null
          student_id: string | null
          student_name: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "admissions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      attention_balances: {
        Row: {
          admission_id: string | null
          balance_due: number | null
          due_now: number | null
          items_due: number | null
          overdue_amount: number | null
          overdue_since: string | null
          phone: string | null
          programme_name: string | null
          student_id: string | null
          student_name: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "admissions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      attention_followups: {
        Row: {
          admission_id: string | null
          days_late: number | null
          due_on: string | null
          follow_up_id: string | null
          note: string | null
          phone: string | null
          programme_name: string | null
          student_id: string | null
          student_name: string | null
        }
        Relationships: []
      }
      attention_next_year: {
        Row: {
          admission_id: string | null
          billed_semesters: number | null
          next_session: string | null
          phone: string | null
          programme_name: string | null
          semester_count: number | null
          sessions_away: number | null
          student_id: string | null
          student_name: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "admissions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      attention_no_news: {
        Row: {
          admission_id: string | null
          days_waiting: number | null
          programme_name: string | null
          student_id: string | null
          student_name: string | null
          waiting_since: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "admissions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      attention_objections: {
        Row: {
          admission_id: string | null
          days_open: number | null
          note: string | null
          objected_on: string | null
          objection_id: string | null
          programme_name: string | null
          student_id: string | null
          student_name: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "admissions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "objections_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admission_balances"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "objections_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admission_list"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "objections_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admission_money"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "objections_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "objections_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_advance"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "objections_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_aiou_fees"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "objections_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_balances"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "objections_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_next_year"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "objections_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_no_news"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "objections_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_unchecked"
            referencedColumns: ["admission_id"]
          },
        ]
      }
      attention_unchecked: {
        Row: {
          admission_id: string | null
          confirmed_on: string | null
          programme_name: string | null
          student_id: string | null
          student_name: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "admissions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      fee_item_balances: {
        Row: {
          admission_id: string | null
          amount_due: number | null
          created_at: string | null
          description: string | null
          discount_applied: number | null
          fee_item_id: string | null
          kind: Database["public"]["Enums"]["fee_item_kind"] | null
          paid: number | null
          remaining: number | null
          semester_number: number | null
          session_code: string | null
          student_fee: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admission_balances"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admission_list"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admission_money"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_advance"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_aiou_fees"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_balances"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_next_year"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_no_news"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_unchecked"
            referencedColumns: ["admission_id"]
          },
        ]
      }
      fee_item_status: {
        Row: {
          admission_id: string | null
          amount_due: number | null
          created_at: string | null
          description: string | null
          discount_applied: number | null
          due_date: string | null
          fee_item_id: string | null
          is_due: boolean | null
          kind: Database["public"]["Enums"]["fee_item_kind"] | null
          paid: number | null
          remaining: number | null
          semester_number: number | null
          session_code: string | null
          student_fee: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admission_balances"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admission_list"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admission_money"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_advance"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_aiou_fees"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_balances"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_next_year"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_no_news"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "fee_items_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_unchecked"
            referencedColumns: ["admission_id"]
          },
        ]
      }
      payment_ledger: {
        Row: {
          admission_id: string | null
          amount: number | null
          balance_after: number | null
          created_at: string | null
          created_by: string | null
          has_proof: boolean | null
          method: Database["public"]["Enums"]["payment_method"] | null
          note: string | null
          paid_direct_to_aiou: boolean | null
          paid_on: string | null
          paid_running: number | null
          payment_id: string | null
          proof_path: string | null
          receipt_no: string | null
          status: Database["public"]["Enums"]["payment_status"] | null
          void_reason: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "payments_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admission_balances"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "payments_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admission_list"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "payments_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admission_money"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "payments_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "admissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_advance"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "payments_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_aiou_fees"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "payments_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_balances"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "payments_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_next_year"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "payments_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_no_news"
            referencedColumns: ["admission_id"]
          },
          {
            foreignKeyName: "payments_admission_id_fkey"
            columns: ["admission_id"]
            isOneToOne: false
            referencedRelation: "attention_unchecked"
            referencedColumns: ["admission_id"]
          },
        ]
      }
    }
    Functions: {
      add_document: {
        Args: {
          p_category: Database["public"]["Enums"]["document_category"]
          p_mime_type: string
          p_original_name?: string
          p_other_name?: string
          p_size_bytes: number
          p_storage_path: string
          p_student_id: string
        }
        Returns: {
          category: Database["public"]["Enums"]["document_category"]
          created_at: string
          created_by: string | null
          id: string
          mime_type: string
          original_name: string | null
          other_name: string | null
          replaced_at: string | null
          size_bytes: number
          storage_path: string
          student_id: string
        }
        SetofOptions: {
          from: "*"
          to: "documents"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      add_extra_fee: {
        Args: {
          p_admission_id: string
          p_aiou_fee?: number
          p_description: string
          p_due_date?: string
          p_student_fee: number
        }
        Returns: {
          admission_id: string
          created_at: string
          created_by: string | null
          description: string
          due_date: string | null
          id: string
          kind: Database["public"]["Enums"]["fee_item_kind"]
          semester_number: number | null
          session_code: string | null
          student_fee: number
          updated_at: string
          version: number
        }
        SetofOptions: {
          from: "*"
          to: "fee_items"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      add_ledger_entry: {
        Args: {
          p_amount: number
          p_category_id: string
          p_entry_date?: string
          p_kind: Database["public"]["Enums"]["ledger_kind"]
          p_note?: string
        }
        Returns: {
          amount: number
          category_id: string
          created_at: string
          created_by: string | null
          entry_date: string
          id: string
          kind: Database["public"]["Enums"]["ledger_kind"]
          note: string | null
          status: Database["public"]["Enums"]["payment_status"]
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "ledger_entries"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      add_objection: {
        Args: { p_admission_id: string; p_note: string; p_objected_on?: string }
        Returns: {
          admission_id: string
          created_at: string
          created_by: string | null
          id: string
          note: string
          objected_on: string
          previous_status: Database["public"]["Enums"]["admission_status"]
          resolved_at: string | null
          resolved_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "objections"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      clear_must_change_password: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      start_password_reset: {
        Args: { p_hours?: number; p_user: string }
        Returns: string
      }
      my_recovery_codes_left: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      replace_recovery_codes: {
        Args: { p_codes: string[]; p_user: string }
        Returns: number
      }
      consume_recovery_code: {
        Args: { p_code: string; p_email: string }
        Returns: { status: string; user_id: string }[]
      }
      revoke_user_sessions: {
        Args: { p_user: string }
        Returns: undefined
      }
      add_year_fees: {
        Args: {
          p_admission_id: string
          p_aiou_fees?: number[]
          p_student_fees: number[]
        }
        Returns: number
      }
      hit_rate_limit: {
        Args: { p_bucket: string; p_limit: number; p_window_seconds: number }
        Returns: {
          allowed: boolean
          remaining: number
          retry_after: number
        }[]
      }
      ledger_totals: {
        Args: { p_from?: string; p_to?: string }
        Returns: { income: number; expense: number }[]
      }
      dashboard_by_month: {
        Args: Record<PropertyKey, never>
        Returns: {
          collected: number
          commission_earned: number
          commission_unknown: number
          expenses: number
          month_start: string
          net: number
          other_income: number
          still_to_collect: number
        }[]
      }
      enrol_student: {
        Args: {
          p_address?: string
          p_admission_notes?: string
          p_aiou_fees?: number[]
          p_aiou_student_id?: string
          p_campus_code?: string
          p_cnic?: string
          p_delivery_mode?: Database["public"]["Enums"]["delivery_mode"]
          p_discount_type?: string
          p_discount_value?: number
          p_district_code?: string
          p_email?: string
          p_father_name?: string
          p_full_name?: string
          p_phone?: string
          p_programme_code: string
          p_programme_name: string
          p_referral_name?: string
          p_referral_phone?: string
          p_semester_count: number
          p_start_session: unknown
          p_status?: Database["public"]["Enums"]["admission_status"]
          p_student_fees: number[]
          p_student_id?: string
          p_student_notes?: string
          p_tehsil?: string
          p_terms_per_year?: number
          p_whatsapp_mode?: Database["public"]["Enums"]["whatsapp_mode"]
          p_whatsapp_number?: string
        }
        Returns: {
          aiou_student_id: string | null
          campus_code: string | null
          cancel_note: string | null
          cancel_reason: Database["public"]["Enums"]["cancel_reason"] | null
          checked_at: string | null
          checked_by: string | null
          confirmed_on: string | null
          created_at: string
          created_by: string | null
          delivery_mode: Database["public"]["Enums"]["delivery_mode"]
          discount_type: string | null
          discount_value: number
          id: string
          needs_check: boolean
          notes: string | null
          programme_code: string
          programme_name: string
          semester_count: number
          start_session: string
          status: Database["public"]["Enums"]["admission_status"]
          student_id: string
          submitted_on: string | null
          updated_at: string
          version: number
        }
        SetofOptions: {
          from: "*"
          to: "admissions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      storage_status: {
        Args: never
        Returns: Json
      }
      mark_checked: {
        Args: { p_admission_id: string }
        Returns: {
          aiou_student_id: string | null
          campus_code: string | null
          cancel_note: string | null
          cancel_reason: Database["public"]["Enums"]["cancel_reason"] | null
          checked_at: string | null
          checked_by: string | null
          confirmed_on: string | null
          created_at: string
          created_by: string | null
          delivery_mode: Database["public"]["Enums"]["delivery_mode"]
          discount_type: string | null
          discount_value: number
          id: string
          needs_check: boolean
          notes: string | null
          programme_code: string
          programme_name: string
          semester_count: number
          start_session: string
          status: Database["public"]["Enums"]["admission_status"]
          student_id: string
          submitted_on: string | null
          updated_at: string
          version: number
        }
        SetofOptions: {
          from: "*"
          to: "admissions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      move_payment: {
        Args: { p_payment_id: string; p_to_admission_id: string }
        Returns: {
          admission_id: string
          amount: number
          created_at: string
          created_by: string | null
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          note: string | null
          paid_direct_to_aiou: boolean
          paid_on: string
          proof_path: string | null
          receipt_no: string | null
          receipt_seq: number
          status: Database["public"]["Enums"]["payment_status"]
          updated_at: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "payments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      record_payment: {
        Args: {
          p_admission_id: string
          p_amount: number
          p_method: Database["public"]["Enums"]["payment_method"]
          p_note?: string
          p_paid_direct_to_aiou?: boolean
          p_paid_on?: string
          p_proof_path?: string
        }
        Returns: {
          admission_id: string
          amount: number
          created_at: string
          created_by: string | null
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          note: string | null
          paid_direct_to_aiou: boolean
          paid_on: string
          proof_path: string | null
          receipt_no: string | null
          receipt_seq: number
          status: Database["public"]["Enums"]["payment_status"]
          updated_at: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "payments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      record_refund: {
        Args: {
          p_admission_id: string
          p_amount: number
          p_method: Database["public"]["Enums"]["payment_method"]
          p_note?: string
          p_returned_on?: string
        }
        Returns: {
          admission_id: string
          amount: number
          created_at: string
          created_by: string | null
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          note: string | null
          returned_on: string
          status: Database["public"]["Enums"]["payment_status"]
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "refunds"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      remove_credential: {
        Args: { p_student_id: string; p_system: string }
        Returns: undefined
      }
      resolve_objection: {
        Args: { p_note: string; p_objection_id: string; p_resolution: string }
        Returns: {
          admission_id: string
          created_at: string
          created_by: string | null
          id: string
          note: string
          objected_on: string
          previous_status: Database["public"]["Enums"]["admission_status"]
          resolved_at: string | null
          resolution: string | null
          resolution_note: string | null
          resolved_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "objections"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      reveal_credential: {
        Args: { p_student_id: string; p_system: string }
        Returns: {
          password: string
          username: string
        }[]
      }
      save_voucher_snapshot: {
        Args: {
          p_admission_id: string
          p_copy: Database["public"]["Enums"]["voucher_copy"]
          p_kind: Database["public"]["Enums"]["voucher_kind"]
          p_payload: Json
          p_payment_id?: string
        }
        Returns: {
          admission_id: string
          copy: Database["public"]["Enums"]["voucher_copy"]
          created_at: string
          created_by: string | null
          id: string
          kind: Database["public"]["Enums"]["voucher_kind"]
          payload: NonNullable<Json>
          payment_id: string | null
          print_count: number
        }
        SetofOptions: {
          from: "*"
          to: "voucher_snapshots"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_session_deadlines: {
        Args: { p_admissions_close_on: string; p_fees_close_on: string; p_session: string }
        Returns: {
          admissions_close_on: string | null
          fees_close_on: string | null
          id: string
          session_code: string
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: { from: "*"; to: "session_deadlines"; isOneToOne: true; isSetofReturn: false }
      }
      report_collections: {
        Args: { p_year: number }
        Returns: { collected: number; kind: string; label: string; payments: number }[]
      }
      log_app_error: {
        Args: { p_digest?: string; p_kind: string; p_message: string; p_route: string }
        Returns: undefined
      }
      add_follow_up: {
        Args: { p_admission_id: string; p_due_on?: string; p_note: string }
        Returns: {
          admission_id: string
          created_at: string
          created_by: string | null
          done_at: string | null
          done_by: string | null
          due_on: string | null
          id: string
          note: string
        }
        SetofOptions: { from: "*"; to: "follow_ups"; isOneToOne: true; isSetofReturn: false }
      }
      complete_follow_up: {
        Args: { p_follow_up_id: string }
        Returns: {
          admission_id: string
          created_at: string
          created_by: string | null
          done_at: string | null
          done_by: string | null
          due_on: string | null
          id: string
          note: string
        }
        SetofOptions: { from: "*"; to: "follow_ups"; isOneToOne: true; isSetofReturn: false }
      }
      remove_document: {
        Args: { p_document_id: string }
        Returns: {
          category: Database["public"]["Enums"]["document_category"]
          created_at: string
          created_by: string | null
          id: string
          mime_type: string
          original_name: string | null
          other_name: string | null
          replaced_at: string | null
          size_bytes: number
          storage_path: string
          student_id: string
        }
        SetofOptions: { from: "*"; to: "documents"; isOneToOne: true; isSetofReturn: false }
      }
      correct_admission_programme: {
        Args: {
          p_admission_id: string
          p_campus_code: string
          p_delivery_mode: Database["public"]["Enums"]["delivery_mode"]
          p_programme_code: string
          p_programme_name: string
          p_start_session: string
        }
        Returns: {
          aiou_student_id: string | null
          campus_code: string | null
          cancel_note: string | null
          cancel_reason: Database["public"]["Enums"]["cancel_reason"] | null
          checked_at: string | null
          checked_by: string | null
          confirmed_on: string | null
          created_at: string
          created_by: string | null
          delivery_mode: Database["public"]["Enums"]["delivery_mode"]
          discount_type: string | null
          discount_value: number
          id: string
          needs_check: boolean
          notes: string | null
          programme_code: string
          programme_name: string
          semester_count: number
          start_session: string
          status: Database["public"]["Enums"]["admission_status"]
          student_id: string
          submitted_on: string | null
          updated_at: string
          version: number
        }
        SetofOptions: {
          from: "*"
          to: "admissions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      update_admission_details: {
        Args: {
          p_admission_id: string
          p_aiou_student_id: string
          p_submitted_on: string
        }
        Returns: {
          aiou_student_id: string | null
          campus_code: string | null
          cancel_note: string | null
          cancel_reason: Database["public"]["Enums"]["cancel_reason"] | null
          checked_at: string | null
          checked_by: string | null
          confirmed_on: string | null
          created_at: string
          created_by: string | null
          delivery_mode: Database["public"]["Enums"]["delivery_mode"]
          discount_type: string | null
          discount_value: number
          id: string
          needs_check: boolean
          notes: string | null
          programme_code: string
          programme_name: string
          semester_count: number
          start_session: string
          status: Database["public"]["Enums"]["admission_status"]
          student_id: string
          submitted_on: string | null
          updated_at: string
          version: number
        }
        SetofOptions: {
          from: "*"
          to: "admissions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_admission_status: {
        Args: {
          p_admission_id: string
          p_cancel_note?: string
          p_cancel_reason?: Database["public"]["Enums"]["cancel_reason"]
          p_status: Database["public"]["Enums"]["admission_status"]
        }
        Returns: {
          aiou_student_id: string | null
          campus_code: string | null
          cancel_note: string | null
          cancel_reason: Database["public"]["Enums"]["cancel_reason"] | null
          checked_at: string | null
          checked_by: string | null
          confirmed_on: string | null
          created_at: string
          created_by: string | null
          delivery_mode: Database["public"]["Enums"]["delivery_mode"]
          discount_type: string | null
          discount_value: number
          id: string
          needs_check: boolean
          notes: string | null
          programme_code: string
          programme_name: string
          semester_count: number
          start_session: string
          status: Database["public"]["Enums"]["admission_status"]
          student_id: string
          submitted_on: string | null
          updated_at: string
          version: number
        }
        SetofOptions: {
          from: "*"
          to: "admissions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_credential: {
        Args: {
          p_password: string
          p_student_id: string
          p_system: string
          p_username: string
        }
        Returns: {
          created_at: string
          created_by: string | null
          id: string
          student_id: string
          system: string
          updated_at: string
          username: string | null
        }
        SetofOptions: {
          from: "*"
          to: "student_credentials"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_discount: {
        Args: { p_admission_id: string; p_type: string; p_value: number }
        Returns: undefined
      }
      set_needs_check: {
        Args: { p_admission_id: string; p_needs_check: boolean }
        Returns: {
          aiou_student_id: string | null
          campus_code: string | null
          cancel_note: string | null
          cancel_reason: Database["public"]["Enums"]["cancel_reason"] | null
          checked_at: string | null
          checked_by: string | null
          confirmed_on: string | null
          created_at: string
          created_by: string | null
          delivery_mode: Database["public"]["Enums"]["delivery_mode"]
          discount_type: string | null
          discount_value: number
          id: string
          needs_check: boolean
          notes: string | null
          programme_code: string
          programme_name: string
          semester_count: number
          start_session: string
          status: Database["public"]["Enums"]["admission_status"]
          student_id: string
          submitted_on: string | null
          updated_at: string
          version: number
        }
        SetofOptions: {
          from: "*"
          to: "admissions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      suggest_fees: {
        Args: {
          p_delivery_mode?: Database["public"]["Enums"]["delivery_mode"]
          p_programme_code: string
        }
        Returns: {
          aiou_fee: number
          from_session: string
          semester_number: number
          student_fee: number
        }[]
      }
      set_fee_due_date: {
        Args: { p_fee_item_id: string; p_due_date: string }
        Returns: undefined
      }
      update_fee_item: {
        Args: { p_fee_item_id: string; p_student_fee: number }
        Returns: undefined
      }
      void_ledger_entry: {
        Args: { p_entry_id: string; p_reason: string }
        Returns: {
          amount: number
          category_id: string
          created_at: string
          created_by: string | null
          entry_date: string
          id: string
          kind: Database["public"]["Enums"]["ledger_kind"]
          note: string | null
          status: Database["public"]["Enums"]["payment_status"]
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "ledger_entries"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      void_payment: {
        Args: { p_payment_id: string; p_reason: string }
        Returns: {
          admission_id: string
          amount: number
          created_at: string
          created_by: string | null
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          note: string | null
          paid_direct_to_aiou: boolean
          paid_on: string
          proof_path: string | null
          receipt_no: string | null
          receipt_seq: number
          status: Database["public"]["Enums"]["payment_status"]
          updated_at: string
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "payments"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      void_refund: {
        Args: { p_reason: string; p_refund_id: string }
        Returns: {
          admission_id: string
          amount: number
          created_at: string
          created_by: string | null
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          note: string | null
          returned_on: string
          status: Database["public"]["Enums"]["payment_status"]
          void_reason: string | null
          voided_at: string | null
          voided_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "refunds"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      admission_status:
        | "advance"
        | "in_process"
        | "objection"
        | "confirmed"
        | "cancelled"
      cancel_reason:
        | "rejected_by_aiou"
        | "student_left"
        | "changed_programme"
        | "entered_by_mistake"
        | "other"
      delivery_mode: "odl" | "face_to_face"
      document_category:
        | "photo"
        | "student_cnic"
        | "father_cnic"
        | "certificate"
        | "other"
      fee_item_kind: "semester" | "extra"
      ledger_kind: "income" | "expense"
      payment_method:
        | "cash"
        | "abl"
        | "mcb"
        | "fwbl"
        | "nbp"
        | "upaisa"
        | "easypaisa"
        | "jazzcash"
        | "one_link"
        | "other"
      payment_status: "posted" | "voided"
      user_role: "owner" | "assistant"
      voucher_copy: "student" | "office"
      voucher_kind: "receipt" | "statement" | "fee_voucher"
      whatsapp_mode: "same_as_phone" | "different" | "none"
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
      admission_status: [
        "advance",
        "in_process",
        "objection",
        "confirmed",
        "cancelled",
      ],
      cancel_reason: [
        "rejected_by_aiou",
        "student_left",
        "changed_programme",
        "entered_by_mistake",
        "other",
      ],
      delivery_mode: ["odl", "face_to_face"],
      document_category: [
        "photo",
        "student_cnic",
        "father_cnic",
        "certificate",
        "other",
      ],
      fee_item_kind: ["semester", "extra"],
      ledger_kind: ["income", "expense"],
      payment_method: [
        "cash",
        "abl",
        "mcb",
        "fwbl",
        "nbp",
        "upaisa",
        "easypaisa",
        "jazzcash",
        "one_link",
        "other",
      ],
      payment_status: ["posted", "voided"],
      user_role: ["owner", "assistant"],
      voucher_copy: ["student", "office"],
      voucher_kind: ["receipt", "statement", "fee_voucher"],
      whatsapp_mode: ["same_as_phone", "different", "none"],
    },
  },
} as const
