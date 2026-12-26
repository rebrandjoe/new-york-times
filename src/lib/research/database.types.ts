/** Target types for mmwa-research-desk-dev after
 * supabase/migrations/20261226140000_research_desk_normalized.sql.
 * That migration has not been applied. Do not query these tables yet.
 * Do not use these types with the live website Supabase client.
 * medical_risk is jsonb. version is integer. Neither type is changed. */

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
      research_sessions: RowTable<{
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
      }>;
      research_sources: RowTable<{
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
      research_passages: RowTable<{
        id: string;
        session_id: string;
        source_id: string;
        owner_id: string;
        body: string;
        locator: string | null;
        created_at: string;
      }>;
      research_claims: RowTable<{
        id: string;
        session_id: string;
        owner_id: string;
        statement: string;
        position: number;
        created_at: string;
      }>;
      claim_assessments: RowTable<{
        id: string;
        session_id: string;
        claim_id: string;
        owner_id: string;
        status:
          | "supported"
          | "partially_supported"
          | "contradicted"
          | "unverified"
          | "outdated"
          | "requires_human_confirmation";
        rationale: string;
        created_at: string;
      }>;
      claim_assessment_passages: RowTable<{
        assessment_id: string;
        passage_id: string;
        session_id: string;
      }>;
      research_reports: RowTable<{
        id: string;
        session_id: string;
        owner_id: string;
        summary: string;
        created_at: string;
      }>;
      research_report_items: RowTable<{
        id: string;
        report_id: string;
        session_id: string;
        kind: "finding" | "question";
        body: string;
        position: number;
      }>;
      research_drafts: RowTable<{
        id: string;
        session_id: string;
        owner_id: string;
        body_markdown: string;
        seo_title: string | null;
        seo_description: string | null;
        created_at: string;
        updated_at: string;
      }>;
      research_draft_headlines: RowTable<{
        id: string;
        draft_id: string;
        session_id: string;
        text: string;
        rationale: string;
        position: number;
      }>;
      editorial_tasks: RowTable<{
        id: string;
        session_id: string | null;
        owner_id: string;
        kind: "follow_up" | "interview" | "confirmation" | "update" | "other";
        description: string;
        status: "open" | "done";
        created_at: string;
        updated_at: string;
      }>;
      editorial_style_profiles: RowTable<{
        id: string;
        owner_id: string;
        audience: string;
        principles: string;
        created_at: string;
        updated_at: string;
      }>;
      editorial_memory: RowTable<{
        id: string;
        session_id: string | null;
        owner_id: string;
        topic: string;
        note: string;
        created_at: string;
      }>;
      seo_observations: RowTable<{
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
    };
  };
};

type RowTable<Row> = {
  Row: Row;
  Insert: Partial<Row>;
  Update: Partial<Row>;
};
