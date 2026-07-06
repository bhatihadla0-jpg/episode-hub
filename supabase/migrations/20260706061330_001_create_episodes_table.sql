/*
# Create episodes table for Episode Hub

1. New Tables
- `episodes` - stores video episode metadata and URLs
- `id` (uuid, primary key)
- `title` (text, not null)
- `description` (text)
- `thumbnail_url` (text, not null)
- `video_url` (text, not null)
- `season_number` (integer, default 1)
- `episode_number` (integer, not null)
- `category` (text, not null)
- `duration` (integer, default 0) - duration in seconds
- `views` (integer, default 0)
- `created_at` (timestamp, default now())
- `expires_at` (timestamp, nullable) - when episode becomes unavailable

2. Security
- Enable RLS on `episodes`.
- Allow anon + authenticated full CRUD since this is a no-auth app.
- The admin panel is protected by a PIN on the frontend.

3. Notes
- Episodes with expires_at in the past are filtered out by the app
- Category is a string for flexibility
- Duration stored as integer seconds for easy manipulation
*/

CREATE TABLE IF NOT EXISTS episodes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text DEFAULT '',
  thumbnail_url text NOT NULL,
  video_url text NOT NULL,
  season_number integer NOT NULL DEFAULT 1,
  episode_number integer NOT NULL DEFAULT 1,
  category text NOT NULL DEFAULT 'Drama',
  duration integer NOT NULL DEFAULT 0,
  views integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  expires_at timestamptz
);

-- Create index for efficient queries
CREATE INDEX IF NOT EXISTS episodes_created_at_idx ON episodes(created_at DESC);
CREATE INDEX IF NOT EXISTS episodes_category_idx ON episodes(category);
CREATE INDEX IF NOT EXISTS episodes_expires_at_idx ON episodes(expires_at);

-- Enable RLS
ALTER TABLE episodes ENABLE ROW LEVEL SECURITY;

-- Policies for anon + authenticated (no-auth app)
DROP POLICY IF EXISTS "anon_select_episodes" ON episodes;
CREATE POLICY "anon_select_episodes" ON episodes FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_episodes" ON episodes;
CREATE POLICY "anon_insert_episodes" ON episodes FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_episodes" ON episodes;
CREATE POLICY "anon_update_episodes" ON episodes FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_episodes" ON episodes;
CREATE POLICY "anon_delete_episodes" ON episodes FOR DELETE
  TO anon, authenticated USING (true);
