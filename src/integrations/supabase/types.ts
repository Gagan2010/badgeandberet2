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
      coin_transactions: {
        Row: {
          amount: number
          coins: number
          created_at: string
          id: string
          razorpay_order_id: string | null
          razorpay_payment_id: string | null
          status: string
          transaction_type: string
          user_id: string
        }
        Insert: {
          amount: number
          coins: number
          created_at?: string
          id?: string
          razorpay_order_id?: string | null
          razorpay_payment_id?: string | null
          status?: string
          transaction_type?: string
          user_id: string
        }
        Update: {
          amount?: number
          coins?: number
          created_at?: string
          id?: string
          razorpay_order_id?: string | null
          razorpay_payment_id?: string | null
          status?: string
          transaction_type?: string
          user_id?: string
        }
        Relationships: []
      }
      evaluations: {
        Row: {
          analytical_skills: number | null
          communication: number | null
          created_at: string | null
          decision_making: number | null
          evaluated_at: string | null
          evaluator_id: string | null
          feedback: string | null
          id: string
          leadership: number | null
          result_file_url: string | null
          score: number | null
          test_id: string
        }
        Insert: {
          analytical_skills?: number | null
          communication?: number | null
          created_at?: string | null
          decision_making?: number | null
          evaluated_at?: string | null
          evaluator_id?: string | null
          feedback?: string | null
          id?: string
          leadership?: number | null
          result_file_url?: string | null
          score?: number | null
          test_id: string
        }
        Update: {
          analytical_skills?: number | null
          communication?: number | null
          created_at?: string | null
          decision_making?: number | null
          evaluated_at?: string | null
          evaluator_id?: string | null
          feedback?: string | null
          id?: string
          leadership?: number | null
          result_file_url?: string | null
          score?: number | null
          test_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "evaluations_test_id_fkey"
            columns: ["test_id"]
            isOneToOne: false
            referencedRelation: "tests"
            referencedColumns: ["id"]
          },
        ]
      }
      faqs: {
        Row: {
          answer: string
          category: string
          created_at: string
          id: string
          is_active: boolean
          order_index: number
          question: string
          updated_at: string
        }
        Insert: {
          answer: string
          category: string
          created_at?: string
          id?: string
          is_active?: boolean
          order_index?: number
          question: string
          updated_at?: string
        }
        Update: {
          answer?: string
          category?: string
          created_at?: string
          id?: string
          is_active?: boolean
          order_index?: number
          question?: string
          updated_at?: string
        }
        Relationships: []
      }
      journals: {
        Row: {
          content: string
          created_at: string
          id: string
          mood: string | null
          title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          mood?: string | null
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          mood?: string | null
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      mentorship_requests: {
        Row: {
          availability: string | null
          budget_range: string | null
          candidate_id: string
          created_at: string
          current_preparation_stage: string
          email: string
          exam_target: string
          full_name: string
          goals: string | null
          id: string
          message: string | null
          phone: string | null
          preferred_mentor_type: string | null
          specific_subjects: string[] | null
          status: string
          updated_at: string
        }
        Insert: {
          availability?: string | null
          budget_range?: string | null
          candidate_id: string
          created_at?: string
          current_preparation_stage: string
          email: string
          exam_target: string
          full_name: string
          goals?: string | null
          id?: string
          message?: string | null
          phone?: string | null
          preferred_mentor_type?: string | null
          specific_subjects?: string[] | null
          status?: string
          updated_at?: string
        }
        Update: {
          availability?: string | null
          budget_range?: string | null
          candidate_id?: string
          created_at?: string
          current_preparation_stage?: string
          email?: string
          exam_target?: string
          full_name?: string
          goals?: string | null
          id?: string
          message?: string | null
          phone?: string | null
          preferred_mentor_type?: string | null
          specific_subjects?: string[] | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          admin_id: string | null
          created_at: string | null
          id: string
          is_read: boolean | null
          message: string
          title: string
          type: string | null
        }
        Insert: {
          admin_id?: string | null
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          message: string
          title: string
          type?: string | null
        }
        Update: {
          admin_id?: string | null
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          message?: string
          title?: string
          type?: string | null
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          created_at: string | null
          currency: string | null
          id: string
          razorpay_order_id: string | null
          razorpay_payment_id: string | null
          razorpay_signature: string | null
          status: Database["public"]["Enums"]["payment_status"] | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string | null
          currency?: string | null
          id?: string
          razorpay_order_id?: string | null
          razorpay_payment_id?: string | null
          razorpay_signature?: string | null
          status?: Database["public"]["Enums"]["payment_status"] | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          currency?: string | null
          id?: string
          razorpay_order_id?: string | null
          razorpay_payment_id?: string | null
          razorpay_signature?: string | null
          status?: Database["public"]["Enums"]["payment_status"] | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      piq_data: {
        Row: {
          academic_achievements: string | null
          clubs_societies: string | null
          created_at: string
          date_of_birth: string | null
          favorite_books: string | null
          five_year_goals: string | null
          full_name: string | null
          gender: string | null
          graduation_degree: string | null
          graduation_percentage: string | null
          hobbies: string | null
          id: string
          internships: string | null
          leadership_positions: string | null
          nationality: string | null
          ncc_nss: string | null
          other_achievements: string | null
          role_model: string | null
          sports_achievements: string | null
          sports_games: string | null
          strengths: string | null
          tenth_percentage: string | null
          twelfth_percentage: string | null
          updated_at: string
          user_id: string
          weaknesses: string | null
          why_armed_forces: string | null
          work_experience: string | null
        }
        Insert: {
          academic_achievements?: string | null
          clubs_societies?: string | null
          created_at?: string
          date_of_birth?: string | null
          favorite_books?: string | null
          five_year_goals?: string | null
          full_name?: string | null
          gender?: string | null
          graduation_degree?: string | null
          graduation_percentage?: string | null
          hobbies?: string | null
          id?: string
          internships?: string | null
          leadership_positions?: string | null
          nationality?: string | null
          ncc_nss?: string | null
          other_achievements?: string | null
          role_model?: string | null
          sports_achievements?: string | null
          sports_games?: string | null
          strengths?: string | null
          tenth_percentage?: string | null
          twelfth_percentage?: string | null
          updated_at?: string
          user_id: string
          weaknesses?: string | null
          why_armed_forces?: string | null
          work_experience?: string | null
        }
        Update: {
          academic_achievements?: string | null
          clubs_societies?: string | null
          created_at?: string
          date_of_birth?: string | null
          favorite_books?: string | null
          five_year_goals?: string | null
          full_name?: string | null
          gender?: string | null
          graduation_degree?: string | null
          graduation_percentage?: string | null
          hobbies?: string | null
          id?: string
          internships?: string | null
          leadership_positions?: string | null
          nationality?: string | null
          ncc_nss?: string | null
          other_achievements?: string | null
          role_model?: string | null
          sports_achievements?: string | null
          sports_games?: string | null
          strengths?: string | null
          tenth_percentage?: string | null
          twelfth_percentage?: string | null
          updated_at?: string
          user_id?: string
          weaknesses?: string | null
          why_armed_forces?: string | null
          work_experience?: string | null
        }
        Relationships: []
      }
      posts: {
        Row: {
          created_at: string
          description: string
          id: string
          reply_count: number
          tags: string[] | null
          title: string
          updated_at: string
          user_id: string
          vote_score: number
        }
        Insert: {
          created_at?: string
          description: string
          id?: string
          reply_count?: number
          tags?: string[] | null
          title: string
          updated_at?: string
          user_id: string
          vote_score?: number
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          reply_count?: number
          tags?: string[] | null
          title?: string
          updated_at?: string
          user_id?: string
          vote_score?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          email: string | null
          free_tests_used: number | null
          full_name: string | null
          id: string
          is_active: boolean | null
          is_available: boolean | null
          is_premium: boolean | null
          last_assigned_at: string | null
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string | null
          user_id: string
          wallet_balance: number
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          free_tests_used?: number | null
          full_name?: string | null
          id?: string
          is_active?: boolean | null
          is_available?: boolean | null
          is_premium?: boolean | null
          last_assigned_at?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string | null
          user_id: string
          wallet_balance?: number
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          email?: string | null
          free_tests_used?: number | null
          full_name?: string | null
          id?: string
          is_active?: boolean | null
          is_available?: boolean | null
          is_premium?: boolean | null
          last_assigned_at?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string | null
          user_id?: string
          wallet_balance?: number
        }
        Relationships: []
      }
      replies: {
        Row: {
          attachment_url: string | null
          content: string
          created_at: string
          id: string
          parent_reply_id: string | null
          post_id: string
          updated_at: string
          user_id: string
          vote_score: number
        }
        Insert: {
          attachment_url?: string | null
          content: string
          created_at?: string
          id?: string
          parent_reply_id?: string | null
          post_id: string
          updated_at?: string
          user_id: string
          vote_score?: number
        }
        Update: {
          attachment_url?: string | null
          content?: string
          created_at?: string
          id?: string
          parent_reply_id?: string | null
          post_id?: string
          updated_at?: string
          user_id?: string
          vote_score?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_replies_post_id"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      site_settings: {
        Row: {
          created_at: string
          description: string | null
          id: string
          key: string
          updated_at: string
          value: boolean
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          key: string
          updated_at?: string
          value?: boolean
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          key?: string
          updated_at?: string
          value?: boolean
        }
        Relationships: []
      }
      support_tickets: {
        Row: {
          assigned_to: string | null
          category: string
          created_at: string
          description: string
          id: string
          priority: string
          resolution: string | null
          resolved_at: string | null
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          assigned_to?: string | null
          category: string
          created_at?: string
          description: string
          id?: string
          priority?: string
          resolution?: string | null
          resolved_at?: string | null
          status?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          assigned_to?: string | null
          category?: string
          created_at?: string
          description?: string
          id?: string
          priority?: string
          resolution?: string | null
          resolved_at?: string | null
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      test_categories: {
        Row: {
          category: Database["public"]["Enums"]["test_category_type"]
          created_at: string | null
          description: string | null
          duration_minutes: number | null
          id: string
          instructions: string | null
          is_active: boolean | null
          name: string
          token_price: number
          updated_at: string | null
          video_url: string | null
        }
        Insert: {
          category: Database["public"]["Enums"]["test_category_type"]
          created_at?: string | null
          description?: string | null
          duration_minutes?: number | null
          id?: string
          instructions?: string | null
          is_active?: boolean | null
          name: string
          token_price?: number
          updated_at?: string | null
          video_url?: string | null
        }
        Update: {
          category?: Database["public"]["Enums"]["test_category_type"]
          created_at?: string | null
          description?: string | null
          duration_minutes?: number | null
          id?: string
          instructions?: string | null
          is_active?: boolean | null
          name?: string
          token_price?: number
          updated_at?: string | null
          video_url?: string | null
        }
        Relationships: []
      }
      test_library: {
        Row: {
          category_id: string
          created_at: string | null
          description: string | null
          difficulty_level: string
          duration_minutes: number | null
          id: string
          instructions: string | null
          is_active: boolean | null
          order_index: number | null
          text_content: string | null
          title: string
          updated_at: string | null
          video_url: string | null
        }
        Insert: {
          category_id: string
          created_at?: string | null
          description?: string | null
          difficulty_level: string
          duration_minutes?: number | null
          id?: string
          instructions?: string | null
          is_active?: boolean | null
          order_index?: number | null
          text_content?: string | null
          title: string
          updated_at?: string | null
          video_url?: string | null
        }
        Update: {
          category_id?: string
          created_at?: string | null
          description?: string | null
          difficulty_level?: string
          duration_minutes?: number | null
          id?: string
          instructions?: string | null
          is_active?: boolean | null
          order_index?: number | null
          text_content?: string | null
          title?: string
          updated_at?: string | null
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "test_library_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "test_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      test_responses: {
        Row: {
          created_at: string | null
          file_type: string | null
          file_url: string
          id: string
          self_assessment_improve: string | null
          self_assessment_positive: string | null
          submitted_at: string | null
          test_id: string
        }
        Insert: {
          created_at?: string | null
          file_type?: string | null
          file_url: string
          id?: string
          self_assessment_improve?: string | null
          self_assessment_positive?: string | null
          submitted_at?: string | null
          test_id: string
        }
        Update: {
          created_at?: string | null
          file_type?: string | null
          file_url?: string
          id?: string
          self_assessment_improve?: string | null
          self_assessment_positive?: string | null
          submitted_at?: string | null
          test_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "test_responses_test_id_fkey"
            columns: ["test_id"]
            isOneToOne: false
            referencedRelation: "tests"
            referencedColumns: ["id"]
          },
        ]
      }
      test_unlocks: {
        Row: {
          coins_spent: number
          has_uploaded: boolean
          id: string
          payment_id: string | null
          test_type: string
          unlocked_at: string
          user_id: string
        }
        Insert: {
          coins_spent?: number
          has_uploaded?: boolean
          id?: string
          payment_id?: string | null
          test_type: string
          unlocked_at?: string
          user_id: string
        }
        Update: {
          coins_spent?: number
          has_uploaded?: boolean
          id?: string
          payment_id?: string | null
          test_type?: string
          unlocked_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "test_unlocks_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      tests: {
        Row: {
          assigned_at: string | null
          assigned_teacher_id: string | null
          candidate_id: string
          category_id: string
          created_at: string | null
          id: string
          status: Database["public"]["Enums"]["test_status"] | null
          submitted_at: string | null
          test_library_id: string | null
          updated_at: string | null
        }
        Insert: {
          assigned_at?: string | null
          assigned_teacher_id?: string | null
          candidate_id: string
          category_id: string
          created_at?: string | null
          id?: string
          status?: Database["public"]["Enums"]["test_status"] | null
          submitted_at?: string | null
          test_library_id?: string | null
          updated_at?: string | null
        }
        Update: {
          assigned_at?: string | null
          assigned_teacher_id?: string | null
          candidate_id?: string
          category_id?: string
          created_at?: string | null
          id?: string
          status?: Database["public"]["Enums"]["test_status"] | null
          submitted_at?: string | null
          test_library_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tests_assigned_teacher_id_fkey"
            columns: ["assigned_teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "tests_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "test_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tests_test_library_id_fkey"
            columns: ["test_library_id"]
            isOneToOne: false
            referencedRelation: "test_library"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["user_role"]
          user_id?: string
        }
        Relationships: []
      }
      votes: {
        Row: {
          created_at: string
          id: string
          post_id: string | null
          reply_id: string | null
          updated_at: string
          user_id: string
          vote_type: number
        }
        Insert: {
          created_at?: string
          id?: string
          post_id?: string | null
          reply_id?: string | null
          updated_at?: string
          user_id: string
          vote_type: number
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string | null
          reply_id?: string | null
          updated_at?: string
          user_id?: string
          vote_type?: number
        }
        Relationships: []
      }
      wat_tests: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          name: string
          time_per_word_seconds: number
          updated_at: string
          word_count: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          time_per_word_seconds?: number
          updated_at?: string
          word_count?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          time_per_word_seconds?: number
          updated_at?: string
          word_count?: number
        }
        Relationships: []
      }
      wat_words: {
        Row: {
          created_at: string
          id: string
          order_index: number
          test_id: string
          word: string
        }
        Insert: {
          created_at?: string
          id?: string
          order_index?: number
          test_id: string
          word: string
        }
        Update: {
          created_at?: string
          id?: string
          order_index?: number
          test_id?: string
          word?: string
        }
        Relationships: [
          {
            foreignKeyName: "wat_words_test_id_fkey"
            columns: ["test_id"]
            isOneToOne: false
            referencedRelation: "wat_tests"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_coins_atomic: {
        Args: { p_amount: number; p_transaction_id: string; p_user_id: string }
        Returns: {
          error_message: string
          new_balance: number
          success: boolean
        }[]
      }
      check_email_exists: { Args: { check_email: string }; Returns: boolean }
      deduct_coins_for_test: {
        Args: {
          p_amount: number
          p_category_id: string
          p_test_library_id: string
          p_user_id: string
        }
        Returns: {
          error_message: string
          new_balance: number
          success: boolean
        }[]
      }
      deduct_coins_for_unlock: {
        Args: { p_amount: number; p_test_type: string; p_user_id: string }
        Returns: {
          error_message: string
          new_balance: number
          success: boolean
        }[]
      }
      get_next_teacher: { Args: never; Returns: string }
      get_user_role: {
        Args: { user_id: string }
        Returns: Database["public"]["Enums"]["user_role"]
      }
    }
    Enums: {
      payment_status: "pending" | "completed" | "failed" | "refunded"
      test_category_type:
        | "psychology"
        | "gto"
        | "interview"
        | "lecturette"
        | "planning"
        | "group_discussion"
        | "ppdt"
        | "srt"
      test_status: "pending" | "submitted" | "evaluated" | "completed"
      user_role: "admin" | "teacher" | "candidate"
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
      payment_status: ["pending", "completed", "failed", "refunded"],
      test_category_type: [
        "psychology",
        "gto",
        "interview",
        "lecturette",
        "planning",
        "group_discussion",
        "ppdt",
        "srt",
      ],
      test_status: ["pending", "submitted", "evaluated", "completed"],
      user_role: ["admin", "teacher", "candidate"],
    },
  },
} as const
