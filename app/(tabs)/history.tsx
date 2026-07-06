import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  Text,
  RefreshControl,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Clock, Trash2 } from 'lucide-react-native';
import { Episode } from '@/types';
import { EpisodesService } from '@/lib/supabase';
import { useAppStore } from '@/store/appStore';
import { EpisodeRow, EmptyState, VerticalSkeletonList, Button } from '@/components';
import { Colors, Spacing, FontSizes } from '@/constants/theme';

export default function HistoryScreen() {
  const router = useRouter();
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const watchHistory = useAppStore((state) => state.watchHistory);
  const clearWatchHistory = useAppStore((state) => state.clearWatchHistory);

  useEffect(() => {
    loadHistory();
  }, [watchHistory]);

  const loadHistory = async () => {
    try {
      setLoading(true);
      const allEpisodes = await EpisodesService.getAll();
      const historyEpisodeIds = watchHistory.map((h) => h.episodeId);
      const historyEpisodes = allEpisodes.filter((ep) =>
        historyEpisodeIds.includes(ep.id)
      );
      // Sort by last watched
      historyEpisodes.sort((a, b) => {
        const aHistory = watchHistory.find((h) => h.episodeId === a.id);
        const bHistory = watchHistory.find((h) => h.episodeId === b.id);
        if (!aHistory || !bHistory) return 0;
        return (
          new Date(bHistory.lastWatchedAt).getTime() -
          new Date(aHistory.lastWatchedAt).getTime()
        );
      });
      setEpisodes(historyEpisodes);
    } catch (error) {
      console.error('Failed to load history:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadHistory();
    setRefreshing(false);
  };

  const handleClearHistory = () => {
    Alert.alert(
      'Clear Watch History',
      'Are you sure you want to clear your entire watch history?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => {
            clearWatchHistory();
            setEpisodes([]);
          },
        },
      ]
    );
  };

  const handleEpisodePress = (episode: Episode) => {
    router.push(`/player/${episode.id}`);
  };

  const getProgress = (episodeId: string): number | undefined => {
    const history = watchHistory.find((h) => h.episodeId === episodeId);
    return history?.progress;
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Watch History</Text>
        </View>
        <VerticalSkeletonList />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Watch History</Text>
          <Text style={styles.subtitle}>{episodes.length} episodes watched</Text>
        </View>
        {episodes.length > 0 && (
          <Button
            title="Clear All"
            onPress={handleClearHistory}
            variant="ghost"
            size="small"
            icon={<Trash2 size={16} color={Colors.textSecondary} />}
          />
        )}
      </View>

      {episodes.length === 0 ? (
        <EmptyState
          icon={<Clock size={40} color={Colors.textSecondary} />}
          title="No Watch History"
          message="Start watching episodes to build your history"
        />
      ) : (
        <FlatList
          data={episodes}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <EpisodeRow
              episode={item}
              onPress={() => handleEpisodePress(item)}
              progress={getProgress(item.id)}
              showProgress={true}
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
