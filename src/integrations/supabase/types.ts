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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      correo_ajustes: {
        Row: {
          activo: boolean
          desde: string
          id: boolean
          tope_diario: number
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          desde?: string
          id?: boolean
          tope_diario?: number
        }
        Update: {
          activo?: boolean
          desde?: string
          id?: boolean
          tope_diario?: number
        }
        Relationships: []
      }
      correo_preferencias: {
        Row: {
          baja_at: string | null
          token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          baja_at?: string | null
          token?: string
          user_id: string
        }
        Update: {
          baja_at?: string | null
          token?: string
          user_id?: string
        }
        Relationships: []
      }
      correos_seguimiento: {
        Row: {
          enviado_at: string | null
          error: string | null
          estado: string
          id: string
          intentos: number
          resend_id: string | null
          tipo: string
          tomado_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          enviado_at?: string | null
          error?: string | null
          estado?: string
          id?: string
          intentos?: number
          resend_id?: string | null
          tipo: string
          tomado_at?: string
          user_id: string
        }
        Update: {
          enviado_at?: string | null
          error?: string | null
          estado?: string
          id?: string
          intentos?: number
          resend_id?: string | null
          tipo?: string
          tomado_at?: string
          user_id?: string
        }
        Relationships: []
      }
      data_consents: {
        Row: {
          accepted_at: string
          accepted_central_storage: boolean
          accepted_privacy: boolean
          consent_text: string
          consent_version: string
          id: string
          marketing_opt_in: boolean
          revoked_at: string | null
          source: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          accepted_central_storage: boolean
          accepted_privacy: boolean
          consent_text: string
          consent_version: string
          id?: string
          marketing_opt_in?: boolean
          revoked_at?: string | null
          source?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          accepted_at?: string
          accepted_central_storage?: boolean
          accepted_privacy?: boolean
          consent_text?: string
          consent_version?: string
          id?: string
          marketing_opt_in?: boolean
          revoked_at?: string | null
          source?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      pitch_data: {
        Row: {
          blocks: NonNullable<Json>
          created_at: string
          current_block: number
          id: string
          pitch_kit: NonNullable<Json>
          sections: NonNullable<Json>
          startup_name: string
          updated_at: string
          user_id: string
          user_name: string
        }
        ComputedFields: never
        Insert: {
          blocks?: NonNullable<Json>
          created_at?: string
          current_block?: number
          id?: string
          pitch_kit?: NonNullable<Json>
          sections?: NonNullable<Json>
          startup_name?: string
          updated_at?: string
          user_id: string
          user_name?: string
        }
        Update: {
          blocks?: NonNullable<Json>
          created_at?: string
          current_block?: number
          id?: string
          pitch_kit?: NonNullable<Json>
          sections?: NonNullable<Json>
          startup_name?: string
          updated_at?: string
          user_id?: string
          user_name?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          updated_at?: string
          user_id?: string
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
      uso_ia: {
        Row: {
          dia: string
          user_id: string
          usos: number
        }
        ComputedFields: never
        Insert: {
          dia: string
          user_id: string
          usos?: number
        }
        Update: {
          dia?: string
          user_id?: string
          usos?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      clave_seguimiento_ok: { Args: { p_clave: string }; Returns: boolean }
      correo_es_admin: { Args: { p_correo: string }; Returns: boolean }
      dar_de_baja_correos: { Args: { p_token: string }; Returns: boolean }
      devolver_ia: { Args: { p_user: string }; Returns: undefined }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      tomar_correos: {
        Args: { p_limite: number }
        Returns: {
          bloque: number
          correo: string
          id: string
          nombre: string
          startup: string
          tipo: string
          token: string
        }[]
      }
      usar_ia: { Args: { p_limite: number; p_user: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
