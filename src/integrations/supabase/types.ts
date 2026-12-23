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
      asaas_events: {
        Row: {
          event: string
          id: string
          payment_id: string | null
          received_at: string
        }
        ComputedFields: never
        Insert: {
          event: string
          id: string
          payment_id?: string | null
          received_at?: string
        }
        Update: {
          event?: string
          id?: string
          payment_id?: string | null
          received_at?: string
        }
        Relationships: []
      }
      pix_charges: {
        Row: {
          asaas_customer_id: string | null
          asaas_payment_id: string
          buyer_name: string | null
          created_at: string
          id: string
          pix_expires_at: string | null
          pix_image: string | null
          pix_payload: string | null
          product: string
          status: string
          user_id: string
          value: number
        }
        ComputedFields: never
        Insert: {
          asaas_customer_id?: string | null
          asaas_payment_id: string
          buyer_name?: string | null
          created_at?: string
          id?: string
          pix_expires_at?: string | null
          pix_image?: string | null
          pix_payload?: string | null
          product?: string
          status?: string
          user_id: string
          value: number
        }
        Update: {
          asaas_customer_id?: string | null
          asaas_payment_id?: string
          buyer_name?: string | null
          created_at?: string
          id?: string
          pix_expires_at?: string | null
          pix_image?: string | null
          pix_payload?: string | null
          product?: string
          status?: string
          user_id?: string
          value?: number
        }
        Relationships: []
      }
      supplier_notes: {
        Row: {
          contact_date: string | null
          contact_status: string | null
          notes: string | null
          pending: string[]
          supplier_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contact_date?: string | null
          contact_status?: string | null
          notes?: string | null
          pending?: string[]
          supplier_id: string
          updated_at?: string
        }
        Update: {
          contact_date?: string | null
          contact_status?: string | null
          notes?: string | null
          pending?: string[]
          supplier_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_notes_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: true
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_phones: {
        Row: {
          id: string
          is_whatsapp: boolean
          number: string
          position: number
          supplier_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          is_whatsapp?: boolean
          number: string
          position?: number
          supplier_id: string
        }
        Update: {
          id?: string
          is_whatsapp?: boolean
          number?: string
          position?: number
          supplier_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_phones_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_places: {
        Row: {
          address: string
          maps_url: string | null
          supplier_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          maps_url?: string | null
          supplier_id: string
        }
        Update: {
          address?: string
          maps_url?: string | null
          supplier_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_places_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: true
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          address: string
          category: string
          chart_text: string | null
          city: string
          cover_image_url: string | null
          created_at: string
          delivery_time: string | null
          description: string
          display_order: number
          featured: boolean
          gallery_urls: string[]
          id: string
          instagram_url: string | null
          maps_url: string | null
          minimum_order: string | null
          name: string
          payment_methods: NonNullable<Json>
          published: boolean
          ships_nationwide: boolean | null
          state: string
          subcategories: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          category: string
          chart_text?: string | null
          city?: string
          cover_image_url?: string | null
          created_at?: string
          delivery_time?: string | null
          description?: string
          display_order?: number
          featured?: boolean
          gallery_urls?: string[]
          id: string
          instagram_url?: string | null
          maps_url?: string | null
          minimum_order?: string | null
          name: string
          payment_methods?: NonNullable<Json>
          published?: boolean
          ships_nationwide?: boolean | null
          state?: string
          subcategories?: string[]
          updated_at?: string
        }
        Update: {
          address?: string
          category?: string
          chart_text?: string | null
          city?: string
          cover_image_url?: string | null
          created_at?: string
          delivery_time?: string | null
          description?: string
          display_order?: number
          featured?: boolean
          gallery_urls?: string[]
          id?: string
          instagram_url?: string | null
          maps_url?: string | null
          minimum_order?: string | null
          name?: string
          payment_methods?: NonNullable<Json>
          published?: boolean
          ships_nationwide?: boolean | null
          state?: string
          subcategories?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      user_access: {
        Row: {
          amount: number | null
          asaas_payment_id: string | null
          paid_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          asaas_payment_id?: string | null
          paid_at?: string
          user_id: string
        }
        Update: {
          amount?: number | null
          asaas_payment_id?: string | null
          paid_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      free_photo_paths: { Args: Record<PropertyKey, never>; Returns: string[] }
      has_access: { Args: { _uid: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      published_photo_paths: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
    }
    Enums: {
      app_role: "admin"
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
      app_role: ["admin"],
    },
  },
} as const
