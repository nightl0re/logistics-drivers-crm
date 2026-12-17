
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
            "activities": {
                  Row: {
                    "actor_id": string | null,"created_at": string,"driver_id": string,"id": string,"kind": Database["public"]['Enums']["activity_kind"],"payload": NonNullable<Json>,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"created_at"?: string,"driver_id": string,"id"?: string,"kind": Database["public"]['Enums']["activity_kind"],"payload"?: NonNullable<Json>,"workspace_id": string
                  }
                  Update: {
                    "actor_id"?: string | null,"created_at"?: string,"driver_id"?: string,"id"?: string,"kind"?: Database["public"]['Enums']["activity_kind"],"payload"?: NonNullable<Json>,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "activities_workspace_id_driver_id_fkey"
      columns: ["workspace_id","driver_id"]
isOneToOne: false
      referencedRelation: "drivers"
      referencedColumns: ["workspace_id","id"]
    }
                  ]
                },"carriers": {
                  Row: {
                    "created_at": string,"id": string,"is_active": boolean,"name": string,"position": number,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"is_active"?: boolean,"name": string,"position"?: number,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"is_active"?: boolean,"name"?: string,"position"?: number,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "carriers_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"drivers": {
                  Row: {
                    "carrier_id": string | null,"cdl_class": Database["public"]['Enums']["cdl_class"],"created_at": string,"created_by": string | null,"deleted_at": string | null,"driver_type": Database["public"]['Enums']["driver_type"],"email": string | null,"equipment": string,"experience": string,"experience_months": number | null,"follow_up_on": string | null,"full_name": string,"id": string,"last_contacted_at": string | null,"load_type": Database["public"]['Enums']["load_type"],"location": string,"notes": string,"phone_e164": string | null,"phone_raw": string,"recruiter_id": string | null,"search_text": string | null,"source": string,"state": string | null,"status_id": string,"updated_at": string,"updated_by": string | null,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "carrier_id"?: string | null,"cdl_class"?: Database["public"]['Enums']["cdl_class"],"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"driver_type"?: Database["public"]['Enums']["driver_type"],"email"?: string | null,"equipment"?: string,"experience"?: string,"experience_months"?: number | null,"follow_up_on"?: string | null,"full_name"?: string,"id"?: string,"last_contacted_at"?: string | null,"load_type"?: Database["public"]['Enums']["load_type"],"location"?: string,"notes"?: string,"phone_e164"?: string | null,"phone_raw"?: string,"recruiter_id"?: string | null,"search_text"?: never,"source"?: string,"state"?: string | null,"status_id": string,"updated_at"?: string,"updated_by"?: string | null,"workspace_id": string
                  }
                  Update: {
                    "carrier_id"?: string | null,"cdl_class"?: Database["public"]['Enums']["cdl_class"],"created_at"?: string,"created_by"?: string | null,"deleted_at"?: string | null,"driver_type"?: Database["public"]['Enums']["driver_type"],"email"?: string | null,"equipment"?: string,"experience"?: string,"experience_months"?: number | null,"follow_up_on"?: string | null,"full_name"?: string,"id"?: string,"last_contacted_at"?: string | null,"load_type"?: Database["public"]['Enums']["load_type"],"location"?: string,"notes"?: string,"phone_e164"?: string | null,"phone_raw"?: string,"recruiter_id"?: string | null,"search_text"?: never,"source"?: string,"state"?: string | null,"status_id"?: string,"updated_at"?: string,"updated_by"?: string | null,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "drivers_workspace_id_carrier_id_fkey"
      columns: ["workspace_id","carrier_id"]
isOneToOne: false
      referencedRelation: "carriers"
      referencedColumns: ["workspace_id","id"]
    },{
      foreignKeyName: "drivers_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "drivers_workspace_id_recruiter_id_fkey"
      columns: ["workspace_id","recruiter_id"]
isOneToOne: false
      referencedRelation: "memberships"
      referencedColumns: ["workspace_id","user_id"]
    },{
      foreignKeyName: "drivers_workspace_id_status_id_fkey"
      columns: ["workspace_id","status_id"]
isOneToOne: false
      referencedRelation: "statuses"
      referencedColumns: ["workspace_id","id"]
    }
                  ]
                },"invitations": {
                  Row: {
                    "accepted_at": string | null,"accepted_by": string | null,"created_at": string,"email": string,"expires_at": string,"id": string,"invited_by": string | null,"revoked_at": string | null,"role": Database["public"]['Enums']["member_role"],"token_hash": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"accepted_by"?: string | null,"created_at"?: string,"email": string,"expires_at": string,"id"?: string,"invited_by"?: string | null,"revoked_at"?: string | null,"role"?: Database["public"]['Enums']["member_role"],"token_hash": string,"workspace_id": string
                  }
                  Update: {
                    "accepted_at"?: string | null,"accepted_by"?: string | null,"created_at"?: string,"email"?: string,"expires_at"?: string,"id"?: string,"invited_by"?: string | null,"revoked_at"?: string | null,"role"?: Database["public"]['Enums']["member_role"],"token_hash"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitations_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"memberships": {
                  Row: {
                    "created_at": string,"id": string,"role": Database["public"]['Enums']["member_role"],"updated_at": string,"user_id": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"role"?: Database["public"]['Enums']["member_role"],"updated_at"?: string,"user_id": string,"workspace_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"role"?: Database["public"]['Enums']["member_role"],"updated_at"?: string,"user_id"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "memberships_profile_fk"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "memberships_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"email": string,"full_name": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email"?: string,"full_name"?: string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"full_name"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"saved_views": {
                  Row: {
                    "created_at": string,"filters": NonNullable<Json>,"id": string,"is_shared": boolean,"name": string,"sort": NonNullable<Json>,"updated_at": string,"user_id": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"filters"?: NonNullable<Json>,"id"?: string,"is_shared"?: boolean,"name": string,"sort"?: NonNullable<Json>,"updated_at"?: string,"user_id": string,"workspace_id": string
                  }
                  Update: {
                    "created_at"?: string,"filters"?: NonNullable<Json>,"id"?: string,"is_shared"?: boolean,"name"?: string,"sort"?: NonNullable<Json>,"updated_at"?: string,"user_id"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "saved_views_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"statuses": {
                  Row: {
                    "category": Database["public"]['Enums']["status_category"],"color": Database["public"]['Enums']["pill_color"],"created_at": string,"id": string,"is_default": boolean,"label": string,"position": number,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: Database["public"]['Enums']["status_category"],"color"?: Database["public"]['Enums']["pill_color"],"created_at"?: string,"id"?: string,"is_default"?: boolean,"label": string,"position": number,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "category"?: Database["public"]['Enums']["status_category"],"color"?: Database["public"]['Enums']["pill_color"],"created_at"?: string,"id"?: string,"is_default"?: boolean,"label"?: string,"position"?: number,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "statuses_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"workspaces": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"screenshot_retention_days": number,"timezone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"screenshot_retention_days"?: number,"timezone"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"screenshot_retention_days"?: number,"timezone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "set_default_status":
{ Args: { "p_status_id": string }; Returns: undefined
                           },
"swap_status_positions":
{ Args: { "p_a": string,"p_b": string }; Returns: undefined
                           }
          }
          Enums: {
            "activity_kind": "created"|"imported"|"re_applied"|"restored"|"deleted"|"status_changed"|"assigned"|"carrier_changed"|"follow_up_set"|"contacted"|"field_updated"|"note"|"call"|"sms","cdl_class": "A"|"B"|"none"|"unknown","driver_type": "owner_operator"|"company_driver"|"unknown","load_type": "amazon_only"|"power_only"|"mixed"|"unknown","member_role": "owner"|"admin"|"recruiter","pill_color": "stone"|"fog"|"blue"|"mint"|"peach"|"green"|"lavender"|"sky"|"gold"|"rose"|"danger","status_category": "open"|"won"|"lost"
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
            "activity_kind": ["created", "imported", "re_applied", "restored", "deleted", "status_changed", "assigned", "carrier_changed", "follow_up_set", "contacted", "field_updated", "note", "call", "sms"],"cdl_class": ["A", "B", "none", "unknown"],"driver_type": ["owner_operator", "company_driver", "unknown"],"load_type": ["amazon_only", "power_only", "mixed", "unknown"],"member_role": ["owner", "admin", "recruiter"],"pill_color": ["stone", "fog", "blue", "mint", "peach", "green", "lavender", "sky", "gold", "rose", "danger"],"status_category": ["open", "won", "lost"]
          }
        }
} as const
