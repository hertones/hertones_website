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
      analytics_api_keys: {
        Row: {
          created_at: string
          created_by: string
          id: string
          key_hash: string
          last_used_at: string | null
          name: string
          prefix: string
          revoked_at: string | null
          rotated_at: string | null
          scopes: string[]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          key_hash: string
          last_used_at?: string | null
          name: string
          prefix: string
          revoked_at?: string | null
          rotated_at?: string | null
          scopes: string[]
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          key_hash?: string
          last_used_at?: string | null
          name?: string
          prefix?: string
          revoked_at?: string | null
          rotated_at?: string | null
          scopes?: string[]
        }
        Relationships: []
      }
      analytics_collection_limits: {
        Row: {
          event_count: number
          ip_hash: string
          window_started_at: string
        }
        ComputedFields: never
        Insert: {
          event_count?: number
          ip_hash: string
          window_started_at?: string
        }
        Update: {
          event_count?: number
          ip_hash?: string
          window_started_at?: string
        }
        Relationships: []
      }
      analytics_events: {
        Row: {
          browser: string
          country: string
          created_at: string
          device_type: string
          event_name: string
          id: string
          occurred_at: string
          os: string
          page_path: string
          properties: NonNullable<Json>
          referrer: string
          region: string
          session_id: string
          utm_campaign: string
          utm_medium: string
          utm_source: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          browser?: string
          country?: string
          created_at?: string
          device_type?: string
          event_name: string
          id?: string
          occurred_at?: string
          os?: string
          page_path: string
          properties?: NonNullable<Json>
          referrer?: string
          region?: string
          session_id: string
          utm_campaign?: string
          utm_medium?: string
          utm_source?: string
          visitor_id: string
        }
        Update: {
          browser?: string
          country?: string
          created_at?: string
          device_type?: string
          event_name?: string
          id?: string
          occurred_at?: string
          os?: string
          page_path?: string
          properties?: NonNullable<Json>
          referrer?: string
          region?: string
          session_id?: string
          utm_campaign?: string
          utm_medium?: string
          utm_source?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "analytics_events_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "analytics_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "analytics_events_visitor_id_fkey"
            columns: ["visitor_id"]
            isOneToOne: false
            referencedRelation: "analytics_visitors"
            referencedColumns: ["id"]
          },
        ]
      }
      analytics_sessions: {
        Row: {
          browser: string
          country: string
          device_type: string
          entry_path: string
          id: string
          is_returning: boolean
          last_seen_at: string
          os: string
          page_views: number
          referrer: string
          region: string
          started_at: string
          utm_campaign: string
          utm_medium: string
          utm_source: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          browser?: string
          country?: string
          device_type?: string
          entry_path?: string
          id: string
          is_returning?: boolean
          last_seen_at?: string
          os?: string
          page_views?: number
          referrer?: string
          region?: string
          started_at?: string
          utm_campaign?: string
          utm_medium?: string
          utm_source?: string
          visitor_id: string
        }
        Update: {
          browser?: string
          country?: string
          device_type?: string
          entry_path?: string
          id?: string
          is_returning?: boolean
          last_seen_at?: string
          os?: string
          page_views?: number
          referrer?: string
          region?: string
          started_at?: string
          utm_campaign?: string
          utm_medium?: string
          utm_source?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "analytics_sessions_visitor_id_fkey"
            columns: ["visitor_id"]
            isOneToOne: false
            referencedRelation: "analytics_visitors"
            referencedColumns: ["id"]
          },
        ]
      }
      analytics_settings: {
        Row: {
          id: number
          rate_limit_checked_at: string
          retention_checked_at: string
          retention_months: number
          updated_at: string
          webhook_enabled: boolean
          webhook_url: string | null
        }
        ComputedFields: never
        Insert: {
          id?: number
          rate_limit_checked_at?: string
          retention_checked_at?: string
          retention_months?: number
          updated_at?: string
          webhook_enabled?: boolean
          webhook_url?: string | null
        }
        Update: {
          id?: number
          rate_limit_checked_at?: string
          retention_checked_at?: string
          retention_months?: number
          updated_at?: string
          webhook_enabled?: boolean
          webhook_url?: string | null
        }
        Relationships: []
      }
      analytics_visitor_keys: {
        Row: {
          created_at: string
          key_hash: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          key_hash: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          key_hash?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "analytics_visitor_keys_visitor_id_fkey"
            columns: ["visitor_id"]
            isOneToOne: true
            referencedRelation: "analytics_visitors"
            referencedColumns: ["id"]
          },
        ]
      }
      analytics_visitors: {
        Row: {
          browser: string
          country: string
          device_type: string
          first_seen_at: string
          id: string
          last_seen_at: string
          os: string
          region: string
        }
        ComputedFields: never
        Insert: {
          browser?: string
          country?: string
          device_type?: string
          first_seen_at?: string
          id: string
          last_seen_at?: string
          os?: string
          region?: string
        }
        Update: {
          browser?: string
          country?: string
          device_type?: string
          first_seen_at?: string
          id?: string
          last_seen_at?: string
          os?: string
          region?: string
        }
        Relationships: []
      }
      analytics_webhook_secrets: {
        Row: {
          secret: string
          settings_id: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          secret: string
          settings_id: number
          updated_at?: string
        }
        Update: {
          secret?: string
          settings_id?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "analytics_webhook_secrets_settings_id_fkey"
            columns: ["settings_id"]
            isOneToOne: true
            referencedRelation: "analytics_settings"
            referencedColumns: ["id"]
          },
        ]
      }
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
      protection_secrets: {
        Row: {
          key: string
        }
        ComputedFields: never
        Insert: {
          key: string
        }
        Update: {
          key?: string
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
      security_test_runs: {
        Row: {
          failed: number
          id: string
          passed: number
          ran_at: string
          results: NonNullable<Json>
          target: string
          unclear: number
        }
        ComputedFields: never
        Insert: {
          failed?: number
          id?: string
          passed?: number
          ran_at?: string
          results?: NonNullable<Json>
          target: string
          unclear?: number
        }
        Update: {
          failed?: number
          id?: string
          passed?: number
          ran_at?: string
          results?: NonNullable<Json>
          target?: string
          unclear?: number
        }
        Relationships: []
      }
      sign_in_attempts: {
        Row: {
          account_hash: string | null
          attempts: number
          email_hash: string
          locked_until: string | null
          window_started_at: string
        }
        ComputedFields: never
        Insert: {
          account_hash?: string | null
          attempts?: number
          email_hash: string
          locked_until?: string | null
          window_started_at?: string
        }
        Update: {
          account_hash?: string | null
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
      analytics_dashboard: {
        Args: {
          _end: string
          _previous_end: string
          _previous_start: string
          _start: string
        }
        Returns: Json
      }
      analytics_event_page: {
        Args: {
          _before_at: string
          _before_id: string
          _end: string
          _event_name: string
          _limit: number
          _start: string
        }
        Returns: Json
      }
      analytics_realtime: { Args: Record<PropertyKey, never>; Returns: Json }
      analytics_summary: {
        Args: { _end: string; _start: string }
        Returns: Json
      }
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
      collect_analytics_event: { Args: { _event: Json }; Returns: undefined }
      consume_analytics_collection_slot: {
        Args: { _ip_hash: string }
        Returns: boolean
      }
      count_sign_in_attempt: {
        Args: { _email: string; _network_hash: string }
        Returns: number
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_team_email_approved: { Args: { _email: string }; Returns: boolean }
      issue_known_device_token: { Args: { _email: string }; Returns: string }
      prepare_security_review: {
        Args: { review_environment: string }
        Returns: undefined
      }
      record_security_signal: {
        Args: { signal_environment: string; signal_kind: string }
        Returns: undefined
      }
      record_sign_in_attempt: {
        Args: { _device_token?: string; _email: string }
        Returns: number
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
      resolve_analytics_api_key: {
        Args: { _key_hash: string }
        Returns: string[]
      }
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
