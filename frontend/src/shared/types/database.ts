
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "appointments": {
                  Row: {
                    "barber_id": string,"client_id": string,"created_at": string,"ends_at": string,"id": string,"notes": string | null,"price": number,"service_id": string,"source": Database["public"]['Enums']["appointment_source"],"starts_at": string,"status": Database["public"]['Enums']["appointment_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "barber_id": string,"client_id": string,"created_at"?: string,"ends_at": string,"id"?: string,"notes"?: string | null,"price": number,"service_id": string,"source"?: Database["public"]['Enums']["appointment_source"],"starts_at": string,"status"?: Database["public"]['Enums']["appointment_status"]
                  }
                  Update: {
                    "barber_id"?: string,"client_id"?: string,"created_at"?: string,"ends_at"?: string,"id"?: string,"notes"?: string | null,"price"?: number,"service_id"?: string,"source"?: Database["public"]['Enums']["appointment_source"],"starts_at"?: string,"status"?: Database["public"]['Enums']["appointment_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "appointments_barber_id_fkey"
      columns: ["barber_id"]
isOneToOne: false
      referencedRelation: "barbers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "appointments_client_fkey"
      columns: ["barber_id","client_id"]
isOneToOne: false
      referencedRelation: "clients"
      referencedColumns: ["barber_id","id"]
    },{
      foreignKeyName: "appointments_service_fkey"
      columns: ["barber_id","service_id"]
isOneToOne: false
      referencedRelation: "services"
      referencedColumns: ["barber_id","id"]
    }
                  ]
                },"barbers": {
                  Row: {
                    "address": string | null,"confirmation_note": string,"created_at": string,"id": string,"name": string,"shop_name": string,"slot_interval_min": number,"timezone": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"confirmation_note"?: string,"created_at"?: string,"id": string,"name": string,"shop_name": string,"slot_interval_min"?: number,"timezone"?: string
                  }
                  Update: {
                    "address"?: string | null,"confirmation_note"?: string,"created_at"?: string,"id"?: string,"name"?: string,"shop_name"?: string,"slot_interval_min"?: number,"timezone"?: string
                  }
                  Relationships: [
                    
                  ]
                },"clients": {
                  Row: {
                    "barber_id": string,"created_at": string,"id": string,"name": string,"phone": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "barber_id": string,"created_at"?: string,"id"?: string,"name": string,"phone"?: string | null
                  }
                  Update: {
                    "barber_id"?: string,"created_at"?: string,"id"?: string,"name"?: string,"phone"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "clients_barber_id_fkey"
      columns: ["barber_id"]
isOneToOne: false
      referencedRelation: "barbers"
      referencedColumns: ["id"]
    }
                  ]
                },"services": {
                  Row: {
                    "barber_id": string,"color": Database["public"]['Enums']["service_color"],"created_at": string,"duration_min": number,"id": string,"is_active": boolean,"name": string,"price": number
                  }
                  ComputedFields: never
                  Insert: {
                    "barber_id": string,"color"?: Database["public"]['Enums']["service_color"],"created_at"?: string,"duration_min"?: number,"id"?: string,"is_active"?: boolean,"name": string,"price": number
                  }
                  Update: {
                    "barber_id"?: string,"color"?: Database["public"]['Enums']["service_color"],"created_at"?: string,"duration_min"?: number,"id"?: string,"is_active"?: boolean,"name"?: string,"price"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "services_barber_id_fkey"
      columns: ["barber_id"]
isOneToOne: false
      referencedRelation: "barbers"
      referencedColumns: ["id"]
    }
                  ]
                },"time_off": {
                  Row: {
                    "barber_id": string,"created_at": string,"ends_at": string,"id": string,"reason": string | null,"starts_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "barber_id": string,"created_at"?: string,"ends_at": string,"id"?: string,"reason"?: string | null,"starts_at": string
                  }
                  Update: {
                    "barber_id"?: string,"created_at"?: string,"ends_at"?: string,"id"?: string,"reason"?: string | null,"starts_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "time_off_barber_id_fkey"
      columns: ["barber_id"]
isOneToOne: false
      referencedRelation: "barbers"
      referencedColumns: ["id"]
    }
                  ]
                },"working_hours": {
                  Row: {
                    "barber_id": string,"end_time": string,"id": string,"start_time": string,"weekday": number
                  }
                  ComputedFields: never
                  Insert: {
                    "barber_id": string,"end_time": string,"id"?: string,"start_time": string,"weekday": number
                  }
                  Update: {
                    "barber_id"?: string,"end_time"?: string,"id"?: string,"start_time"?: string,"weekday"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "working_hours_barber_id_fkey"
      columns: ["barber_id"]
isOneToOne: false
      referencedRelation: "barbers"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "_compute_slots":
{ Args: { "p_barber_id": string,"p_date": string,"p_duration": number,"p_exclude_appointment"?: string,"p_not_before": string }; Returns: {
              "ends_at": string,"starts_at": string
            }[]
                           },
"_raise_app_error":
{ Args: { "p_code": string,"p_detail"?: string }; Returns: undefined
                           },
"_slot_rejection":
{ Args: { "p_allow_outside_hours"?: boolean,"p_barber_id": string,"p_ends_at": string,"p_exclude_appointment"?: string,"p_not_before": string,"p_starts_at": string }; Returns: string
                           },
"_working_ranges":
{ Args: { "p_barber_id": string,"p_date": string }; Returns: unknown[]
                           },
"available_slots":
{ Args: { "p_date": string,"p_exclude_appointment"?: string,"p_service_id": string }; Returns: {
              "ends_at": string,"starts_at": string
            }[]
                           },
"create_appointment":
{ Args: { "p_allow_outside_hours"?: boolean,"p_client_id"?: string,"p_client_name"?: string,"p_client_phone"?: string,"p_notes"?: string,"p_service_id": string,"p_source"?: Database["public"]['Enums']["appointment_source"],"p_starts_at": string }; Returns: {
              "barber_id": string,
"client_id": string,
"created_at": string,
"ends_at": string,
"id": string,
"notes": string | null,
"price": number,
"service_id": string,
"source": Database["public"]['Enums']["appointment_source"],
"starts_at": string,
"status": Database["public"]['Enums']["appointment_status"]
            }
                          SetofOptions: {
        from: "*"
        to: "appointments"
        isOneToOne: true
        isSetofReturn: false
      } },
"normalize_phone":
{ Args: { "p_phone": string }; Returns: string
                           },
"replace_working_hours":
{ Args: { "p_blocks": Json }; Returns: {
              "barber_id": string,
"end_time": string,
"id": string,
"start_time": string,
"weekday": number
            }[]
                          SetofOptions: {
        from: "*"
        to: "working_hours"
        isOneToOne: false
        isSetofReturn: true
      } },
"reschedule_appointment":
{ Args: { "p_allow_outside_hours"?: boolean,"p_id": string,"p_notes"?: string,"p_service_id"?: string,"p_starts_at": string }; Returns: {
              "barber_id": string,
"client_id": string,
"created_at": string,
"ends_at": string,
"id": string,
"notes": string | null,
"price": number,
"service_id": string,
"source": Database["public"]['Enums']["appointment_source"],
"starts_at": string,
"status": Database["public"]['Enums']["appointment_status"]
            }
                          SetofOptions: {
        from: "*"
        to: "appointments"
        isOneToOne: true
        isSetofReturn: false
      } },
"search_clients":
{ Args: { "p_query": string }; Returns: {
              "appointments_count": number,"id": string,"last_visit_at": string,"name": string,"phone": string
            }[]
                           },
"set_appointment_status":
{ Args: { "p_id": string,"p_status": Database["public"]['Enums']["appointment_status"] }; Returns: {
              "barber_id": string,
"client_id": string,
"created_at": string,
"ends_at": string,
"id": string,
"notes": string | null,
"price": number,
"service_id": string,
"source": Database["public"]['Enums']["appointment_source"],
"starts_at": string,
"status": Database["public"]['Enums']["appointment_status"]
            }
                          SetofOptions: {
        from: "*"
        to: "appointments"
        isOneToOne: true
        isSetofReturn: false
      } }
          }
          Enums: {
            "appointment_source": "PANEL"|"VOICE"|"LINK"|"WHATSAPP","appointment_status": "BOOKED"|"DONE"|"NO_SHOW"|"CANCELLED","service_color": "red"|"blue"|"gold"|"green"|"purple"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "appointment_source": ["PANEL", "VOICE", "LINK", "WHATSAPP"],"appointment_status": ["BOOKED", "DONE", "NO_SHOW", "CANCELLED"],"service_color": ["red", "blue", "gold", "green", "purple"]
          }
        }
} as const
