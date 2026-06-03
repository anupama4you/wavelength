import React, { useEffect } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Pressable,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Colors, FontSizes, Spacing, Radius } from '../constants/theme';
import { usePlayer } from '../hooks/usePlayer';

export function MiniPlayer() {
  const { currentSong, isPlaying, isLoading, duration, position, pause, resume, next } =
    usePlayer();
  const router = useRouter();
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const opacity = useSharedValue(1);

  useEffect(() => {
    if (currentSong) {
      opacity.value = withTiming(1, { duration: 300 });
    }
  }, [currentSong]);

  const progress = duration > 0 ? position / duration : 0;

  const panGesture = Gesture.Pan()
    .onUpdate((e) => {
      translateX.value = e.translationX;
      translateY.value = Math.max(0, e.translationY);
    })
    .onEnd((e) => {
      if (e.translationX < -80) {
        runOnJS(next)();
      }
      if (e.translationY > 60) {
        runOnJS(pause)();
      }
      translateX.value = withTiming(0);
      translateY.value = withTiming(0);
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value * 0.3 },
      { translateY: translateY.value * 0.3 },
    ],
    opacity: opacity.value,
  }));

  if (!currentSong) return null;

  return (
    <GestureDetector gesture={panGesture}>
      <Animated.View style={[styles.wrapper, animatedStyle]}>
        <Pressable style={styles.container} onPress={() => router.push('/now-playing')}>
          <Image source={{ uri: currentSong.thumbnail }} style={styles.thumbnail} />
          <View style={styles.info}>
            <Text style={styles.title} numberOfLines={1}>
              {currentSong.title}
            </Text>
            <Text style={styles.author} numberOfLines={1}>
              {currentSong.author}
            </Text>
          </View>
          <View style={styles.controls}>
            <TouchableOpacity
              onPress={() => (isPlaying ? pause() : resume())}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              {isLoading ? (
                <Ionicons name="hourglass-outline" size={24} color={Colors.textPrimary} />
              ) : (
                <Ionicons
                  name={isPlaying ? 'pause' : 'play'}
                  size={24}
                  color={Colors.textPrimary}
                />
              )}
            </TouchableOpacity>
            <TouchableOpacity
              onPress={next}
              style={styles.nextBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="play-skip-forward" size={22} color={Colors.textPrimary} />
            </TouchableOpacity>
          </View>
        </Pressable>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: Colors.elevated,
    borderRadius: Radius.md,
    marginHorizontal: Spacing.sm,
    marginBottom: Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.sm,
  },
  thumbnail: {
    width: 44,
    height: 44,
    borderRadius: Radius.sm,
    backgroundColor: Colors.card,
  },
  info: {
    flex: 1,
    marginHorizontal: Spacing.sm,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: FontSizes.sm,
    fontWeight: '600',
  },
  author: {
    color: Colors.textSecondary,
    fontSize: FontSizes.xs,
    marginTop: 2,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  nextBtn: {
    marginLeft: Spacing.md,
  },
  progressTrack: {
    height: 2,
    backgroundColor: Colors.border,
  },
  progressFill: {
    height: 2,
    backgroundColor: Colors.accent,
  },
});
