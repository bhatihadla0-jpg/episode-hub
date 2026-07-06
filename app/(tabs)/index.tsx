import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  RefreshControl,
  Dimensions,
  Text,
  ScrollView,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Film,
  Heart,
  TrendingUp,
  Clock,
  Sparkles,
  Flame,
  ChevronRight,
} from 'lucide-react-native';
import { Episode } from '@/types';
import { EpisodesService } from '@/lib/supabase';
import { useAppStore } from '@/store/appStore';
import {
  EpisodeCard,
  EpisodeRow,
  SectionHeader,
  HorizontalList,
  SearchBar,
  HorizontalSkeletonList,
  VerticalSkeletonList,
  EmptyState,
} from '@/components';
import { Colors, Spacing, FontSizes, BorderRadius, defaultCategories } from '@/constants/theme';

const { width, height } = Dimensions.get('window');
const HEADER_HEIGHT = 100;
const SCROLL_THRESHOLD = 50;

export default function HomeScreen() {
  const router = useRouter();
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const continueWatching = useAppStore((state) => state.continueWatching);
  const favorites = useAppStore((state) => state.favorites);

  const scrollY = new Animated.Value(0);
  const headerOpacity = scrollY.interpolate({
    inputRange: [0, SCROLL_THRESHOLD, SCROLL_THRESHOLD + 20],
    outputRange: [0, 0, 1],
  });

  const loadEpisodes = async () => {
    try {
      setLoading(true);
      const data = await EpisodesService.getAll();
      setEpisodes(data);
    } catch (error) {
      console.error('Failed to load episodes:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEpisodes();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadEpisodes();
    setRefreshing(false);
  };

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (query.length > 2) {
      try {
        const data = await EpisodesService.search(query);
        setEpisodes(data);
      } catch (error) {
        console.error('Search failed:', error);
      }
    } else if (query.length === 0) {
      loadEpisodes();
    }
  };

  const handleCategorySelect = async (category: string | null) => {
    setSelectedCategory(category);
    if (category) {
      try {
        const data = await EpisodesService.getByCategory(category);
        setEpisodes(data);
      } catch (error) {
        console.error('Failed to filter category:', error);
      }
    } else {
      loadEpisodes();
    }
  };

  const latestEpisodes = episodes.slice(0, 6);
  const continueWatchingEpisodes = episodes.filter((ep) =>
    continueWatching.some((cw) => cw.episodeId === ep.id)
  );
  const recentEpisodes = [...episodes]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 10);

  const getProgress = (episodeId: string): number => {
    const progress = continueWatching.find((cw) => cw.episodeId === episodeId);
    if (!progress) return 0;
    const episode = episodes.find((ep) => ep.id === episodeId);
    if (!episode) return 0;
    return progress.progress / episode.duration;
  };

  const handleEpisodePress = (episode: Episode) => {
    router.push(`/player/${episode.id}`);
  };

  const renderHeroItem = ({ item, index }: { item: Episode; index: number }) => {
    const isFirst = index === 0;
    return (
      <View style={[styles.heroItem, isFirst && styles.heroItemFirst]}>
        <ImageBackground source={{ uri: item.thumbnailUrl }} style={styles.heroImage}>
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.8)', Colors.background]}
            style={styles.heroGradient}>
            <TouchableOpacity
              style={styles.heroContent}
              onPress={() => handleEpisodePress(item)}>
              <View style={styles.heroBadge}>
                <Sparkles size={12} color={Colors.text} />
                <Text style={styles.heroBadgeText}>NEW</Text>
              </View>
              <Text style={styles.heroTitle} numberOfLines={2}>
                {item.title}
              </Text>
              <Text style={styles.heroDescription} numberOfLines={2}>
                {item.description}
              </Text>
              <View style={styles.heroMeta}>
                <Text style={styles.heroMetaText}>
                  S{item.seasonNumber} E{item.episodeNumber}
                </Text>
                <Text style={styles.heroCategory}>{item.category}</Text>
              </View>
              <TouchableOpacity
                style={styles.heroButton}
                onPress={() => handleEpisodePress(item)}>
                <LinearGradient
                  colors={[Colors.primary, Colors.primaryDark]}
                  style={styles.playButtonGradient}>
                  <Text style={styles.playButtonText}>Play Now</Text>
                </LinearGradient>
              </TouchableOpacity>
            </TouchableOpacity>
          </LinearGradient>
        </ImageBackground>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Animated.View style={[styles.header, { opacity: headerOpacity }]}>
          <Text style={styles.headerTitle}>Episode Hub</Text>
        </Animated.View>
        <View style={styles.content}>
          <HorizontalSkeletonList />
          <View style={styles.sectionSpacing} />
          <HorizontalSkeletonList />
        </View>
      </View>
    );
  }

  if (!loading && episodes.length === 0) {
    return (
      <View style={styles.container}>
        <Animated.View style={[styles.header, { opacity: headerOpacity }]}>
          <Text style={styles.headerTitle}>Episode Hub</Text>
        </Animated.View>
        <EmptyState
          icon={<Film size={40} color={Colors.textSecondary} />}
          title="No Episodes Yet"
          message="Check back later for new content"
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.header, { opacity: headerOpacity }]}>
        <Text style={styles.headerTitle}>Episode Hub</Text>
      </Animated.View>

      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
          />
        }
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        scrollEventThrottle={16}>
        {/* Hero Carousel */}
        {latestEpisodes.length > 0 && (
          <FlatList
            data={latestEpisodes}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            renderItem={renderHeroItem}
            keyExtractor={(item) => item.id}
            style={styles.heroList}
          />
        )}

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <SearchBar value={searchQuery} onChangeText={handleSearch} />
        </View>

        {/* Categories */}
        <View style={styles.categoriesContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoriesList}>
            <TouchableOpacity
              style={[
                styles.categoryChip,
                !selectedCategory && styles.categoryChipActive,
              ]}
              onPress={() => handleCategorySelect(null)}>
              <Text
                style={[
                  styles.categoryText,
                  !selectedCategory && styles.categoryTextActive,
                ]}>
                All
              </Text>
            </TouchableOpacity>
            {defaultCategories.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.categoryChip,
                  selectedCategory === cat.name && styles.categoryChipActive,
                ]}
                onPress={() => handleCategorySelect(cat.name)}>
                <Text
                  style={[
                    styles.categoryText,
                    selectedCategory === cat.name && styles.categoryTextActive,
                  ]}>
                  {cat.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Continue Watching */}
        {continueWatchingEpisodes.length > 0 && (
          <View style={styles.section}>
            <SectionHeader
              title="Continue Watching"
              icon={<Clock size={24} color={Colors.primary} />}
            />
            <HorizontalList>
              {continueWatchingEpisodes.slice(0, 10).map((episode) => (
                <EpisodeCard
                  key={episode.id}
                  episode={episode}
                  onPress={() => handleEpisodePress(episode)}
                  progress={getProgress(episode.id)}
                  size="medium"
                />
              ))}
            </HorizontalList>
          </View>
        )}

        {/* Latest Episodes */}
        {latestEpisodes.length > 0 && (
          <View style={styles.section}>
            <SectionHeader
              title="Latest Episodes"
              icon={<TrendingUp size={24} color={Colors.primary} />}
              onSeeAll={() => {}}
            />
            <HorizontalList>
              {latestEpisodes.map((episode) => (
                <EpisodeCard
                  key={episode.id}
                  episode={episode}
                  onPress={() => handleEpisodePress(episode)}
                  size="medium"
                />
              ))}
            </HorizontalList>
          </View>
        )}

        {/* Recently Added */}
        <View style={styles.section}>
          <SectionHeader
            title="Recently Added"
            icon={<Sparkles size={24} color={Colors.primary} />}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {recentEpisodes.slice(0, 10).map((episode) => (
              <EpisodeCard
                key={episode.id}
                episode={episode}
                onPress={() => handleEpisodePress(episode)}
                size="large"
              />
            ))}
          </ScrollView>
        </View>

        {/* Trending */}
        <View style={styles.section}>
          <SectionHeader
            title="Trending Now"
            icon={<Flame size={24} color={Colors.primary} />}
          />
          {episodes
            .slice(0, 5)
            .sort((a, b) => b.views - a.views)
            .map((episode, index) => (
              <View key={episode.id} style={styles.trendingItem}>
                <Text style={styles.trendingNumber}>{index + 1}</Text>
                <EpisodeRow
                  episode={episode}
                  onPress={() => handleEpisodePress(episode)}
                  progress={getProgress(episode.id)}
                />
              </View>
            ))}
        </View>

        <View style={styles.bottomPadding} />
      </Animated.ScrollView>
    </View>
  );
}

