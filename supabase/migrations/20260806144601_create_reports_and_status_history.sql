/*
# Create civic reports and status history tables

## Overview
Creates the core data model for CivicAI — a platform where citizens report local civic issues
(garbage, potholes, broken streetlights, water leakage, safety concerns), with AI-assisted
categorization, priority scoring, duplicate/nearby detection via confirmations, and a
status workflow (Open → In Progress → Resolved).

## New Tables

### reports
- id (uuid, PK) — unique report identifier
- description (text) — citizen's description of the issue (required)
- category (text) — one of: Garbage, Road Damage, Electrical, Water Leakage, Safety Concern, Other
- photo_url (text) — base64 data URL of uploaded photo (required)
- address (text) — human-readable reverse-geocoded street address
- latitude (numeric) — report latitude
- longitude (numeric) — report longitude
- priority (text) — high / medium / low (auto-derived from category + confirmations)
- status (text) — open / in_progress / resolved (default open)
- confirmations (integer) — count of "I see this too" confirmations (default 1)
- status_updated_at (timestamptz) — last status change timestamp
- created_at (timestamptz) — report creation timestamp

### status_history
- id (uuid, PK) — history entry identifier
- report_id (uuid, FK → reports.id ON DELETE CASCADE) — which report this belongs to
- status (text) — the status that was set
- changed_at (timestamptz) — when the change happened
- note (text, nullable) — optional note about the change

## Indexes
- reports(latitude, longitude) using earthdistance-friendly GiST is overkill; a simple btree
  on latitude + longitude plus created_at supports the nearby-detection query.
- status_history(report_id) for fast status lookups.
- reports(priority), reports(category), reports(status) for dashboard/admin filtering.

## Security
This is a public community app with an admin login gated in the frontend (basic auth, no
Supabase auth user system). All reports are intentionally public/shared. RLS is enabled with
anon + authenticated CRUD allowed, and UPDATE is intentionally broad so the admin view can
change status. This matches the single-tenant shared-data pattern.
*/

CREATE TABLE IF NOT EXISTS reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  description text NOT NULL,
  category text NOT NULL DEFAULT 'Other',
  photo_url text NOT NULL,
  address text NOT NULL DEFAULT '',
  latitude numeric NOT NULL,
  longitude numeric NOT NULL,
  priority text NOT NULL DEFAULT 'low',
  status text NOT NULL DEFAULT 'open',
  confirmations integer NOT NULL DEFAULT 1,
  status_updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reports_lat_lng ON reports (latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_reports_created_at ON reports (created_at);
CREATE INDEX IF NOT EXISTS idx_reports_priority ON reports (priority);
CREATE INDEX IF NOT EXISTS idx_reports_category ON reports (category);
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports (status);

CREATE TABLE IF NOT EXISTS status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
  status text NOT NULL,
  changed_at timestamptz NOT NULL DEFAULT now(),
  note text
);

CREATE INDEX IF NOT EXISTS idx_status_history_report_id ON status_history (report_id);
CREATE INDEX IF NOT EXISTS idx_status_history_changed_at ON status_history (changed_at);

ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_reports" ON reports;
CREATE POLICY "anon_select_reports" ON reports FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_reports" ON reports;
CREATE POLICY "anon_insert_reports" ON reports FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_reports" ON reports;
CREATE POLICY "anon_update_reports" ON reports FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_reports" ON reports;
CREATE POLICY "anon_delete_reports" ON reports FOR DELETE
  TO anon, authenticated USING (true);

ALTER TABLE status_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_status_history" ON status_history;
CREATE POLICY "anon_select_status_history" ON status_history FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_status_history" ON status_history;
CREATE POLICY "anon_insert_status_history" ON status_history FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_status_history" ON status_history;
CREATE POLICY "anon_update_status_history" ON status_history FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_status_history" ON status_history;
CREATE POLICY "anon_delete_status_history" ON status_history FOR DELETE
  TO anon, authenticated USING (true);
