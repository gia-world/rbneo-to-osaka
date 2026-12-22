// Supabase MCP generate_typescript_types로 만든 DB 타입 (프로젝트 mtwlaxmnctlszheeqlto).
// 스키마를 바꾸면 다시 만든다. 생성 결과에서 null을 받는 함수 인자와 get_invite.closed_reason만 | null로 고쳤다.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.2";
  };
  public: {
    Tables: {
      app_settings: {
        Row: {
          achievement_start_week: number;
          class_name: string;
          id: number;
          read_only_from: string;
          updated_at: string;
        };
        Insert: {
          achievement_start_week?: number;
          class_name?: string;
          id?: number;
          read_only_from?: string;
          updated_at?: string;
        };
        Update: {
          achievement_start_week?: number;
          class_name?: string;
          id?: number;
          read_only_from?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      comments: {
        Row: {
          author_id: string;
          body: string;
          created_at: string;
          id: string;
          submission_id: string;
        };
        Insert: {
          author_id?: string;
          body: string;
          created_at?: string;
          id?: string;
          submission_id: string;
        };
        Update: {
          author_id?: string;
          body?: string;
          created_at?: string;
          id?: string;
          submission_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "comments_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "comments_submission_id_fkey";
            columns: ["submission_id"];
            isOneToOne: false;
            referencedRelation: "submissions";
            referencedColumns: ["id"];
          },
        ];
      };
      homework: {
        Row: {
          created_at: string;
          date: string;
          description: string;
          edited_at: string | null;
          id: string;
          kind: Database["public"]["Enums"]["homework_kind"];
          title: string;
          updated_at: string;
          week: number;
        };
        Insert: {
          created_at?: string;
          date: string;
          description?: string;
          edited_at?: string | null;
          id?: string;
          kind: Database["public"]["Enums"]["homework_kind"];
          title: string;
          updated_at?: string;
          week?: never;
        };
        Update: {
          created_at?: string;
          date?: string;
          description?: string;
          edited_at?: string | null;
          id?: string;
          kind?: Database["public"]["Enums"]["homework_kind"];
          title?: string;
          updated_at?: string;
          week?: never;
        };
        Relationships: [
          {
            foreignKeyName: "homework_week_fkey";
            columns: ["week"];
            isOneToOne: false;
            referencedRelation: "weeks";
            referencedColumns: ["week"];
          },
        ];
      };
      invites: {
        Row: {
          active: boolean;
          code: string;
          created_at: string;
          max_active: number | null;
          role: Database["public"]["Enums"]["app_role"];
        };
        Insert: {
          active?: boolean;
          code?: string;
          created_at?: string;
          max_active?: number | null;
          role: Database["public"]["Enums"]["app_role"];
        };
        Update: {
          active?: boolean;
          code?: string;
          created_at?: string;
          max_active?: number | null;
          role?: Database["public"]["Enums"]["app_role"];
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          color: number | null;
          id: string;
          joined_at: string;
          left_at: string | null;
          name: string;
          role: Database["public"]["Enums"]["app_role"];
          start_week: number;
          status: Database["public"]["Enums"]["member_status"];
        };
        Insert: {
          color?: number | null;
          id: string;
          joined_at?: string;
          left_at?: string | null;
          name: string;
          role: Database["public"]["Enums"]["app_role"];
          start_week?: number;
          status?: Database["public"]["Enums"]["member_status"];
        };
        Update: {
          color?: number | null;
          id?: string;
          joined_at?: string;
          left_at?: string | null;
          name?: string;
          role?: Database["public"]["Enums"]["app_role"];
          start_week?: number;
          status?: Database["public"]["Enums"]["member_status"];
        };
        Relationships: [];
      };
      submission_photos: {
        Row: {
          created_at: string;
          id: string;
          kind: Database["public"]["Enums"]["photo_kind"];
          path: string;
          position: number;
          submission_id: string;
          thumb_path: string | null;
        };
        Insert: {
          created_at?: string;
          id?: string;
          kind: Database["public"]["Enums"]["photo_kind"];
          path: string;
          position: number;
          submission_id: string;
          thumb_path?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["photo_kind"];
          path?: string;
          position?: number;
          submission_id?: string;
          thumb_path?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "submission_photos_submission_id_fkey";
            columns: ["submission_id"];
            isOneToOne: false;
            referencedRelation: "submissions";
            referencedColumns: ["id"];
          },
        ];
      };
      submissions: {
        Row: {
          coach_comment_seen_at: string | null;
          coach_seen_at: string | null;
          counts_as_required: boolean;
          created_at: string;
          distance_km: number | null;
          homework_id: string | null;
          id: string;
          memo: string;
          rpe: number | null;
          run_date: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          coach_comment_seen_at?: string | null;
          coach_seen_at?: string | null;
          counts_as_required?: boolean;
          created_at?: string;
          distance_km?: number | null;
          homework_id?: string | null;
          id?: string;
          memo?: string;
          rpe?: number | null;
          run_date: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          coach_comment_seen_at?: string | null;
          coach_seen_at?: string | null;
          counts_as_required?: boolean;
          created_at?: string;
          distance_km?: number | null;
          homework_id?: string | null;
          id?: string;
          memo?: string;
          rpe?: number | null;
          run_date?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "submissions_homework_id_fkey";
            columns: ["homework_id"];
            isOneToOne: false;
            referencedRelation: "homework";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "submissions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      weeks: {
        Row: {
          ends_on: string | null;
          goal: string;
          starts_on: string | null;
          updated_at: string;
          week: number;
        };
        Insert: {
          ends_on?: never;
          goal?: string;
          starts_on?: never;
          updated_at?: string;
          week: number;
        };
        Update: {
          ends_on?: never;
          goal?: string;
          starts_on?: never;
          updated_at?: string;
          week?: number;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      choose_color: { Args: { p_color: number }; Returns: undefined };
      delete_submission: { Args: { p_id: string }; Returns: string[] };
      get_invite: {
        Args: { p_code: string };
        Returns: {
          class_name: string;
          closed_reason: string | null;
          role: Database["public"]["Enums"]["app_role"];
        }[];
      };
      is_active_user: { Args: { p_id: string }; Returns: boolean };
      is_class_user: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_open: { Args: Record<PropertyKey, never>; Returns: boolean };
      join_class: {
        Args: { p_code: string; p_name: string };
        Returns: Database["public"]["Enums"]["app_role"];
      };
      join_approved: {
        Args: { p_name: string };
        Returns: Database["public"]["Enums"]["app_role"];
      };
      kst_today: { Args: Record<PropertyKey, never>; Returns: string };
      mark_coach_comments_seen: {
        Args: { p_submission_id: string };
        Returns: undefined;
      };
      mark_seen_by_coach: {
        Args: { p_submission_ids: string[] };
        Returns: undefined;
      };
      my_approval: {
        Args: Record<PropertyKey, never>;
        Returns: Database["public"]["Enums"]["app_role"];
      };
      my_role: {
        Args: Record<PropertyKey, never>;
        Returns: Database["public"]["Enums"]["app_role"];
      };
      save_submission: {
        Args: {
          p_distance_km: number | null;
          p_homework_id: string | null;
          p_id: string | null;
          p_memo: string;
          p_photos: Json;
          p_rpe: number | null;
          p_run_date: string;
        };
        Returns: {
          removed_paths: string[];
          submission_id: string;
        }[];
      };
      save_week: {
        Args: { p_days: Json; p_goal: string; p_week: number };
        Returns: undefined;
      };
      week_of: { Args: { d: string }; Returns: number };
    };
    Enums: {
      app_role: "member" | "coach" | "staff";
      homework_kind: "required" | "optional" | "rest" | "race";
      member_status: "active" | "left";
      photo_kind: "record" | "heart";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
