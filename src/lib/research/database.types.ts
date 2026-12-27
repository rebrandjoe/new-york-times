/** Types for mmwa-research-desk-dev after
 * supabase/migrations/20261226140000_research_desk_normalized.sql.
 * medical_risk is jsonb. version is integer.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ResearchDatabase = {
  public: {
    Tables: {
      research_sessions: {
        Row: {
          id: string;
          created_at: string;
          updated_at: string;
          version: number;
          owner_email: string;
          owner_id: string;
          title: string;
          topic: string | null;
          seed_url: string | null;
          status: "open" | "investigating" | "report_ready" | "archived";
          medical_risk: Json | null;
        };
        Insert: {
          id?: string;
          created_at?: string;
          updated_at?: string;
          version?: number;
          owner_email?: string;
          owner_id?: string;
          title: string;
          topic?: string | null;
          seed_url?: string | null;
          status?: "open" | "investigating" | "report_ready" | "archived";
          medical_risk?: Json | null;
        };
        Update: {
          id?: string;
          created_at?: string;
          updated_at?: string;
          version?: number;
          owner_email?: string;
          owner_id?: string;
          title?: string;
          topic?: string | null;
          seed_url?: string | null;
          status?: "open" | "investigating" | "report_ready" | "archived";
          medical_risk?: Json | null;
        };
        Relationships: [];
      };
      research_sources: {
        Row: {
          id: string;
          session_id: string;
          owner_id: string;
          kind: "mmwa_article" | "official" | "peer_reviewed" | "news" | "document" | "other";
          source_tier: "primary" | "secondary";
          title: string;
          url: string | null;
          institution: string | null;
          author: string | null;
          published_at: string | null;
          retrieved_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          owner_id?: string;
          kind: "mmwa_article" | "official" | "peer_reviewed" | "news" | "document" | "other";
          source_tier: "primary" | "secondary";
          title: string;
          url?: string | null;
          institution?: string | null;
          author?: string | null;
          published_at?: string | null;
          retrieved_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<{
          id: string;
          session_id: string;
          owner_id: string;
          kind: "mmwa_article" | "official" | "peer_reviewed" | "news" | "document" | "other";
          source_tier: "primary" | "secondary";
          title: string;
          url: string | null;
          institution: string | null;
          author: string | null;
          published_at: string | null;
          retrieved_at: string;
          created_at: string;
          updated_at: string;
        }>;
        Relationships: [];
      };
      research_passages: {
        Row: {
          id: string;
          session_id: string;
          source_id: string;
          owner_id: string;
          body: string;
          locator: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          source_id: string;
          owner_id?: string;
          body: string;
          locator?: string | null;
          created_at?: string;
        };
        Update: Partial<{
          id: string;
          session_id: string;
          source_id: string;
          owner_id: string;
          body: string;
          locator: string | null;
          created_at: string;
        }>;
        Relationships: [];
      };
      research_claims: {
        Row: {
          id: string;
          session_id: string;
          owner_id: string;
          statement: string;
          position: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          owner_id?: string;
          statement: string;
          position?: number;
          created_at?: string;
        };
        Update: Partial<{
          id: string;
          session_id: string;
          owner_id: string;
          statement: string;
          position: number;
          created_at: string;
        }>;
        Relationships: [];
      };
      claim_assessments: {
        Row: {
          id: string;
          session_id: string;
          claim_id: string;
          owner_id: string;
          status: "supported" | "partially_supported" | "contradicted" | "unverified" | "outdated" | "requires_human_confirmation";
          rationale: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          claim_id: string;
          owner_id?: string;
          status: "supported" | "partially_supported" | "contradicted" | "unverified" | "outdated" | "requires_human_confirmation";
          rationale: string;
          created_at?: string;
        };
        Update: Partial<{
          id: string;
          session_id: string;
          claim_id: string;
          owner_id: string;
          status: "supported" | "partially_supported" | "contradicted" | "unverified" | "outdated" | "requires_human_confirmation";
          rationale: string;
          created_at: string;
        }>;
        Relationships: [];
      };
      claim_assessment_passages: {
        Row: {
          assessment_id: string;
          passage_id: string;
          session_id: string;
        };
        Insert: {
          assessment_id: string;
          passage_id: string;
          session_id: string;
        };
        Update: Partial<{
          assessment_id: string;
          passage_id: string;
          session_id: string;
        }>;
        Relationships: [];
      };
      research_reports: {
        Row: {
          id: string;
          session_id: string;
          owner_id: string;
          summary: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          owner_id?: string;
          summary: string;
          created_at?: string;
        };
        Update: Partial<{
          id: string;
          session_id: string;
          owner_id: string;
          summary: string;
          created_at: string;
        }>;
        Relationships: [];
      };
      research_report_items: {
        Row: {
          id: string;
          report_id: string;
          session_id: string;
          kind: "finding" | "question";
          body: string;
          position: number;
        };
        Insert: {
          id?: string;
          report_id: string;
          session_id: string;
          kind: "finding" | "question";
          body: string;
          position?: number;
        };
        Update: Partial<{
          id: string;
          report_id: string;
          session_id: string;
          kind: "finding" | "question";
          body: string;
          position: number;
        }>;
        Relationships: [];
      };
      research_drafts: {
        Row: {
          id: string;
          session_id: string;
          owner_id: string;
          body_markdown: string;
          seo_title: string | null;
          seo_description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          owner_id?: string;
          body_markdown: string;
          seo_title?: string | null;
          seo_description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<{
          id: string;
          session_id: string;
          owner_id: string;
          body_markdown: string;
          seo_title: string | null;
          seo_description: string | null;
          created_at: string;
          updated_at: string;
        }>;
        Relationships: [];
      };
      research_draft_headlines: {
        Row: {
          id: string;
          draft_id: string;
          session_id: string;
          text: string;
          rationale: string;
          position: number;
        };
        Insert: {
          id?: string;
          draft_id: string;
          session_id: string;
          text: string;
          rationale: string;
          position?: number;
        };
        Update: Partial<{
          id: string;
          draft_id: string;
          session_id: string;
          text: string;
          rationale: string;
          position: number;
        }>;
        Relationships: [];
      };
      editorial_tasks: {
        Row: {
          id: string;
          session_id: string | null;
          owner_id: string;
          kind: "follow_up" | "interview" | "confirmation" | "update" | "other";
          description: string;
          status: "open" | "done";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          session_id?: string | null;
          owner_id?: string;
          kind: "follow_up" | "interview" | "confirmation" | "update" | "other";
          description: string;
          status?: "open" | "done";
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<{
          id: string;
          session_id: string | null;
          owner_id: string;
          kind: "follow_up" | "interview" | "confirmation" | "update" | "other";
          description: string;
          status: "open" | "done";
          created_at: string;
          updated_at: string;
        }>;
        Relationships: [];
      };
      editorial_style_profiles: {
        Row: {
          id: string;
          owner_id: string;
          audience: string;
          principles: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_id?: string;
          audience: string;
          principles: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<{
          id: string;
          owner_id: string;
          audience: string;
          principles: string;
          created_at: string;
          updated_at: string;
        }>;
        Relationships: [];
      };
      editorial_memory: {
        Row: {
          id: string;
          session_id: string | null;
          owner_id: string;
          topic: string;
          note: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id?: string | null;
          owner_id?: string;
          topic: string;
          note: string;
          created_at?: string;
        };
        Update: Partial<{
          id: string;
          session_id: string | null;
          owner_id: string;
          topic: string;
          note: string;
          created_at: string;
        }>;
        Relationships: [];
      };
      seo_observations: {
        Row: {
          id: string;
          session_id: string | null;
          owner_id: string;
          provider: string;
          subject: string;
          retrieved_at: string;
          measured: Json | null;
          recommendation: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id?: string | null;
          owner_id?: string;
          provider: string;
          subject: string;
          retrieved_at?: string;
          measured?: Json | null;
          recommendation?: string | null;
          created_at?: string;
        };
        Update: Partial<{
          id: string;
          session_id: string | null;
          owner_id: string;
          provider: string;
          subject: string;
          retrieved_at: string;
          measured: Json | null;
          recommendation: string | null;
          created_at: string;
        }>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
