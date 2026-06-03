import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, FontSizes, Spacing, Radius } from '../../constants/theme';
import { SongCard } from '../../components/SongCard';
import { usePlayer } from '../../hooks/usePlayer';

type Tab = 'liked' | 'history';

export default function LibraryScreen() {
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<Tab>('liked');
  const { likedSongs, history, clearHistory } = usePlayer();

  const data = activeTab === 'liked' ? likedSongs : history;

  function handleClearHistory() {
    Alert.alert('Clear History', 'Are you sure you want to clear your listening history?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: clearHistory },
    ]);
  }

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Ionicons
        name={activeTab === 'liked' ? 'heart-outline' : 'time-outline'}
        size={56}
        color={Colors.textMuted}
      />
      <Text style={styles.emptyTitle}>
        {activeTab === 'liked' ? 'No liked songs yet' : 'No history yet'}
      </Text>
      <Text style={styles.emptySubtitle}>
        {activeTab === 'liked'
          ? 'Tap the heart on any song to save it here.'
          : 'Songs you play will appear here.'}
      </Text>
    </View>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Tab Selector */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'liked' && styles.tabActive]}
          onPress={() => setActiveTab('liked')}
        >
          <Ionicons
            name="heart"
            size={16}
            color={activeTab === 'liked' ? Colors.background : Colors.textSecondary}
          />
          <Text style={[styles.tabText, activeTab === 'liked' && styles.tabTextActive]}>
            Liked Songs
          </Text>
          {likedSongs.length > 0 && (
            <View style={[styles.badge, activeTab === 'liked' && styles.badgeActive]}>
              <Text style={[styles.badgeText, activeTab === 'liked' && styles.badgeTextActive]}>
                {likedSongs.length}
              </Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'history' && styles.tabActive]}
          onPress={() => setActiveTab('history')}
        >
          <Ionicons
            name="time"
            size={16}
            color={activeTab === 'history' ? Colors.background : Colors.textSecondary}
          />
          <Text style={[styles.tabText, activeTab === 'history' && styles.tabTextActive]}>
            History
          </Text>
          {history.length > 0 && (
            <View style={[styles.badge, activeTab === 'history' && styles.badgeActive]}>
              <Text style={[styles.badgeText, activeTab === 'history' && styles.badgeTextActive]}>
                {history.length}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Clear History Button */}
      {activeTab === 'history' && history.length > 0 && (
        <TouchableOpacity style={styles.clearBtn} onPress={handleClearHistory}>
          <Ionicons name="trash-outline" size={16} color={Colors.danger} />
          <Text style={styles.clearText}>Clear History</Text>
        </TouchableOpacity>
      )}

      <FlatList
        data={data}
        keyExtractor={(item) => item.videoId}
        renderItem={({ item }) => <SongCard song={item} queue={data} />}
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
  tabs: {
    flexDirection: 'row',
    margin: Spacing.lg,
    backgroundColor: Colors.elevated,
    borderRadius: Radius.pill,
    padding: 4,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    gap: 6,
  },
  tabActive: {
    backgroundColor: Colors.accent,
  },
  tabText: {
    color: Colors.textSecondary,
    fontSize: FontSizes.sm,
    fontWeight: '600',
  },
  tabTextActive: {
    color: Colors.background,
  },
  badge: {
    backgroundColor: Colors.border,
    borderRadius: Radius.pill,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  badgeActive: {
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  badgeText: {
    color: Colors.textSecondary,
    fontSize: FontSizes.xs,
    fontWeight: '700',
  },
  badgeTextActive: {
    color: Colors.background,
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
    gap: 6,
    padding: Spacing.sm,
  },
  clearText: {
    color: Colors.danger,
    fontSize: FontSizes.sm,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 80,
    gap: Spacing.md,
    paddingHorizontal: Spacing.xl,
  },
  emptyTitle: {
    color: Colors.textPrimary,
    fontSize: FontSizes.lg,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptySubtitle: {
    color: Colors.textSecondary,
    fontSize: FontSizes.sm,
    textAlign: 'center',
  },
});
