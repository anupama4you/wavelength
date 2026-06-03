import React, { useRef, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av';
import { Colors } from '../constants/theme';

interface VideoPlayerProps {
  uri: string;
  isPlaying: boolean;
  onStatusUpdate?: (status: AVPlaybackStatus) => void;
  onLoad?: (duration: number) => void;
}

export function VideoPlayer({ uri, isPlaying, onStatusUpdate, onLoad }: VideoPlayerProps) {
  const videoRef = useRef<Video>(null);

  useEffect(() => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.playAsync();
    } else {
      videoRef.current.pauseAsync();
    }
  }, [isPlaying]);

  useEffect(() => {
    return () => {
      videoRef.current?.unloadAsync();
    };
  }, []);

  function handleStatus(status: AVPlaybackStatus) {
    onStatusUpdate?.(status);
    if (status.isLoaded && status.durationMillis && onLoad) {
      onLoad(status.durationMillis / 1000);
    }
  }

  return (
    <View style={styles.container}>
      <Video
        ref={videoRef}
        source={{ uri }}
        style={styles.video}
        resizeMode={ResizeMode.CONTAIN}
        shouldPlay={isPlaying}
        onPlaybackStatusUpdate={handleStatus}
        useNativeControls={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#000',
    borderRadius: 8,
    overflow: 'hidden',
  },
  video: {
    flex: 1,
  },
});
