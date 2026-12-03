CREATE TABLE site_entries (
  kind text NOT NULL,
  slug text NOT NULL,
  status text NOT NULL,
  content text NOT NULL,
  revision integer NOT NULL DEFAULT 1,
  cover_key text,
  created_at text NOT NULL,
  updated_at text NOT NULL,
  published_at text,
  PRIMARY KEY (kind, slug)
);

CREATE INDEX site_entries_cover_idx ON site_entries (cover_key) WHERE cover_key IS NOT NULL;

CREATE TABLE guide_requests (
  guide text NOT NULL,
  email text NOT NULL,
  requested_at text NOT NULL,
  PRIMARY KEY (guide, email)
);

CREATE INDEX guide_requests_recent_idx ON guide_requests (requested_at);
