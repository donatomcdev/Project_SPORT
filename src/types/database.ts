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
      blocked_periods: {
        Row: {
          created_at: string
          created_by: string | null
          ends_at: string
          id: string
          reason: string
          starts_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          ends_at: string
          id?: string
          reason: string
          starts_at: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          ends_at?: string
          id?: string
          reason?: string
          starts_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "blocked_periods_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_events: {
        Row: {
          actor_id: string | null
          booking_id: string
          created_at: string
          data: NonNullable<Json>
          event: string
          id: number
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          booking_id: string
          created_at?: string
          data?: NonNullable<Json>
          event: string
          id?: never
        }
        Update: {
          actor_id?: string | null
          booking_id?: string
          created_at?: string
          data?: NonNullable<Json>
          event?: string
          id?: never
        }
        Relationships: [
          {
            foreignKeyName: "booking_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_events_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: BookingRow
        ComputedFields: never
        Insert: {
          amount_paid?: number
          cancel_note?: string | null
          cancel_reason?: Database["public"]["Enums"]["cancel_reason"] | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          code?: string
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          deposit_amount?: number
          deposit_retained?: boolean
          ends_at: string
          expires_at?: string | null
          guest_name?: string | null
          guest_phone?: string | null
          id?: string
          no_show?: boolean
          notes?: string | null
          period?: never
          promotion_id?: string | null
          receipt_path?: string | null
          receipt_review?: Database["public"]["Enums"]["receipt_review"]
          receipt_uploaded_at?: string | null
          recurring_booking_id?: string | null
          refund_due?: number
          refunded_amount?: number
          reminder_sent_at?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source?: Database["public"]["Enums"]["booking_source"]
          starts_at: string
          status?: Database["public"]["Enums"]["booking_status"]
          total_price: number
          updated_at?: string
        }
        Update: {
          amount_paid?: number
          cancel_note?: string | null
          cancel_reason?: Database["public"]["Enums"]["cancel_reason"] | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          code?: string
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          deposit_amount?: number
          deposit_retained?: boolean
          ends_at?: string
          expires_at?: string | null
          guest_name?: string | null
          guest_phone?: string | null
          id?: string
          no_show?: boolean
          notes?: string | null
          period?: never
          promotion_id?: string | null
          receipt_path?: string | null
          receipt_review?: Database["public"]["Enums"]["receipt_review"]
          receipt_uploaded_at?: string | null
          recurring_booking_id?: string | null
          refund_due?: number
          refunded_amount?: number
          reminder_sent_at?: string | null
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source?: Database["public"]["Enums"]["booking_source"]
          starts_at?: string
          status?: Database["public"]["Enums"]["booking_status"]
          total_price?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_cancelled_by_fkey"
            columns: ["cancelled_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_promotion_id_fkey"
            columns: ["promotion_id"]
            isOneToOne: false
            referencedRelation: "promotions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_recurring_booking_id_fkey"
            columns: ["recurring_booking_id"]
            isOneToOne: false
            referencedRelation: "recurring_bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          booking_id: string | null
          created_at: string
          id: string
          read_at: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          booking_id?: string | null
          created_at?: string
          id?: string
          read_at?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string | null
          booking_id?: string | null
          created_at?: string
          id?: string
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      opening_hours: {
        Row: {
          close_time: string
          created_at: string
          id: string
          minute_range: unknown
          open_time: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          close_time: string
          created_at?: string
          id?: string
          minute_range?: never
          open_time: string
          weekday: number
        }
        Update: {
          close_time?: string
          created_at?: string
          id?: string
          minute_range?: never
          open_time?: string
          weekday?: number
        }
        Relationships: []
      }
      profiles: {
        Row: ProfileRow
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          blocked_at?: string | null
          created_at?: string
          full_name?: string
          id: string
          is_blocked?: boolean
          no_show_count?: number
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          blocked_at?: string | null
          created_at?: string
          full_name?: string
          id?: string
          is_blocked?: boolean
          no_show_count?: number
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Relationships: []
      }
      promotions: {
        Row: {
          created_at: string
          description: string | null
          end_time: string | null
          id: string
          is_active: boolean
          name: string
          price_per_hour: number
          start_time: string | null
          valid_from: string
          valid_until: string | null
          weekdays: number[] | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          end_time?: string | null
          id?: string
          is_active?: boolean
          name: string
          price_per_hour: number
          start_time?: string | null
          valid_from: string
          valid_until?: string | null
          weekdays?: number[] | null
        }
        Update: {
          created_at?: string
          description?: string | null
          end_time?: string | null
          id?: string
          is_active?: boolean
          name?: string
          price_per_hour?: number
          start_time?: string | null
          valid_from?: string
          valid_until?: string | null
          weekdays?: number[] | null
        }
        Relationships: []
      }
      recurring_bookings: {
        Row: {
          created_at: string
          created_by: string | null
          customer_id: string | null
          end_time: string
          guest_name: string | null
          guest_phone: string | null
          id: string
          is_active: boolean
          notes: string | null
          start_time: string
          valid_from: string
          valid_until: string | null
          weekday: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          end_time: string
          guest_name?: string | null
          guest_phone?: string | null
          id?: string
          is_active?: boolean
          notes?: string | null
          start_time: string
          valid_from?: string
          valid_until?: string | null
          weekday: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          customer_id?: string | null
          end_time?: string
          guest_name?: string | null
          guest_phone?: string | null
          id?: string
          is_active?: boolean
          notes?: string | null
          start_time?: string
          valid_from?: string
          valid_until?: string | null
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "recurring_bookings_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "recurring_bookings_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      settings: {
        Row: {
          address: string | null
          bank_details: string | null
          court_name: string
          day_rate_per_hour: number
          deposit_percent: number
          free_cancel_hours: number
          id: number
          latitude: number | null
          longitude: number | null
          max_advance_days: number
          min_booking_minutes: number
          night_rate_per_hour: number
          night_starts_at: string
          no_show_block_threshold: number
          payment_qr_path: string | null
          payment_qr_updated_at: string | null
          pending_expiry_minutes: number
          photos: string[]
          reminder_minutes_before: number
          rules_text: string | null
          slot_minutes: number
          timezone: string
          updated_at: string
          whatsapp_phone: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          bank_details?: string | null
          court_name?: string
          day_rate_per_hour?: number
          deposit_percent?: number
          free_cancel_hours?: number
          id?: number
          latitude?: number | null
          longitude?: number | null
          max_advance_days?: number
          min_booking_minutes?: number
          night_rate_per_hour?: number
          night_starts_at?: string
          no_show_block_threshold?: number
          payment_qr_path?: string | null
          payment_qr_updated_at?: string | null
          pending_expiry_minutes?: number
          photos?: string[]
          reminder_minutes_before?: number
          rules_text?: string | null
          slot_minutes?: number
          timezone?: string
          updated_at?: string
          whatsapp_phone?: string | null
        }
        Update: {
          address?: string | null
          bank_details?: string | null
          court_name?: string
          day_rate_per_hour?: number
          deposit_percent?: number
          free_cancel_hours?: number
          id?: number
          latitude?: number | null
          longitude?: number | null
          max_advance_days?: number
          min_booking_minutes?: number
          night_rate_per_hour?: number
          night_starts_at?: string
          no_show_block_threshold?: number
          payment_qr_path?: string | null
          payment_qr_updated_at?: string | null
          pending_expiry_minutes?: number
          photos?: string[]
          reminder_minutes_before?: number
          rules_text?: string | null
          slot_minutes?: number
          timezone?: string
          updated_at?: string
          whatsapp_phone?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      assert_bookable: {
        Args: { p_ends: string; p_enforce_advance?: boolean; p_starts: string }
        Returns: undefined
      }
      calculate_booking_price: {
        Args: { p_ends: string; p_starts: string }
        Returns: {
          deposit: number
          promotion_id: string
          total: number
        }[]
      }
      cancel_booking: {
        Args: {
          p_booking_id: string
          p_note?: string
          p_retain_deposit?: boolean
        }
        Returns: BookingRow
        SetofOptions: BookingSetofOptions
      }
      clear_notifications: { Args: Record<PropertyKey, never>; Returns: number }
      create_booking: {
        Args: { p_ends: string; p_starts: string }
        Returns: BookingRow
        SetofOptions: BookingSetofOptions
      }
      create_manual_booking: {
        Args: {
          p_customer_id?: string
          p_deposit_paid?: boolean
          p_ends: string
          p_guest_name?: string
          p_guest_phone?: string
          p_notes?: string
          p_starts: string
        }
        Returns: BookingRow
        SetofOptions: BookingSetofOptions
      }
      expire_pending_bookings: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      fmt_lead_time: { Args: { p_minutes: number }; Returns: string }
      fmt_local: { Args: { p_ts: string }; Returns: string }
      generate_recurring_bookings: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      get_availability: {
        Args: { p_date: string }
        Returns: {
          has_promotion: boolean
          is_available: boolean
          is_night: boolean
          price_per_hour: number
          slot_end: string
          slot_start: string
        }[]
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_staff: { Args: Record<PropertyKey, never>; Returns: boolean }
      log_booking_event: {
        Args: { p_booking: string; p_data?: Json; p_event: string }
        Returns: undefined
      }
      mark_no_show: {
        Args: { p_booking_id: string; p_no_show?: boolean }
        Returns: BookingRow
        SetofOptions: BookingSetofOptions
      }
      mark_notifications_read: {
        Args: { p_ids?: string[] }
        Returns: undefined
      }
      mark_refunded: {
        Args: { p_booking_id: string }
        Returns: BookingRow
        SetofOptions: BookingSetofOptions
      }
      notify_staff: {
        Args: {
          p_body: string
          p_booking: string
          p_title: string
          p_type: string
        }
        Returns: undefined
      }
      notify_user: {
        Args: {
          p_body: string
          p_booking: string
          p_title: string
          p_type: string
          p_user: string
        }
        Returns: undefined
      }
      register_payment: {
        Args: { p_amount: number; p_booking_id: string; p_note?: string }
        Returns: BookingRow
        SetofOptions: BookingSetofOptions
      }
      report_bookings_summary: {
        Args: { p_from: string; p_to: string }
        Returns: {
          booked_hours: number
          cancelled: number
          cancelled_by_customer: number
          cancelled_by_staff: number
          confirmed: number
          expired: number
          invalid_receipt: number
          late_cancellations: number
          no_shows: number
          pending: number
          total: number
        }[]
      }
      report_income: {
        Args: { p_from: string; p_group?: string; p_to: string }
        Returns: {
          collected: number
          net_income: number
          paid_bookings: number
          period_start: string
          refunds: number
          retained_deposits: number
        }[]
      }
      report_occupancy: {
        Args: { p_from: string; p_to: string }
        Returns: {
          booked_slots: number
          occupancy_pct: number
          slot_time: string
          total_slots: number
          weekday: number
        }[]
      }
      review_receipt: {
        Args: { p_approve: boolean; p_booking_id: string; p_note?: string }
        Returns: BookingRow
        SetofOptions: BookingSetofOptions
      }
      send_booking_reminders: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      set_customer_blocked: {
        Args: { p_blocked: boolean; p_user_id: string }
        Returns: ProfileRow
        SetofOptions: ProfileSetofOptions
      }
      set_opening_hours: { Args: { p_ranges: Json }; Returns: number }
      delete_customer: {
        Args: { p_user_id: string }
        Returns: undefined
      }
      set_user_role: {
        Args: {
          p_role: Database["public"]["Enums"]["user_role"]
          p_user_id: string
        }
        Returns: ProfileRow
        SetofOptions: ProfileSetofOptions
      }
      slot_price: {
        Args: { p_slot_start: string }
        Returns: {
          is_night: boolean
          price_per_hour: number
          promotion_id: string
        }[]
      }
      submit_receipt: {
        Args: { p_booking_id: string; p_receipt_path: string }
        Returns: BookingRow
        SetofOptions: BookingSetofOptions
      }
    }
    Enums: {
      booking_source: "online" | "manual" | "recurring"
      booking_status: "pending" | "confirmed" | "cancelled"
      cancel_reason: "customer" | "staff" | "expired" | "invalid_receipt"
      receipt_review:
        | "not_uploaded"
        | "pending_review"
        | "approved"
        | "rejected"
      user_role: "admin" | "employee" | "customer"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

// --- Aliases to keep this file readable (the generator repeats these shapes inline).
// If you regenerate with the Supabase CLI, the output will be the inlined equivalent.
type BookingRow = {
  amount_paid: number
  cancel_note: string | null
  cancel_reason: Database["public"]["Enums"]["cancel_reason"] | null
  cancelled_at: string | null
  cancelled_by: string | null
  code: string
  created_at: string
  created_by: string | null
  customer_id: string | null
  deposit_amount: number
  deposit_retained: boolean
  ends_at: string
  expires_at: string | null
  guest_name: string | null
  guest_phone: string | null
  id: string
  no_show: boolean
  notes: string | null
  period: unknown
  promotion_id: string | null
  receipt_path: string | null
  receipt_review: Database["public"]["Enums"]["receipt_review"]
  receipt_uploaded_at: string | null
  recurring_booking_id: string | null
  refund_due: number
  refunded_amount: number
  reminder_sent_at: string | null
  review_note: string | null
  reviewed_at: string | null
  reviewed_by: string | null
  source: Database["public"]["Enums"]["booking_source"]
  starts_at: string
  status: Database["public"]["Enums"]["booking_status"]
  total_price: number
  updated_at: string
}

type ProfileRow = {
  avatar_url: string | null
  blocked_at: string | null
  created_at: string
  full_name: string
  id: string
  is_blocked: boolean
  no_show_count: number
  phone: string | null
  role: Database["public"]["Enums"]["user_role"]
  updated_at: string
}

type BookingSetofOptions = {
  from: "*"
  to: "bookings"
  isOneToOne: true
  isSetofReturn: false
}

type ProfileSetofOptions = {
  from: "*"
  to: "profiles"
  isOneToOne: true
  isSetofReturn: false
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
      booking_source: ["online", "manual", "recurring"],
      booking_status: ["pending", "confirmed", "cancelled"],
      cancel_reason: ["customer", "staff", "expired", "invalid_receipt"],
      receipt_review: [
        "not_uploaded",
        "pending_review",
        "approved",
        "rejected",
      ],
      user_role: ["admin", "employee", "customer"],
    },
  },
} as const
