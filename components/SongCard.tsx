import React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, FontSizes, Spacing, Radius } from '../constants/theme';
import { Song, formatDuration } from '../services/invidious';
import { usePlayer } from '../hooks/usePlayer';

interface SongCardProps {
  song: Song;
  queue?: Song[];
  showIndex?: boolean;
  index?: number;
  onLongPress?: () => void;
}

export function SongCard({ song, queue, showIndex, index, onLongPress }: SongCardProps) {
  const { play, currentSong, isPlaying, isLoading, addToQueue } = usePlayer();

  const isActive = currentSong?.videoId === song.videoId;

  async function handlePlay() {
    await play(song, queue ?? [song]);
  }

  return (
    <TouchableOpacity
      style={[styles.container, isActive && styles.activeContainer]}
      onPress={handlePlay}
      onLongPress={onLongPress}
      activeOpacity={0.7}
    >
      <View style={styles.left}>
        {showIndex && index !== undefined ? (
          <Text style={[styles.index, isActive && { color: Colors.accent }]}>
            {isActive ? (isPlaying ? '▶' : '❙❙') : index + 1}
          </Text>
        ) : null}
        <View style={styles.thumbnailWrapper}>
          <Image source={{ uri: song.thumbnail }} style={styles.thumbnail} resizeMode="cover" />
          {isActive && isLoading && (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator color={Colors.accent} size="small" />
            </View>
          )}
        </View>
      </View>

      <View style={styles.info}>
        <Text
          style={[styles.title, isActive && { color: Colors.accent }]}
          numberOfLines={2}
        >
          {song.title}
        </Text>
        <Text style={styles.author} numberOfLines={1}>
          {song.author}
        </Text>
        <Text style={styles.duration}>{formatDuration(song.lengthSeconds)}</Text>
      </View>

      <TouchableOpacity
        style={styles.addBtn}
        onPress={() => addToQueue(song)}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons name="add" size={22} color={Colors.textSecondary} />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.card,
    marginBottom: Spacing.sm,
  },
  activeContainer: {
    backgroundColor: Colors.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  index: {
    width: 24,
    textAlign: 'center',
    color: Colors.textSecondary,
    fontSize: FontSizes.sm,
    marginRight: Spacing.sm,
  },
  thumbnailWrapper: {
    position: 'relative',
  },
  thumbnail: {
    width: 56,
    height: 56,
    borderRadius: Radius.sm,
    backgroundColor: Colors.elevated,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.overlay,
    borderRadius: Radius.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  info: {
    flex: 1,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: FontSizes.sm,
    fontWeight: '600',
    marginBottom: 2,
  },
  author: {
    color: Colors.textSecondary,
    fontSize: FontSizes.xs,
    marginBottom: 2,
  },
  duration: {
    color: Colors.textMuted,
    fontSize: FontSizes.xs,
  },
  addBtn: {
    padding: Spacing.sm,
  },
});