import { ImageBackground } from 'react-native';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 80,
    backgroundColor: Colors.backgroundSecondary,
    justifyContent: 'flex-end',
    paddingBottom: 16,
    paddingHorizontal: Spacing.md,
    zIndex: 100,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    opacity: 0,
  },
  headerTitle: {
    color: Colors.text,
    fontSize: 22,
    fontFamily: 'Inter-Bold',
    textAlign: 'center',
  },
  content: {
    paddingTop: 40,
  },
  searchContainer: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
  categoriesContainer: {
    marginBottom: Spacing.lg,
  },
  categoriesList: {
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  categoryChip: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  categoryChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  categoryText: {
    color: Colors.textSecondary,
    fontSize: FontSizes.sm,
    fontFamily: 'Inter-Medium',
  },
  categoryTextActive: {
    color: Colors.text,
    fontFamily: 'Inter-SemiBold',
  },
  heroList: {
    marginBottom: Spacing.md,
  },
  heroItem: {
    width,
    height: height * 0.55,
  },
  heroItemFirst: {
    marginLeft: 0,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '70%',
    justifyContent: 'flex-end',
    padding: Spacing.lg,
  },
  heroContent: {
    marginBottom: Spacing.xl,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
    alignSelf: 'flex-start',
    marginBottom: Spacing.sm,
    gap: 4,
  },
  heroBadgeText: {
    color: Colors.text,
    fontSize: FontSizes.xs,
    fontFamily: 'Inter-Bold',
  },
  heroTitle: {
    color: Colors.text,
    fontSize: FontSizes.xxxl,
    fontFamily: 'Inter-Bold',
    marginBottom: Spacing.sm,
  },
  heroDescription: {
    color: Colors.textSecondary,
    fontSize: FontSizes.md,
    fontFamily: 'Inter-Regular',
    marginBottom: Spacing.sm,
    maxWidth: '80%',
  },
  heroMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  heroMetaText: {
    color: Colors.textMuted,
    fontSize: FontSizes.sm,
    fontFamily: 'Inter-Regular',
  },
  heroCategory: {
    color: Colors.primary,
    fontSize: FontSizes.sm,
    fontFamily: 'Inter-SemiBold',
  },
  heroButton: {
    alignSelf: 'flex-start',
  },
  playButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.full,
    gap: Spacing.sm,
  },
  playButtonText: {
    color: Colors.text,
    fontSize: FontSizes.md,
    fontFamily: 'Inter-Bold',
  },
  section: {
    marginBottom: Spacing.lg,
  },
  sectionSpacing: {
    height: Spacing.lg,
  },
  trendingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  trendingNumber: {
    color: Colors.primary,
    fontSize: FontSizes.xxxl,
    fontFamily: 'Inter-Bold',
    marginRight: Spacing.sm,
    marginLeft: Spacing.md,
    width: 40,
  },
  bottomPadding: {
    height: 100,
  },
});
