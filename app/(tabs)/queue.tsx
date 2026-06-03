import React from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Image,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, FontSizes, Spacing, Radius } from '../../constants/theme';
import { usePlayer } from '../../hooks/usePlayer';
import { Song, formatDuration } from '../../services/invidious';

export default function QueueScreen() {
  const insets = useSafeAreaInsets();
  const { queue, currentIndex, currentSong, isPlaying, play, removeFromQueue } = usePlayer();

  function handleRemove(index: number) {
    if (index === currentIndex) {
      Alert.alert('Cannot Remove', 'Cannot remove the currently playing song from queue.');
      return;
    }
    removeFromQueue(index);
  }

  const renderItem = ({ item, index }: { item: Song; index: number }) => {
    const isActive = index === currentIndex;

    return (
      <TouchableOpacity
        style={[styles.item, isActive && styles.itemActive]}
        onPress={() => !isActive && play(item, queue)}
        activeOpacity={0.7}
      >
        {isActive && (
          <View style={styles.playingIndicator}>
            <Ionicons
              name={isPlaying ? 'pause' : 'play'}
              size={16}
              color={Colors.accent}
            />
          </View>
        )}
        {!isActive && (
          <Text style={styles.indexText}>{index + 1}</Text>
        )}

        <Image source={{ uri: item.thumbnail }} style={styles.thumbnail} />

        <View style={styles.info}>
          <Text style={[styles.title, isActive && { color: Colors.accent }]} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={styles.author} numberOfLines={1}>
            {item.author}
          </Text>
          <Text style={styles.duration}>{formatDuration(item.lengthSeconds)}</Text>
        </View>

        {!isActive && (
          <TouchableOpacity
            onPress={() => handleRemove(index)}
            style={styles.removeBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="close" size={20} color={Colors.textMuted} />
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    );
  };

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="list-outline" size={56} color={Colors.textMuted} />
      <Text style={styles.emptyTitle}>Queue is empty</Text>
      <Text style={styles.emptySubtitle}>
        Play a song or tap + on any song to add it to the queue.
      </Text>
    </View>
  );

  const renderHeader = () =>
    queue.length > 0 ? (
      <View style={styles.headerRow}>
        <Text style={styles.headerTitle}>{queue.length} songs in queue</Text>
        {currentSong && (
          <Text style={styles.headerSub}>Now: {currentSong.title}</Text>
        )}
      </View>
    ) : null;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <FlatList
        data={queue}
        keyExtractor={(item, idx) => `${item.videoId}-${idx}`}
        renderItem={renderItem}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  listContent: {
    padding: Spacing.lg,
    flexGrow: 1,
  },
  headerRow: {
    marginBottom: Spacing.lg,
  },
  headerTitle: {
    color: Colors.textPrimary,
    fontSize: FontSizes.lg,
    fontWeight: '700',
  },
  headerSub: {
    color: Colors.textMuted,
    fontSize: FontSizes.xs,
    marginTop: 4,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: Radius.md,
    marginBottom: Spacing.sm,
    padding: Spacing.md,
  },
  itemActive: {
    backgroundColor: Colors.elevated,
    borderWidth: 1,
    borderColor: Colors.accent + '44',
  },
  playingIndicator: {
    width: 28,
    alignItems: 'center',
  },
  indexText: {
    width: 28,
    textAlign: 'center',
    color: Colors.textMuted,
    fontSize: FontSizes.sm,
  },
  thumbnail: {
    width: 52,
    height: 52,
    borderRadius: Radius.sm,
    backgroundColor: Colors.elevated,
    marginRight: Spacing.md,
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
  removeBtn: {
    padding: Spacing.sm,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 100,
    gap: Spacing.md,
    paddingHorizontal: Spacing.xl,
  },
  emptyTitle: {
    color: Colors.textPrimary,
    fontSize: FontSizes.lg,
    fontWeight: '700',
  },
  emptySubtitle: {
    color: Colors.textSecondary,
    fontSize: FontSizes.sm,
    textAlign: 'center',
  },
});
