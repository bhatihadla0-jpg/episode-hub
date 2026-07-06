import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Find expired episodes
    const now = new Date().toISOString();
    const { data: expiredEpisodes, error: fetchError } = await supabase
      .from('episodes')
      .select('id, thumbnail_url, video_url')
      .lt('expires_at', now)
      .not('expires_at', 'is', null);

    if (fetchError) {
      throw new Error(`Failed to fetch expired episodes: ${fetchError.message}`);
    }

    if (!expiredEpisodes || expiredEpisodes.length === 0) {
      return new Response(
        JSON.stringify({ message: 'No expired episodes found', deleted: 0 }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Delete from storage
    const storageErrors: string[] = [];
    for (const episode of expiredEpisodes) {
      try {
        // Extract file paths from URLs
        const thumbnailPath = extractStoragePath(episode.thumbnail_url);
        const videoPath = extractStoragePath(episode.video_url);

        if (thumbnailPath) {
          await supabase.storage.from('episodes').remove([thumbnailPath]);
        }
        if (videoPath) {
          await supabase.storage.from('videos').remove([videoPath]);
        }
      } catch (storageError) {
        console.error('Storage deletion error:', storageError);
        storageErrors.push(episode.id);
      }
    }

    // Delete from database
    const episodeIds = expiredEpisodes.map((ep) => ep.id);
    const { error: deleteError } = await supabase
      .from('episodes')
      .delete()
      .in('id', episodeIds);

    if (deleteError) {
      throw new Error(`Failed to delete episodes: ${deleteError.message}`);
    }

    return new Response(
      JSON.stringify({
        message: 'Cleanup completed',
        deleted: expiredEpisodes.length,
        storageErrors: storageErrors.length,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('Cleanup error:', err);
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

function extractStoragePath(url: string): string | null {
  try {
    const urlObj = new URL(url);
    const pathParts = urlObj.pathname.split('/');
    // Find the bucket name and extract the path after it
    const storageIndex = pathParts.findIndex((part) => part === 'storage');
    if (storageIndex === -1) return null;

    // Expected format: /storage/v1/object/public/{bucket}/{path}
    const publicIndex = pathParts.findIndex((part) => part === 'public');
    if (publicIndex === -1 || publicIndex + 2 >= pathParts.length) return null;

    return pathParts.slice(publicIndex + 3).join('/');
  } catch {
    return null;
  }
}
