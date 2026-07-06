/*
# Add increment_episode_views RPC function

1. New Functions
- `increment_episode_views` - atomically increments the views counter for an episode
- Takes episode_id parameter
- Returns void

2. Security
- Function is definer security owner
- Can be called by anon and authenticated roles
*/

CREATE OR REPLACE FUNCTION increment_episode_words(episode_id uuid)
RETURNS void AS $$
BEGIN
  UPDATE episodes
  SET views = views + 1
  WHERE id = episode_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to anon and authenticated
GRANT EXECUTE ON FUNCTION increment_episode_words(uuid) TO anon;
GRANT EXECUTE ON FUNCTION increment_episode_words(uuid) TO authenticated;
