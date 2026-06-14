export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          username: string
          avatar_emoji: string
          bio: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          username: string
          avatar_emoji?: string
          bio?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>
      }
      categories: {
        Row: {
          id: string
          name: string
          icon: string
          color: string
          description: string | null
          sort_order: number
        }
        Insert: Database['public']['Tables']['categories']['Row']
        Update: Partial<Database['public']['Tables']['categories']['Row']>
      }
      tasks: {
        Row: {
          id: string
          user_id: string | null
          category_id: string
          name: string
          description: string | null
          base_xp: number
          difficulty_curve: Json
          unit: string | null
          base_requirement: number | null
          is_default: boolean
          is_active: boolean
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['tasks']['Row'], 'id' | 'created_at'> & { id?: string; created_at?: string }
        Update: Partial<Database['public']['Tables']['tasks']['Insert']>
      }
      user_tasks: {
        Row: {
          id: string
          user_id: string
          task_id: string
          is_enabled: boolean
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['user_tasks']['Row'], 'id' | 'created_at'> & { id?: string; created_at?: string }
        Update: Partial<Database['public']['Tables']['user_tasks']['Insert']>
      }
      user_category_stats: {
        Row: {
          id: string
          user_id: string
          category_id: string
          current_xp: number
          level: number
          total_xp_earned: number
          streak_days: number
          last_activity_date: string | null
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['user_category_stats']['Row'], 'id' | 'updated_at'> & { id?: string; updated_at?: string }
        Update: Partial<Database['public']['Tables']['user_category_stats']['Insert']>
      }
      task_completions: {
        Row: {
          id: string
          user_id: string
          task_id: string
          completed_at: string
          xp_gained: number
          streak_multiplier: number
          actual_value: number | null
          notes: string | null
        }
        Insert: Omit<Database['public']['Tables']['task_completions']['Row'], 'id' | 'completed_at'> & { id?: string; completed_at?: string }
        Update: Partial<Database['public']['Tables']['task_completions']['Insert']>
      }
      xp_transactions: {
        Row: {
          id: string
          user_id: string
          category_id: string
          amount: number
          reason: string
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['xp_transactions']['Row'], 'id' | 'created_at'> & { id?: string; created_at?: string }
        Update: Partial<Database['public']['Tables']['xp_transactions']['Insert']>
      }
      ai_insights: {
        Row: {
          id: string
          user_id: string
          content: string
          insight_type: string
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['ai_insights']['Row'], 'id' | 'created_at'> & { id?: string; created_at?: string }
        Update: Partial<Database['public']['Tables']['ai_insights']['Insert']>
      }
    }
  }
}
