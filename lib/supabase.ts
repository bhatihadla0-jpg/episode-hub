import { createClient } from '@supabase/supabase-js';
import { Episode } from '@/types';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const EpisodesService = {
  async getAll(): Promise<Episode[]> {
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from('episodes')
      .select('*')
      .or(`expires_at.is.null,expires_at.gt.${now}`)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return this.mapEpisodes(data || []);
  },

  async getById(id: string): Promise<Episode | null> {
    const { data, error } = await supabase
      .from('episodes')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;
    return this.mapEpisode(data);
  },

  async getByCategory(category: string): Promise<Episode[]> {
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from('episodes')
      .select('*')
      .eq('category', category)
      .or(`expires_at.is.null,expires_at.gt.${now}`)
      .order('episode_number', { ascending: true });

    if (error) throw error;
    return this.mapEpisodes(data || []);
  },

  async getRecent(limit: number = 20): Promise<Episode[]> {
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from('episodes')
      .select('*')
      .or(`expires_at.is.null,expires_at.gt.${now}`)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return this.mapEpisodes(data || []);
  },

  async getLatest(limit: number = 5): Promise<Episode[]> {
    return this.getRecent(limit);
  },

  async search(query: string): Promise<Episode[]> {
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from('episodes')
      .select('*')
      .or(`expires_at.is.null,expires_at.gt.${now}`)
      .or(`title.ilike.%${query}%,description.ilike.%${query}%`)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return this.mapEpisodes(data || []);
  },

  async incrementViews(id: string): Promise<void> {
    const { error } = await supabase.rpc('increment_episode_views', { episode_id: id });
    if (error) {
      // Fallback: manually increment
      const { data } = await supabase.from('episodes').select('views').eq('id', id).single();
      if (data) {
        await supabase.from('episodes').update({ views: (data.views || 0) + 1 }).eq('id', id);
      }
    }
  },

  async create(episode: Omit<Episode, 'id' | 'createdAt' | 'views'>): Promise<Episode> {
    const { data, error } = await supabase
      .from('episodes')
      .insert({
        title: episode.title,
        description: episode.description,
        thumbnail_url: episode.thumbnailUrl,
        video_url: episode.videoUrl,
        season_number: episode.seasonNumber,
        episode_number: episode.episodeNumber,
        category: episode.category,
        duration: episode.duration,
        expires_at: episode.expiresAt,
      })
      .select()
      .single();

    if (error) throw error;
    return this.mapEpisode(data);
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase.from('episodes').delete().eq('id', id);
    if (error) throw error;
  },

  async uploadFile(bucket: string, path: string, file: Blob | File): Promise<string> {
    const { data, error } = await supabase.storage.from(bucket).upload(path, file, {
      upsert: true,
    });

    if (error) throw error;
    const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(data.path);
    return urlData.publicUrl;
  },

  async deleteFile(bucket: string, path: string): Promise<void> {
    const { error } = await supabase.storage.from(bucket).remove([path]);
    if (error) throw error;
  },

  mapEpisode(data: Record<string, unknown>): Episode {
    return {
      id: data.id as string,
      title: data.title as string,
      description: data.description as string || '',
      thumbnailUrl: data.thumbnail_url as string,
      videoUrl: data.video_url as string,
      seasonNumber: data.season_number as number,
      episodeNumber: data.episode_number as number,
      category: data.category as string,
      duration: data.duration as number || 0,
      views: data.views as number || 0,
      createdAt: data.created_at as string,
      expiresAt: data.expires_at as string | null,
    } as Episode;
  },

  mapEpisodes(data: Record<string, unknown>[]): Episode[] {
    return data.map((d) => this.mapEpisode(d));
  },
};
