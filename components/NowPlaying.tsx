import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolate,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Slider from '@react-native-community/slider';
import { Colors, FontSizes, Spacing, Radius } from '../constants/theme';
import { SeekBar } from './SeekBar';
import { VideoPlayer } from './VideoPlayer';
import { usePlayer } from '../hooks/usePlayer';
import { resolveStreamUrls } from '../services/invidious';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

type PlayerMode = 'thumbnail' | 'video';

interface NowPlayingProps {
  onClose: () => void;
}

export function NowPlaying({ onClose }: NowPlayingProps) {
  const {
    currentSong,
    isPlaying,
    isLoading,
    duration,
    position,
    volume,
    shuffleMode,
    repeatMode,
    pause,
    resume,
    next,
    previous,
    seekTo,
    setVolume,
    toggleShuffle,
    toggleRepeat,
    addToQueue,
    likeSong,
    unlikeSong,
    isLiked,
  } = usePlayer();

  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<PlayerMode>('thumbnail');
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [loadingVideo, setLoadingVideo] = useState(false);

  const albumScale = useSharedValue(isPlaying ? 1 : 0.9);

  useEffect(() => {
    albumScale.value = withSpring(isPlaying ? 1 : 0.9, { damping: 10 });
  }, [isPlaying]);

  useEffect(() => {
    setVideoUrl(null);
    setMode('thumbnail');
  }, [currentSong?.videoId]);

  async function switchToVideo() {
    if (videoUrl) {
      setMode('video');
      return;
    }
    if (!currentSong) return;
    setLoadingVideo(true);
    try {
      const { videoUrl: url } = await resolveStreamUrls(currentSong.videoId);
      setVideoUrl(url);
      setMode('video');
    } catch {
      Alert.alert('Error', 'Could not load video stream.');
    } finally {
      setLoadingVideo(false);
    }
  }

  const albumStyle = useAnimatedStyle(() => ({
    transform: [{ scale: albumScale.value }],
  }));

  const liked = currentSong ? isLiked(currentSong.videoId) : false;

  function handleLike() {
    if (!currentSong) return;
    if (liked) {
      unlikeSong(currentSong.videoId);
    } else {
      likeSong(currentSong);
    }
  }

  const repeatIcon =
    repeatMode === 'one' ? 'repeat' : repeatMode === 'all' ? 'repeat' : 'repeat-outline';
  const repeatColor =
    repeatMode !== 'off' ? Colors.accent : Colors.textSecondary;

  if (!currentSong) return null;

  return (
    <View style={styles.root}>
      {mode === 'thumbnail' && (
        <>
          <Image
            source={{ uri: currentSong.thumbnail }}
            style={StyleSheet.absoluteFillObject}
            blurRadius={40}
          />
          <LinearGradient
            colors={['rgba(0,0,0,0.3)', 'rgba(0,0,0,0.85)', '#0a0a0a']}
            style={StyleSheet.absoluteFillObject}
          />
        </>
      )}
      {mode === 'video' && <View style={[StyleSheet.absoluteFillObject, styles.videoBg]} />}

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: insets.top + Spacing.md, paddingBottom: insets.bottom + Spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.headerBtn}>
            <Ionicons name="chevron-down" size={28} color={Colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Now Playing</Text>
          <TouchableOpacity
            onPress={() => addToQueue(currentSong)}
            style={styles.headerBtn}
          >
            <Ionicons name="add-circle-outline" size={26} color={Colors.textPrimary} />
          </TouchableOpacity>
        </View>

        {/* Mode Toggle */}
        <View style={styles.modeToggle}>
          <TouchableOpacity
            style={[styles.modeBtn, mode === 'thumbnail' && styles.modeBtnActive]}
            onPress={() => setMode('thumbnail')}
          >
            <Ionicons
              name="musical-notes"
              size={14}
              color={mode === 'thumbnail' ? Colors.background : Colors.textSecondary}
            />
            <Text style={[styles.modeBtnText, mode === 'thumbnail' && styles.modeBtnTextActive]}>
              Music
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeBtn, mode === 'video' && styles.modeBtnActive]}
            onPress={switchToVideo}
          >
            {loadingVideo ? (
              <ActivityIndicator size="small" color={Colors.textSecondary} />
            ) : (
              <Ionicons
                name="videocam"
                size={14}
                color={mode === 'video' ? Colors.background : Colors.textSecondary}
              />
            )}
            <Text style={[styles.modeBtnText, mode === 'video' && styles.modeBtnTextActive]}>
              Video
            </Text>
          </TouchableOpacity>
        </View>

        {/* Artwork / Video */}
        <View style={styles.artworkContainer}>
          {mode === 'thumbnail' ? (
            <Animated.View style={[styles.artworkWrapper, albumStyle]}>
              <Image
                source={{ uri: currentSong.thumbnail }}
                style={styles.artwork}
                resizeMode="cover"
              />
            </Animated.View>
          ) : videoUrl ? (
            <VideoPlayer uri={videoUrl} isPlaying={isPlaying} />
          ) : (
            <View style={styles.videoPlaceholder}>
              <ActivityIndicator color={Colors.accent} />
            </View>
          )}
        </View>

        {/* Song Info */}
        <View style={styles.songInfo}>
          <View style={styles.songInfoText}>
            <Text style={styles.songTitle} numberOfLines={2}>
              {currentSong.title}
            </Text>
            <Text style={styles.songAuthor}>{currentSong.author}</Text>
          </View>
          <TouchableOpacity onPress={handleLike} style={styles.likeBtn}>
            <Ionicons
              name={liked ? 'heart' : 'heart-outline'}
              size={28}
              color={liked ? Colors.accent : Colors.textSecondary}
            />
          </TouchableOpacity>
        </View>

        {/* SeekBar */}
        <View style={styles.seekBarWrapper}>
          <SeekBar position={position} duration={duration} onSeek={seekTo} />
        </View>

        {/* Controls */}
        <View style={styles.controls}>
          <TouchableOpacity onPress={toggleShuffle}>
            <Ionicons
              name={shuffleMode ? 'shuffle' : 'shuffle-outline'}
              size={24}
              color={shuffleMode ? Colors.accent : Colors.textSecondary}
            />
          </TouchableOpacity>

          <TouchableOpacity onPress={previous} style={styles.controlBtn}>
            <Ionicons name="play-skip-back" size={32} color={Colors.textPrimary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.playButton}
            onPress={() => (isPlaying ? pause() : resume())}
          >
            {isLoading ? (
              <ActivityIndicator color={Colors.background} size="large" />
            ) : (
              <Ionicons
                name={isPlaying ? 'pause' : 'play'}
                size={34}
                color={Colors.background}
                style={isPlaying ? {} : { marginLeft: 3 }}
              />
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={next} style={styles.controlBtn}>
            <Ionicons name="play-skip-forward" size={32} color={Colors.textPrimary} />
          </TouchableOpacity>

          <TouchableOpacity onPress={toggleRepeat}>
            <View>
              <Ionicons name={repeatIcon} size={24} color={repeatColor} />
              {repeatMode === 'one' && (
                <View style={styles.repeatOneBadge}>
                  <Text style={styles.repeatOneText}>1</Text>
                </View>
              )}
            </View>
          </TouchableOpacity>
        </View>

        {/* Volume */}
        <View style={styles.volumeRow}>
          <Ionicons name="volume-low" size={20} color={Colors.textMuted} />
          <Slider
            style={styles.volumeSlider}
            minimumValue={0}
            maximumValue={1}
            value={volume}
            onValueChange={setVolume}
            minimumTrackTintColor={Colors.accent}
            maximumTrackTintColor={Colors.border}
            thumbTintColor={Colors.accent}
          />
          <Ionicons name="volume-high" size={20} color={Colors.textMuted} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  videoBg: {
    backgroundColor: '#000',
  },
  scroll: {
    paddingHorizontal: Spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
  },
  headerBtn: {
    padding: Spacing.sm,
  },
  headerTitle: {
    color: Colors.textPrimary,
    fontSize: FontSizes.md,
    fontWeight: '600',
    letterSpacing: 1,
  },
  modeToggle: {
    flexDirection: 'row',
    backgroundColor: Colors.elevated,
    borderRadius: Radius.pill,
    padding: 4,
    alignSelf: 'center',
    marginBottom: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    gap: 6,
  },
  modeBtnActive: {
    backgroundColor: Colors.accent,
  },
  modeBtnText: {
    color: Colors.textSecondary,
    fontSize: FontSizes.sm,
    fontWeight: '600',
  },
  modeBtnTextActive: {
    color: Colors.background,
  },
  artworkContainer: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  artworkWrapper: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.8,
    shadowRadius: 30,
    elevation: 20,
  },
  artwork: {
    width: SCREEN_WIDTH - Spacing.xl * 4,
    height: SCREEN_WIDTH - Spacing.xl * 4,
    borderRadius: Radius.lg,
    backgroundColor: Colors.elevated,
  },
  videoPlaceholder: {
    width: SCREEN_WIDTH - Spacing.xl * 2,
    aspectRatio: 16 / 9,
    backgroundColor: Colors.elevated,
    borderRadius: Radius.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  songInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  songInfoText: {
    flex: 1,
  },
  songTitle: {
    color: Colors.textPrimary,
    fontSize: FontSizes.lg,
    fontWeight: '700',
    marginBottom: 4,
  },
  songAuthor: {
    color: Colors.textSecondary,
    fontSize: FontSizes.sm,
  },
  likeBtn: {
    padding: Spacing.sm,
  },
  seekBarWrapper: {
    marginBottom: Spacing.md,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xl,
  },
  controlBtn: {},
  playButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
  repeatOneBadge: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    backgroundColor: Colors.accent,
    borderRadius: 6,
    width: 12,
    height: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  repeatOneText: {
    color: Colors.background,
    fontSize: 8,
    fontWeight: '700',
  },
  volumeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  volumeSlider: {
    flex: 1,
    marginHorizontal: Spacing.sm,
  },
});
