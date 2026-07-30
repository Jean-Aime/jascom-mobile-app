/*
# JACOM CONNECT — Full-text search indexes (Migration 0021)

Adds GIN indexes on tsvector expressions for the four main searchable tables.
Queries can now use @@ to_tsquery() instead of ILIKE, which is significantly
faster at scale.

  jobs      → title + description
  services  → title + description
  profiles  → full_name + bio + professional_title
  companies → name + description + industry
*/

-- jobs
CREATE INDEX IF NOT EXISTS idx_jobs_fts
  ON jobs USING GIN (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(description, ''))
  );

-- services
CREATE INDEX IF NOT EXISTS idx_services_fts
  ON services USING GIN (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(description, ''))
  );

-- profiles
CREATE INDEX IF NOT EXISTS idx_profiles_fts
  ON profiles USING GIN (
    to_tsvector('english',
      coalesce(full_name, '') || ' ' ||
      coalesce(bio, '') || ' ' ||
      coalesce(professional_title, '')
    )
  );

-- companies
CREATE INDEX IF NOT EXISTS idx_companies_fts
  ON companies USING GIN (
    to_tsvector('english',
      coalesce(name, '') || ' ' ||
      coalesce(description, '') || ' ' ||
      coalesce(industry, '')
    )
  );
