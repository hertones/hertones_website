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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      newsletter_subscribers: {
        Row: {
          created_at: string
          email: string
          id: string
          preference: string | null
          source: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          preference?: string | null
          source?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          preference?: string | null
          source?: string
        }
        Relationships: []
      }
      security_counters: {
        Row: {
          count: number
          day: string
          environment: string
          kind: string
          last_seen_at: string
        }
        ComputedFields: never
        Insert: {
          count?: number
          day: string
          environment: string
          kind: string
          last_seen_at?: string
        }
        Update: {
          count?: number
          day?: string
          environment?: string
          kind?: string
          last_seen_at?: string
        }
        Relationships: []
      }
      security_reviews: {
        Row: {
          ai_state: string
          ai_text: string | null
          counts: NonNullable<Json>
          created_at: string
          day: string
          environment: string
        }
        ComputedFields: never
        Insert: {
          ai_state?: string
          ai_text?: string | null
          counts?: NonNullable<Json>
          created_at?: string
          day: string
          environment: string
        }
        Update: {
          ai_state?: string
          ai_text?: string | null
          counts?: NonNullable<Json>
          created_at?: string
          day?: string
          environment?: string
        }
        Relationships: []
      }
      security_site_keys: {
        Row: {
          created_at: string
          label: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          label: string
          token_hash: string
        }
        Update: {
          created_at?: string
          label?: string
          token_hash?: string
        }
        Relationships: []
      }
      sign_in_attempts: {
        Row: {
          attempts: number
          email_hash: string
          locked_until: string | null
          window_started_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          email_hash: string
          locked_until?: string | null
          window_started_at?: string
        }
        Update: {
          attempts?: number
          email_hash?: string
          locked_until?: string | null
          window_started_at?: string
        }
        Relationships: []
      }
      sms_subscribers: {
        Row: {
          created_at: string
          email: string
          id: string
          phone: string
          source: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          phone: string
          source?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          phone?: string
          source?: string
        }
        Relationships: []
      }
      team_access: {
        Row: {
          created_at: string
          email: string
          role: Database["public"]["Enums"]["app_role"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          role: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          created_at?: string
          email?: string
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      authorize_security_site: {
        Args: { site_token: string }
        Returns: boolean
      }
      claim_team_access: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["app_role"][]
      }
      clear_sign_in_attempts: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_team_email_approved: { Args: { _email: string }; Returns: boolean }
      prepare_security_review: {
        Args: { review_environment: string }
        Returns: undefined
      }
      record_security_signal: {
        Args: { signal_environment: string; signal_kind: string }
        Returns: undefined
      }
      record_site_security_signal: {
        Args: {
          signal_environment: string
          signal_kind: string
          site_token: string
        }
        Returns: undefined
      }
      register_sign_in_attempt: { Args: { _email: string }; Returns: number }
      snapshot_security_day: {
        Args: { review_day: string; review_environment: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "employee" | "manufacturer"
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
      app_role: ["admin", "employee", "manufacturer"],
    },
  },
} as const
