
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
            "customers": {
                  Row: {
                    "address": string | null,"alternate_phone": string | null,"city": string | null,"created_at": string,"customer_number": number,"full_name": string,"id": string,"notes": string | null,"phone": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"alternate_phone"?: string | null,"city"?: string | null,"created_at"?: string,"customer_number"?: number,"full_name": string,"id"?: string,"notes"?: string | null,"phone": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "address"?: string | null,"alternate_phone"?: string | null,"city"?: string | null,"created_at"?: string,"customer_number"?: number,"full_name"?: string,"id"?: string,"notes"?: string | null,"phone"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"measurement_audit_logs": {
                  Row: {
                    "changed_at": string,"changed_by": string | null,"id": string,"measurement_record_id": string,"previous_measurements": NonNullable<Json>,"previous_notes": string | null,"previous_unit": string | null,"updated_measurements": NonNullable<Json>,"updated_notes": string | null,"updated_unit": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "changed_at"?: string,"changed_by"?: string | null,"id"?: string,"measurement_record_id": string,"previous_measurements": NonNullable<Json>,"previous_notes"?: string | null,"previous_unit"?: string | null,"updated_measurements": NonNullable<Json>,"updated_notes"?: string | null,"updated_unit"?: string | null,"user_id": string
                  }
                  Update: {
                    "changed_at"?: string,"changed_by"?: string | null,"id"?: string,"measurement_record_id"?: string,"previous_measurements"?: NonNullable<Json>,"previous_notes"?: string | null,"previous_unit"?: string | null,"updated_measurements"?: NonNullable<Json>,"updated_notes"?: string | null,"updated_unit"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "measurement_audit_logs_record_fk"
      columns: ["measurement_record_id","user_id"]
isOneToOne: false
      referencedRelation: "measurement_overview"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "measurement_audit_logs_record_fk"
      columns: ["measurement_record_id","user_id"]
isOneToOne: false
      referencedRelation: "measurement_records"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"measurement_records": {
                  Row: {
                    "created_at": string,"custom_garment_name": string | null,"customer_id": string,"garment_key": string | null,"garment_type": string,"id": string,"measurement_unit": string,"measurements": NonNullable<Json>,"notes": string | null,"updated_at": string,"user_id": string,"version_number": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"custom_garment_name"?: string | null,"customer_id": string,"garment_key"?: never,"garment_type": string,"id"?: string,"measurement_unit"?: string,"measurements"?: NonNullable<Json>,"notes"?: string | null,"updated_at"?: string,"user_id"?: string,"version_number"?: number
                  }
                  Update: {
                    "created_at"?: string,"custom_garment_name"?: string | null,"customer_id"?: string,"garment_key"?: never,"garment_type"?: string,"id"?: string,"measurement_unit"?: string,"measurements"?: NonNullable<Json>,"notes"?: string | null,"updated_at"?: string,"user_id"?: string,"version_number"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "measurement_records_customer_fk"
      columns: ["customer_id","user_id"]
isOneToOne: false
      referencedRelation: "customer_overview"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "measurement_records_customer_fk"
      columns: ["customer_id","user_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"order_payments": {
                  Row: {
                    "amount": number,"created_at": string,"id": string,"notes": string | null,"order_id": string,"payment_date": string,"payment_method": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"id"?: string,"notes"?: string | null,"order_id": string,"payment_date"?: string,"payment_method"?: string,"user_id"?: string
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"id"?: string,"notes"?: string | null,"order_id"?: string,"payment_date"?: string,"payment_method"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_payments_order_fk"
      columns: ["order_id","user_id"]
isOneToOne: false
      referencedRelation: "order_overview"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "order_payments_order_fk"
      columns: ["order_id","user_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "created_at": string,"custom_garment_name": string | null,"customer_id": string,"delivered_at": string | null,"delivery_date": string,"fabric_description": string | null,"garment_type": string,"id": string,"measurement_record_id": string | null,"order_date": string,"order_number": number,"order_status": string,"quantity": number,"special_instructions": string | null,"total_amount": number,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"custom_garment_name"?: string | null,"customer_id": string,"delivered_at"?: string | null,"delivery_date": string,"fabric_description"?: string | null,"garment_type": string,"id"?: string,"measurement_record_id"?: string | null,"order_date"?: string,"order_number"?: number,"order_status"?: string,"quantity"?: number,"special_instructions"?: string | null,"total_amount": number,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"custom_garment_name"?: string | null,"customer_id"?: string,"delivered_at"?: string | null,"delivery_date"?: string,"fabric_description"?: string | null,"garment_type"?: string,"id"?: string,"measurement_record_id"?: string | null,"order_date"?: string,"order_number"?: number,"order_status"?: string,"quantity"?: number,"special_instructions"?: string | null,"total_amount"?: number,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_customer_fk"
      columns: ["customer_id","user_id"]
isOneToOne: false
      referencedRelation: "customer_overview"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "orders_customer_fk"
      columns: ["customer_id","user_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "orders_measurement_fk"
      columns: ["measurement_record_id","customer_id"]
isOneToOne: false
      referencedRelation: "measurement_overview"
      referencedColumns: ["id","customer_id"]
    },{
      foreignKeyName: "orders_measurement_fk"
      columns: ["measurement_record_id","customer_id"]
isOneToOne: false
      referencedRelation: "measurement_records"
      referencedColumns: ["id","customer_id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "address": string | null,"created_at": string,"full_name": string | null,"id": string,"logo_url": string | null,"phone": string | null,"shop_name": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"created_at"?: string,"full_name"?: string | null,"id": string,"logo_url"?: string | null,"phone"?: string | null,"shop_name"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "address"?: string | null,"created_at"?: string,"full_name"?: string | null,"id"?: string,"logo_url"?: string | null,"phone"?: string | null,"shop_name"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"shop_settings": {
                  Row: {
                    "address": string | null,"created_at": string,"default_measurement_unit": string,"id": string,"logo_url": string | null,"owner_name": string | null,"phone": string | null,"shop_name": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"created_at"?: string,"default_measurement_unit"?: string,"id"?: string,"logo_url"?: string | null,"owner_name"?: string | null,"phone"?: string | null,"shop_name"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "address"?: string | null,"created_at"?: string,"default_measurement_unit"?: string,"id"?: string,"logo_url"?: string | null,"owner_name"?: string | null,"phone"?: string | null,"shop_name"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "customer_overview": {
                  Row: {
                    "address": string | null,"alternate_phone": string | null,"city": string | null,"created_at": string,"customer_number": number,"full_name": string,"id": string,"last_measurement_at": string | null,"last_visit_at": string | null,"measurement_count": number | null,"notes": string | null,"phone": string,"total_orders": number | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"measurement_overview": {
                  Row: {
                    "created_at": string,"custom_garment_name": string | null,"customer_id": string,"customer_name": string,"customer_number": number,"customer_phone": string,"garment_key": string | null,"garment_type": string,"id": string,"is_latest": boolean | null,"measurement_unit": string,"measurements": NonNullable<Json>,"notes": string | null,"updated_at": string,"user_id": string,"version_count": number | null,"version_number": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "measurement_records_customer_fk"
      columns: ["customer_id","user_id"]
isOneToOne: false
      referencedRelation: "customer_overview"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "measurement_records_customer_fk"
      columns: ["customer_id","user_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id","user_id"]
    }
                  ]
                },"order_overview": {
                  Row: {
                    "balance_due": number | null,"created_at": string,"custom_garment_name": string | null,"customer_id": string,"customer_name": string,"customer_number": number,"customer_phone": string,"delivered_at": string | null,"delivery_date": string,"fabric_description": string | null,"garment_type": string,"id": string,"measurement_record_id": string | null,"order_date": string,"order_number": number,"order_status": string,"paid_amount": number | null,"payment_status": string | null,"quantity": number,"special_instructions": string | null,"total_amount": number,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "orders_customer_fk"
      columns: ["customer_id","user_id"]
isOneToOne: false
      referencedRelation: "customer_overview"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "orders_customer_fk"
      columns: ["customer_id","user_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "orders_measurement_fk"
      columns: ["measurement_record_id","customer_id"]
isOneToOne: false
      referencedRelation: "measurement_overview"
      referencedColumns: ["id","customer_id"]
    },{
      foreignKeyName: "orders_measurement_fk"
      columns: ["measurement_record_id","customer_id"]
isOneToOne: false
      referencedRelation: "measurement_records"
      referencedColumns: ["id","customer_id"]
    }
                  ]
                }
          }
          Functions: {
            "create_order":
{ Args: { "p_advance_amount"?: number,"p_advance_method"?: string,"p_custom_garment_name"?: string,"p_customer_id": string,"p_delivery_date": string,"p_fabric_description"?: string,"p_garment_type": string,"p_measurement_record_id"?: string,"p_order_date": string,"p_order_status"?: string,"p_quantity": number,"p_special_instructions"?: string,"p_total_amount": number }; Returns: string
                           },
"dashboard_stats":
{ Args: { "p_today"?: string }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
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
            
          }
        }
} as const
