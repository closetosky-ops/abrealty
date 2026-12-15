CREATE TABLE event_interest (
  event_slug text NOT NULL,
  email text NOT NULL,
  name text NOT NULL,
  locale text NOT NULL CHECK (locale IN ('en', 'uk')),
  requested_at text NOT NULL,
  PRIMARY KEY (event_slug, email)
);

CREATE INDEX event_interest_recent_idx ON event_interest (event_slug, requested_at DESC, email);
