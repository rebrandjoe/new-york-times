-- MMWA Research Desk schema — DEVELOPMENT Supabase only.
-- Do NOT apply to production without explicit approval.
-- Isolated research_* tables; does not alter CMS article tables.

CREATE TABLE IF NOT EXISTS research_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_email text NOT NULL,
  title text NOT NULL,
  topic text,
  seed_url text,
  status text NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'investigating', 'report_ready', 'archived')),
  report jsonb,
  draft jsonb,
  steps jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS research_sessions_owner_updated_idx
  ON research_sessions (owner_email, updated_at DESC);

CREATE TABLE IF NOT EXISTS research_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES research_sessions(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'other'
    CHECK (kind IN ('mmwa_article', 'official', 'peer_reviewed', 'news', 'document', 'other')),
  title text NOT NULL,
  url text,
  institution text,
  author text,
  published_at text,
  retrieved_at timestamptz NOT NULL DEFAULT now(),
  excerpt text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS research_sources_session_idx ON research_sources (session_id);

CREATE TABLE IF NOT EXISTS research_evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES research_sessions(id) ON DELETE CASCADE,
  source_id uuid REFERENCES research_sources(id) ON DELETE SET NULL,
  claim text NOT NULL,
  passage text NOT NULL,
  verification text NOT NULL DEFAULT 'claim_needs_confirmation'
    CHECK (verification IN (
      'verified',
      'official_statement',
      'claim_needs_confirmation',
      'conflicting',
      'insufficient'
    )),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS research_evidence_session_idx ON research_evidence (session_id);

ALTER TABLE research_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE research_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE research_evidence ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS research_sessions_owner_all ON research_sessions;
CREATE POLICY research_sessions_owner_all ON research_sessions
  FOR ALL
  USING (owner_email = (auth.jwt() ->> 'email'))
  WITH CHECK (owner_email = (auth.jwt() ->> 'email'));

DROP POLICY IF EXISTS research_sources_owner_all ON research_sources;
CREATE POLICY research_sources_owner_all ON research_sources
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM research_sessions s
      WHERE s.id = research_sources.session_id
        AND s.owner_email = (auth.jwt() ->> 'email')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM research_sessions s
      WHERE s.id = research_sources.session_id
        AND s.owner_email = (auth.jwt() ->> 'email')
    )
  );

DROP POLICY IF EXISTS research_evidence_owner_all ON research_evidence;
CREATE POLICY research_evidence_owner_all ON research_evidence
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM research_sessions s
      WHERE s.id = research_evidence.session_id
        AND s.owner_email = (auth.jwt() ->> 'email')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM research_sessions s
      WHERE s.id = research_evidence.session_id
        AND s.owner_email = (auth.jwt() ->> 'email')
    )
  );
