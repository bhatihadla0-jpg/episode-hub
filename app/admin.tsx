import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Platform,
  Image,
} from 'react-native';
import { useRouter, Stack } from 'expo-router';
import {
  Lock,
  Upload,
  Trash2,
  X,
  Calendar,
  Clock,
  Film,
  Image as ImageIcon,
  ChevronLeft,
  Check,
  AlertCircle,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { Episode } from '@/types';
import { EpisodesService } from '@/lib/supabase';
import { sendNewEpisodeNotification } from '@/lib/notifications';
import { Colors, Spacing, FontSizes, BorderRadius, ADMIN_PIN } from '@/constants/theme';
import { Button, Input, Modal, EpisodeRow } from '@/components';

const PIN_LENGTH = 4;

export default function AdminScreen() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  // Upload states
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [seasonNumber, setSeasonNumber] = useState('1');
  const [episodeNumber, setEpisodeNumber] = useState('1');
  const [category, setCategory] = useState('Drama');
  const [duration, setDuration] = useState('0');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [expiryTime, setExpiryTime] = useState('');
  const [thumbnailAsset, setThumbnailAsset] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [videoAsset, setVideoAsset] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [uploadStage, setUploadStage] = useState<'idle' | 'thumbnail' | 'video' | 'saving'>('idle');

  const pinInputRef = useRef<TextInput>(null);

  useEffect(() => {
    if (pin.length === PIN_LENGTH) {
      verifyPin();
    }
  }, [pin]);

  useEffect(() => {
    if (isAuthenticated) {
      loadEpisodes();
    }
  }, [isAuthenticated]);

  const verifyPin = () => {
    if (pin === ADMIN_PIN) {
      setIsAuthenticated(true);
      setPinError('');
    } else {
      setPinError('Incorrect PIN');
      setPin('');
      setTimeout(() => {
        pinInputRef.current?.focus();
      }, 100);
    }
  };

  const loadEpisodes = async () => {
    try {
      setLoading(true);
      const data = await EpisodesService.getAll();
      setEpisodes(data);
    } catch (error) {
      console.error('Failed to load episodes:', error);
      Alert.alert('Error', 'Failed to load episodes');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEpisode = async (episodeId: string) => {
    Alert.alert(
      'Delete Episode',
      'Are you sure you want to delete this episode? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeleting(episodeId);
              await EpisodesService.delete(episodeId);
              setEpisodes((prev) => prev.filter((ep) => ep.id !== episodeId));
              Alert.alert('Success', 'Episode deleted successfully');
            } catch (error) {
              console.error('Failed to delete episode:', error);
              Alert.alert('Error', 'Failed to delete episode');
            } finally {
              setDeleting(null);
            }
          },
        },
      ]
    );
  };

  const pickThumbnail = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (!result.canceled && result.assets && result.assets[0]) {
      setThumbnailAsset(result.assets[0]);
      setThumbnailUrl(result.assets[0].uri);
    }
  };

  const pickVideo = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Videos,
      quality: 1,
    });
    if (!result.canceled && result.assets && result.assets[0]) {
      setVideoAsset(result.assets[0]);
      setVideoUrl(result.assets[0].uri);
    }
  };

  const uploadAssetToStorage = async (
    asset: ImagePicker.ImagePickerAsset,
    bucket: string,
    folder: string
  ): Promise<string> => {
    const response = await fetch(asset.uri);
    const blob = await response.blob();
    const rawExt = asset.uri.split('.').pop()?.split('?')[0];
    const ext = rawExt && rawExt.length <= 5 ? rawExt : bucket === 'videos' ? 'mp4' : 'jpg';
    const path = `${folder}/${Date.now()}-${Math.round(Math.random() * 1e6)}.${ext}`;
    return EpisodesService.uploadFile(bucket, path, blob);
  };

  const handleUpload = async () => {
    if (!title.trim()) {
      Alert.alert('Error', 'Please enter a title');
      return;
    }
    if (!thumbnailAsset && !thumbnailUrl.trim()) {
      Alert.alert('Error', 'Please choose a thumbnail image or enter a URL');
      return;
    }
    if (!videoAsset && !videoUrl.trim()) {
      Alert.alert('Error', 'Please choose a video file or enter a URL');
      return;
    }

    try {
      setUploading(true);

      let finalThumbnailUrl = thumbnailUrl.trim();
      let finalVideoUrl = videoUrl.trim();

      if (thumbnailAsset) {
        setUploadStage('thumbnail');
        finalThumbnailUrl = await uploadAssetToStorage(thumbnailAsset, 'episodes', 'thumbnails');
      }

      if (videoAsset) {
        setUploadStage('video');
        finalVideoUrl = await uploadAssetToStorage(videoAsset, 'videos', 'videos');
      }

      setUploadStage('saving');

      let expiresAt: string | null = null;
      if (expiryDate && expiryTime) {
        const dateTime = new Date(`${expiryDate}T${expiryTime}`);
        expiresAt = dateTime.toISOString();
      }

      await EpisodesService.create({
        title: title.trim(),
        description: description.trim(),
        thumbnailUrl: finalThumbnailUrl,
        videoUrl: finalVideoUrl,
        seasonNumber: parseInt(seasonNumber, 10) || 1,
        episodeNumber: parseInt(episodeNumber, 10) || 1,
        category: category.trim() || 'Drama',
        duration: parseInt(duration, 10) || 0,
        expiresAt,
      });

      Alert.alert('Success', 'Episode uploaded successfully!');
      sendNewEpisodeNotification(title.trim());
      resetUploadForm();
      setShowUploadModal(false);
      loadEpisodes();
    } catch (error) {
      console.error('Failed to upload episode:', error);
      Alert.alert('Error', 'Failed to upload episode');
    } finally {
      setUploading(false);
      setUploadStage('idle');
    }
  };

  const resetUploadForm = () => {
    setTitle('');
    setDescription('');
    setSeasonNumber('1');
    setEpisodeNumber('1');
    setCategory('Drama');
    setDuration('0');
    setThumbnailUrl('');
    setVideoUrl('');
    setExpiryDate('');
    setExpiryTime('');
    setThumbnailAsset(null);
    setVideoAsset(null);
  };

  const renderPinScreen = () => (
    <View style={styles.pinContainer}>
      <View style={styles.pinIconContainer}>
        <Lock size={40} color={Colors.primary} />
      </View>
      <Text style={styles.pinTitle}>Admin Access</Text>
      <Text style={styles.pinSubtitle}>Enter your 4-digit PIN to continue</Text>

      <View style={styles.pinInputContainer}>
        {Array.from({ length: PIN_LENGTH }).map((_, index) => (
          <View
            key={index}
            style={[
              styles.pinDigit,
              pin.length === index && styles.pinDigitActive,
              pin.length > index && styles.pinDigitFilled,
              pinError ? styles.pinDigitError : null,
            ]}>
            <Text style={styles.pinDigitText}>
              {pin[index] ? '•' : ''}
            </Text>
          </View>
        ))}
      </View>

      {pinError ? (
        <View style={styles.pinErrorContainer}>
          <AlertCircle size={16} color={Colors.error} />
          <Text style={styles.pinErrorText}>{pinError}</Text>
        </View>
      ) : null}

      <TextInput
        ref={pinInputRef}
        style={styles.hiddenInput}
        value={pin}
        onChangeText={(text) => {
          const numericText = text.replace(/[^0-9]/g, '').slice(0, PIN_LENGTH);
          setPin(numericText);
          setPinError('');
        }}
        keyboardType="number-pad"
        maxLength={PIN_LENGTH}
        autoFocus
      />

      <TouchableOpacity style={styles.forgotPin} onPress={() => router.back()}>
        <Text style={styles.forgotPinText}>Go Back</Text>
      </TouchableOpacity>
    </View>
  );

  const renderAdminPanel = () => (
    <View style={styles.adminContainer}>
      <View style={styles.adminHeader}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ChevronLeft size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.adminTitle}>Admin Panel</Text>
        <Button
          title="Upload"
          onPress={() => setShowUploadModal(true)}
          variant="primary"
          size="small"
          icon={<Upload size={16} color={Colors.text} />}
        />
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{episodes.length}</Text>
          <Text style={styles.statLabel}>Episodes</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>
            {episodes.reduce((sum, ep) => sum + ep.views, 0)}
          </Text>
          <Text style={styles.statLabel}>Total Views</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : episodes.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Film size={48} color={Colors.textMuted} />
          <Text style={styles.emptyText}>No episodes uploaded yet</Text>
          <Button
            title="Upload Episode"
            onPress={() => setShowUploadModal(true)}
            variant="primary"
            style={{ marginTop: Spacing.lg }}
          />
        </View>
      ) : (
        <ScrollView style={styles.episodesList} showsVerticalScrollIndicator={false}>
          {episodes.map((episode) => (
            <View key={episode.id} style={styles.episodeItem}>
              <EpisodeRow
                episode={episode}
                onPress={() => {}}
              />
              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => handleDeleteEpisode(episode.id)}>
                {deleting === episode.id ? (
                  <ActivityIndicator size="small" color={Colors.error} />
                ) : (
                  <Trash2 size={20} color={Colors.error} />
                )}
              </TouchableOpacity>
            </View>
          ))}
          <View style={styles.bottomPadding} />
        </ScrollView>
      )}

      {/* Upload Modal */}
      <Modal
        visible={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        title="Add New Episode"
      >
        <ScrollView showsVerticalScrollIndicator={false}>
          <Input
            label="Title *"
            value={title}
            onChangeText={setTitle}
            placeholder="Episode title"
          />

          <Input
            label="Description"
            value={description}
            onChangeText={setDescription}
            placeholder="Episode description"
            multiline
            numberOfLines={3}
            style={{ minHeight: 80, textAlignVertical: 'top' }}
          />

          <View style={styles.row}>
            <View style={styles.halfInput}>
              <Input
                label="Season"
                value={seasonNumber}
                onChangeText={setSeasonNumber}
                placeholder="1"
                keyboardType="number-pad"
              />
            </View>
            <View style={styles.halfInput}>
              <Input
                label="Episode"
                value={episodeNumber}
                onChangeText={setEpisodeNumber}
                placeholder="1"
                keyboardType="number-pad"
              />
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.halfInput}>
              <Input
                label="Category"
                value={category}
                onChangeText={setCategory}
                placeholder="Drama"
              />
            </View>
            <View style={styles.halfInput}>
              <Input
                label="Duration (sec)"
                value={duration}
                onChangeText={setDuration}
                placeholder="0"
                keyboardType="number-pad"
              />
            </View>
          </View>

          <Text style={styles.sectionLabel}>Thumbnail *</Text>
          <Button
            title={thumbnailAsset ? 'Change Image' : 'Choose Image from Device'}
            onPress={pickThumbnail}
            variant="secondary"
            style={{ marginBottom: Spacing.sm }}
          />

          {thumbnailUrl ? (
            <Image
              source={{ uri: thumbnailUrl }}
              style={styles.previewImage}
              resizeMode="cover"
            />
          ) : null}

          <Input
            label="Or paste Thumbnail URL"
            value={thumbnailAsset ? '' : thumbnailUrl}
            onChangeText={(text) => {
              setThumbnailAsset(null);
              setThumbnailUrl(text);
            }}
            placeholder="https://example.com/thumbnail.jpg"
            leftIcon={<ImageIcon size={20} color={Colors.textMuted} />}
            editable={!thumbnailAsset}
          />

          <Text style={styles.sectionLabel}>Video *</Text>
          <Button
            title={videoAsset ? 'Change Video' : 'Choose Video from Device'}
            onPress={pickVideo}
            variant="secondary"
            style={{ marginBottom: Spacing.sm }}
          />

          {videoAsset ? (
            <Text style={styles.fileSelectedText}>Selected: {videoAsset.fileName || 'video file'}</Text>
          ) : null}

          <Input
            label="Or paste Video URL"
            value={videoAsset ? '' : videoUrl}
            onChangeText={(text) => {
              setVideoAsset(null);
              setVideoUrl(text);
            }}
            placeholder="https://example.com/video.mp4"
            leftIcon={<Film size={20} color={Colors.textMuted} />}
            editable={!videoAsset}
          />

          <Text style={styles.sectionLabel}>Expiry (Optional)</Text>
          <View style={styles.row}>
            <View style={styles.halfInput}>
              <Input
                label="Date"
                value={expiryDate}
                onChangeText={setExpiryDate}
                placeholder="2025-12-31"
                leftIcon={<Calendar size={20} color={Colors.textMuted} />}
              />
            </View>
            <View style={styles.halfInput}>
              <Input
                label="Time"
                value={expiryTime}
                onChangeText={setExpiryTime}
                placeholder="23:59"
                leftIcon={<Clock size={20} color={Colors.textMuted} />}
              />
            </View>
          </View>

          <View style={styles.modalButtons}>
            <Button
              title="Cancel"
              onPress={() => setShowUploadModal(false)}
              variant="ghost"
              style={{ flex: 1, marginRight: Spacing.sm }}
            />
            <Button
              title={
                uploadStage === 'thumbnail'
                  ? 'Uploading thumbnail...'
                  : uploadStage === 'video'
                  ? 'Uploading video...'
                  : uploadStage === 'saving'
                  ? 'Saving...'
                  : 'Upload'
              }
              onPress={handleUpload}
              variant="primary"
              loading={uploading}
              style={{ flex: 1, marginLeft: Spacing.sm }}
            />
          </View>
        </ScrollView>
      </Modal>
    </View>
  );

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      {isAuthenticated ? renderAdminPanel() : renderPinScreen()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  pinContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  pinIconContainer: {
    width: 80,
    height: 80,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.backgroundSecondary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  pinTitle: {
    color: Colors.text,
    fontSize: FontSizes.xxl,
    fontFamily: 'Inter-Bold',
    marginBottom: Spacing.sm,
  },
  pinSubtitle: {
    color: Colors.textSecondary,
    fontSize: FontSizes.md,
    fontFamily: 'Inter-Regular',
    marginBottom: Spacing.xl,
  },
  pinInputContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  pinDigit: {
    width: 56,
    height: 64,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.backgroundSecondary,
    borderWidth: 2,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pinDigitActive: {
    borderColor: Colors.primary,
  },
  pinDigitFilled: {
    borderColor: Colors.success,
    backgroundColor: Colors.backgroundTertiary,
  },
  pinDigitError: {
    borderColor: Colors.error,
  },
  pinDigitText: {
    color: Colors.text,
    fontSize: 24,
    fontFamily: 'Inter-Bold',
  },
  hiddenInput: {
  position: 'absolute',
  opacity: Platform.OS === 'web' ? 1 : 0,
  width: Platform.OS === 'web' ? 220 : 1,
  height: Platform.OS === 'web' ? 50 : 1,
  zIndex: Platform.OS === 'web' ? 100 : -1,
  borderWidth: Platform.OS === 'web' ? 1 : 0,
  borderColor: '#666',
  color: '#fff',
  textAlign: 'center',
  fontSize: 22,
},
  pinErrorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.md,
  },
  pinErrorText: {
    color: Colors.error,
    fontSize: FontSizes.sm,
    fontFamily: 'Inter-Regular',
  },
  forgotPin: {
    marginTop: Spacing.lg,
  },
  forgotPinText: {
    color: Colors.textSecondary,
    fontSize: FontSizes.sm,
    fontFamily: 'Inter-Medium',
  },
  adminContainer: {
    flex: 1,
  },
  adminHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: Spacing.md,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.backgroundSecondary,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backButton: {
    padding: Spacing.xs,
  },
  adminTitle: {
    color: Colors.text,
    fontSize: FontSizes.xxl,
    fontFamily: 'Inter-Bold',
  },
  statsRow: {
    flexDirection: 'row',
    padding: Spacing.md,
    gap: Spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.backgroundSecondary,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    alignItems: 'center',
  },
  statNumber: {
    color: Colors.text,
    fontSize: FontSizes.xxxl,
    fontFamily: 'Inter-Bold',
  },
  statLabel: {
    color: Colors.textSecondary,
    fontSize: FontSizes.sm,
    fontFamily: 'Inter-Regular',
    marginTop: Spacing.xs,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: FontSizes.md,
    fontFamily: 'Inter-Regular',
    marginTop: Spacing.md,
  },
  episodesList: {
    flex: 1,
    paddingHorizontal: Spacing.md,
  },
  episodeItem: {
    marginBottom: Spacing.sm,
    position: 'relative',
  },
  deleteButton: {
    position: 'absolute',
    right: Spacing.md,
    bottom: Spacing.md,
    padding: Spacing.sm,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.full,
  },
  bottomPadding: {
    height: 100,
  },
  row: {
    flexDirection: 'row',
    marginHorizontal: -Spacing.xs,
  },
  halfInput: {
    flex: 1,
    marginHorizontal: Spacing.xs,
  },
  sectionLabel: {
    color: Colors.textSecondary,
    fontSize: FontSizes.sm,
    fontFamily: 'Inter-Medium',
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  previewImage: {
    width: '100%',
    height: 150,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.md,
    backgroundColor: Colors.backgroundTertiary,
  },
  fileSelectedText: {
    color: Colors.success,
    fontSize: FontSizes.sm,
    fontFamily: 'Inter-Medium',
    marginBottom: Spacing.md,
  },
  modalButtons: {
    flexDirection: 'row',
    marginTop: Spacing.md,
  },
});