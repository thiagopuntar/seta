export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      athletes: {
        Row: {
          comments: string;
          created_at: string;
          id: string;
          name: string;
          owner_id: string;
          updated_at: string;
        };
        Insert: {
          comments?: string;
          created_at?: string;
          id?: string;
          name: string;
          owner_id?: string;
          updated_at?: string;
        };
        Update: {
          comments?: string;
          created_at?: string;
          id?: string;
          name?: string;
          owner_id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      training_types: {
        Row: { comments: string; created_at: string; id: string; name: string; owner_id: string; updated_at: string };
        Insert: { comments?: string; created_at?: string; id?: string; name: string; owner_id?: string; updated_at?: string };
        Update: { comments?: string; created_at?: string; id?: string; name?: string; owner_id?: string; updated_at?: string };
        Relationships: [];
      };
      training_sessions: {
        Row: { id: string; athlete_id: string; training_type_id: string; training_date: string; period: string; planned_arrows: number; completed_arrows: number | null; completed_at: string | null; created_at: string; updated_at: string };
        Insert: { id?: string; athlete_id: string; training_type_id: string; training_date: string; period: string; planned_arrows: number; completed_arrows?: number | null; completed_at?: string | null; created_at?: string; updated_at?: string };
        Update: { completed_arrows?: number | null; completed_at?: string | null; planned_arrows?: number; period?: string; training_date?: string; training_type_id?: string };
        Relationships: [];
      };
      athlete_weeks: {
        Row: {
          arrows_volume: number;
          athlete_id: string;
          created_at: string;
          end_date: string;
          id: string;
          start_date: string;
          updated_at: string;
          week_number: number;
        };
        Insert: {
          arrows_volume?: number;
          athlete_id: string;
          created_at?: string;
          end_date: string;
          id?: string;
          start_date: string;
          updated_at?: string;
          week_number: number;
        };
        Update: {
          arrows_volume?: number;
          athlete_id?: string;
          created_at?: string;
          end_date?: string;
          id?: string;
          start_date?: string;
          updated_at?: string;
          week_number?: number;
        };
        Relationships: [
          {
            foreignKeyName: "athlete_weeks_athlete_id_fkey";
            columns: ["athlete_id"];
            isOneToOne: false;
            referencedRelation: "athletes";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
