import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  Text,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Heart } from 'lucide-react-native';
import { Episode } from '@/types';
import { EpisodesService } from '@/lib/supabase';
import { useAppStore } from '@/store/appStore';
import { EpisodeRow, EmptyState, VerticalSkeletonList } from '@/components';
import { Colors, Spacing, FontSizes } from '@/constants/theme';

export default function FavoritesScreen() {
  const router = useRouter();
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const favorites = useAppStore((state) => state.favorites);
  const addToFavorites = useAppStore((state) => state.addToFavorites);
  const removeFromFavorites = useAppStore((state) => state.removeFromFavorites);
  const isFavorite = useAppStore((state) => state.isFavorite);

  useEffect(() => {
    loadFavorites();
  }, [favorites]);

  const loadFavorites = async () => {
    try {
      setLoading(true);
      const allEpisodes = await EpisodesService.getAll();
      const favoriteEpisodes = allEpisodes.filter((ep) => favorites.includes(ep.id));
      setEpisodes(favoriteEpisodes);
    } catch (error) {
      console.error('Failed to load favorites:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadFavorites();
    setRefreshing(false);
  };

  const handleFavoriteToggle = (episodeId: string) => {
    if (isFavorite(episodeId)) {
      removeFromFavorites(episodeId);
    } else {
      addToFavorites(episodeId);
    }
  };

  const handleEpisodePress = (episode: Episode) => {
    router.push(`/player/${episode.id}`);
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Favorites</Text>
        </View>
        <VerticalSkeletonList />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Favorites</Text>
        <Text style={styles.subtitle}>{episodes.length} episodes</Text>
      </View>

      {episodes.length === 0 ? (
        <EmptyState
          icon={<Heart size={40} color={Colors.textSecondary} />}
          title="No Favorites Yet"
          message="Start adding episodes to your favorites to see them here"
        />
      ) : (
        <FlatList
          data={episodes}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <EpisodeRow
              episode={item}
              onPress={() => handleEpisodePress(item)}
              onFavorite={() => handleFavoriteToggle(item.id)}
              isFavorite={true}
            />
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={Colors.primary}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingTop: 60,
    paddingBottom: Spacing.md,
    paddingHorizontal: Spacing.lg,
    backgroundColor: Colors.backgroundSecondary,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: {
    color: Colors.text,
    fontSize: FontSizes.xxxl,
    fontFamily: 'Inter-Bold',
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: FontSizes.md,
    fontFamily: 'Inter-Regular',
    marginTop: Spacing.xs,
  },
  listContent: {
    padding: Spacing.md,
    paddingBottom: 100,
  },
});
