import React from 'react';
import { StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { NowPlaying } from '../components/NowPlaying';

export default function NowPlayingModal() {
  const router = useRouter();

  return <NowPlaying onClose={() => router.back()} />;
}

const styles = StyleSheet.create({});
