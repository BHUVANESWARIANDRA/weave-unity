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
      finished_products: {
        Row: {
          created_at: string
          created_by: string | null
          dispatched_on: string | null
          dispatched_to: string | null
          finished_on: string
          id: string
          product: string
          product_type: string | null
          quality_grade: string | null
          quantity: number
          received_by: string | null
          remarks: string | null
          status: Database["public"]["Enums"]["dispatch_status"]
          updated_at: string
          weaver_id: string | null
          work_order_id: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          dispatched_on?: string | null
          dispatched_to?: string | null
          finished_on?: string
          id?: string
          product: string
          product_type?: string | null
          quality_grade?: string | null
          quantity?: number
          received_by?: string | null
          remarks?: string | null
          status?: Database["public"]["Enums"]["dispatch_status"]
          updated_at?: string
          weaver_id?: string | null
          work_order_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          dispatched_on?: string | null
          dispatched_to?: string | null
          finished_on?: string
          id?: string
          product?: string
          product_type?: string | null
          quality_grade?: string | null
          quantity?: number
          received_by?: string | null
          remarks?: string | null
          status?: Database["public"]["Enums"]["dispatch_status"]
          updated_at?: string
          weaver_id?: string | null
          work_order_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "finished_products_weaver_id_fkey"
            columns: ["weaver_id"]
            isOneToOne: false
            referencedRelation: "weavers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "finished_products_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      govt_schemes: {
        Row: {
          active: boolean
          benefit_amount: number | null
          category: string | null
          created_at: string
          description: string | null
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          benefit_amount?: number | null
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          benefit_amount?: number | null
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          category: string
          created_at: string
          id: string
          link: string | null
          read: boolean
          title: string
          user_id: string
        }
        Insert: {
          body?: string | null
          category?: string
          created_at?: string
          id?: string
          link?: string | null
          read?: boolean
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          category?: string
          created_at?: string
          id?: string
          link?: string | null
          read?: boolean
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          id: string
          notes: string | null
          paid_on: string
          payment_type: Database["public"]["Enums"]["payment_type"]
          updated_at: string
          weaver_id: string | null
        }
        Insert: {
          amount?: number
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          paid_on?: string
          payment_type?: Database["public"]["Enums"]["payment_type"]
          updated_at?: string
          weaver_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          paid_on?: string
          payment_type?: Database["public"]["Enums"]["payment_type"]
          updated_at?: string
          weaver_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_weaver_id_fkey"
            columns: ["weaver_id"]
            isOneToOne: false
            referencedRelation: "weavers"
            referencedColumns: ["id"]
          },
        ]
      }
      production_photos: {
        Row: {
          caption: string | null
          created_at: string
          id: string
          stage: string
          storage_path: string
          taken_on: string
          updated_at: string
          uploaded_by: string | null
          weaver_id: string | null
          work_order_id: string
        }
        Insert: {
          caption?: string | null
          created_at?: string
          id?: string
          stage: string
          storage_path: string
          taken_on?: string
          updated_at?: string
          uploaded_by?: string | null
          weaver_id?: string | null
          work_order_id: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          id?: string
          stage?: string
          storage_path?: string
          taken_on?: string
          updated_at?: string
          uploaded_by?: string | null
          weaver_id?: string | null
          work_order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "production_photos_weaver_id_fkey"
            columns: ["weaver_id"]
            isOneToOne: false
            referencedRelation: "weavers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "production_photos_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      production_stages: {
        Row: {
          completed_at: string | null
          created_at: string
          id: string
          remarks: string | null
          stage: string
          status: string
          updated_at: string
          updated_by: string | null
          work_order_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          id?: string
          remarks?: string | null
          stage: string
          status?: string
          updated_at?: string
          updated_by?: string | null
          work_order_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          id?: string
          remarks?: string | null
          stage?: string
          status?: string
          updated_at?: string
          updated_by?: string | null
          work_order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "production_stages_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          aadhaar: string | null
          address: string | null
          avatar_url: string | null
          bank_account: string | null
          created_at: string
          designation: string | null
          district: string | null
          dob: string | null
          employee_id: string | null
          full_name: string | null
          gender: string | null
          govt_department: string | null
          govt_office: string | null
          id: string
          ifsc_code: string | null
          joining_date: string | null
          phone: string | null
          society_name: string | null
          updated_at: string
          village: string | null
          weaver_code: string | null
        }
        Insert: {
          aadhaar?: string | null
          address?: string | null
          avatar_url?: string | null
          bank_account?: string | null
          created_at?: string
          designation?: string | null
          district?: string | null
          dob?: string | null
          employee_id?: string | null
          full_name?: string | null
          gender?: string | null
          govt_department?: string | null
          govt_office?: string | null
          id: string
          ifsc_code?: string | null
          joining_date?: string | null
          phone?: string | null
          society_name?: string | null
          updated_at?: string
          village?: string | null
          weaver_code?: string | null
        }
        Update: {
          aadhaar?: string | null
          address?: string | null
          avatar_url?: string | null
          bank_account?: string | null
          created_at?: string
          designation?: string | null
          district?: string | null
          dob?: string | null
          employee_id?: string | null
          full_name?: string | null
          gender?: string | null
          govt_department?: string | null
          govt_office?: string | null
          id?: string
          ifsc_code?: string | null
          joining_date?: string | null
          phone?: string | null
          society_name?: string | null
          updated_at?: string
          village?: string | null
          weaver_code?: string | null
        }
        Relationships: []
      }
      scheme_enrollments: {
        Row: {
          amount_received: number
          applied_date: string
          created_at: string
          eligible: boolean
          enrolled_on: string
          id: string
          next_renewal_date: string | null
          remarks: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          scheme_id: string
          status: Database["public"]["Enums"]["scheme_status"]
          updated_at: string
          weaver_id: string
        }
        Insert: {
          amount_received?: number
          applied_date?: string
          created_at?: string
          eligible?: boolean
          enrolled_on?: string
          id?: string
          next_renewal_date?: string | null
          remarks?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          scheme_id: string
          status?: Database["public"]["Enums"]["scheme_status"]
          updated_at?: string
          weaver_id: string
        }
        Update: {
          amount_received?: number
          applied_date?: string
          created_at?: string
          eligible?: boolean
          enrolled_on?: string
          id?: string
          next_renewal_date?: string | null
          remarks?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          scheme_id?: string
          status?: Database["public"]["Enums"]["scheme_status"]
          updated_at?: string
          weaver_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "scheme_enrollments_scheme_id_fkey"
            columns: ["scheme_id"]
            isOneToOne: false
            referencedRelation: "govt_schemes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scheme_enrollments_weaver_id_fkey"
            columns: ["weaver_id"]
            isOneToOne: false
            referencedRelation: "weavers"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      weavers: {
        Row: {
          active: boolean
          address: string | null
          avatar_url: string | null
          code: string
          created_at: string
          district: string | null
          full_name: string
          id: string
          phone: string | null
          updated_at: string
          user_id: string | null
          village: string | null
        }
        Insert: {
          active?: boolean
          address?: string | null
          avatar_url?: string | null
          code: string
          created_at?: string
          district?: string | null
          full_name: string
          id?: string
          phone?: string | null
          updated_at?: string
          user_id?: string | null
          village?: string | null
        }
        Update: {
          active?: boolean
          address?: string | null
          avatar_url?: string | null
          code?: string
          created_at?: string
          district?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          updated_at?: string
          user_id?: string | null
          village?: string | null
        }
        Relationships: []
      }
      work_order_events: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          note: string | null
          stage: Database["public"]["Enums"]["work_stage"]
          work_order_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          stage: Database["public"]["Enums"]["work_stage"]
          work_order_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          stage?: Database["public"]["Enums"]["work_stage"]
          work_order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_order_events_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "work_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      work_orders: {
        Row: {
          created_at: string
          created_by: string | null
          delivery_date: string | null
          id: string
          order_no: string
          product: string
          progress: number
          quantity: number
          stage: Database["public"]["Enums"]["work_stage"]
          status: Database["public"]["Enums"]["work_status"]
          updated_at: string
          weaver_id: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          delivery_date?: string | null
          id?: string
          order_no: string
          product: string
          progress?: number
          quantity?: number
          stage?: Database["public"]["Enums"]["work_stage"]
          status?: Database["public"]["Enums"]["work_status"]
          updated_at?: string
          weaver_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          delivery_date?: string | null
          id?: string
          order_no?: string
          product?: string
          progress?: number
          quantity?: number
          stage?: Database["public"]["Enums"]["work_stage"]
          status?: Database["public"]["Enums"]["work_status"]
          updated_at?: string
          weaver_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "work_orders_weaver_id_fkey"
            columns: ["weaver_id"]
            isOneToOne: false
            referencedRelation: "weavers"
            referencedColumns: ["id"]
          },
        ]
      }
      yarn_distributions: {
        Row: {
          created_at: string
          created_by: string | null
          distributed_on: string
          expected_completion_date: string | null
          expected_quantity: number | null
          id: string
          product_type: string | null
          purpose: string | null
          remarks: string | null
          status: string
          updated_at: string
          weaver_id: string
          weight_kg: number
          work_order_id: string | null
          yarn_receipt_id: string | null
          yarn_type: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          distributed_on?: string
          expected_completion_date?: string | null
          expected_quantity?: number | null
          id?: string
          product_type?: string | null
          purpose?: string | null
          remarks?: string | null
          status?: string
          updated_at?: string
          weaver_id: string
          weight_kg?: number
          work_order_id?: string | null
          yarn_receipt_id?: string | null
          yarn_type: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          distributed_on?: string
          expected_completion_date?: string | null
          expected_quantity?: number | null
          id?: string
          product_type?: string | null
          purpose?: string | null
          remarks?: string | null
          status?: string
          updated_at?: string
          weaver_id?: string
          weight_kg?: number
          work_order_id?: string | null
          yarn_receipt_id?: string | null
          yarn_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "yarn_distributions_weaver_id_fkey"
            columns: ["weaver_id"]
            isOneToOne: false
            referencedRelation: "weavers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "yarn_distributions_work_order_id_fkey"
            columns: ["work_order_id"]
            isOneToOne: false
            referencedRelation: "work_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "yarn_distributions_yarn_receipt_id_fkey"
            columns: ["yarn_receipt_id"]
            isOneToOne: false
            referencedRelation: "yarn_receipts"
            referencedColumns: ["id"]
          },
        ]
      }
      yarn_receipts: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          invoice_no: string | null
          lot_number: string | null
          notes: string | null
          received_on: string
          supplier: string
          updated_at: string
          weight_kg: number
          yarn_count: string | null
          yarn_type: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          invoice_no?: string | null
          lot_number?: string | null
          notes?: string | null
          received_on?: string
          supplier: string
          updated_at?: string
          weight_kg?: number
          yarn_count?: string | null
          yarn_type: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          invoice_no?: string | null
          lot_number?: string | null
          notes?: string | null
          received_on?: string
          supplier?: string
          updated_at?: string
          weight_kg?: number
          yarn_count?: string | null
          yarn_type?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      notify_due_tomorrow: { Args: never; Returns: number }
    }
    Enums: {
      app_role: "admin" | "officer" | "weaver" | "government"
      dispatch_status: "in_stock" | "dispatched" | "collected"
      payment_type: "weaver_payment" | "govt_incentive" | "advance"
      scheme_status: "pending" | "approved" | "rejected"
      work_stage:
        | "thread_winding"
        | "warp_preparation"
        | "beam_preparation"
        | "threading"
        | "weaving"
        | "quality_check"
        | "completed"
      work_status: "pending" | "in_progress" | "completed"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "officer", "weaver", "government"],
      dispatch_status: ["in_stock", "dispatched", "collected"],
      payment_type: ["weaver_payment", "govt_incentive", "advance"],
      scheme_status: ["pending", "approved", "rejected"],
      work_stage: [
        "thread_winding",
        "warp_preparation",
        "beam_preparation",
        "threading",
        "weaving",
        "quality_check",
        "completed",
      ],
      work_status: ["pending", "in_progress", "completed"],
    },
  },
} as const
