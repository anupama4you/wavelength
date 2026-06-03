import React, {
  createContext,
  useContext,
  useRef,
  useState,
  useCallback,
  useEffect,
} from 'react';
import { Audio, AVPlaybackStatus, InterruptionModeIOS, InterruptionModeAndroid } from 'expo-av';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Song, resolveStreamUrls } from '../services/invidious';

export type RepeatMode = 'off' | 'all' | 'one';

interface PlayerState {
  queue: Song[];
  currentIndex: number;
  currentSong: Song | null;
  isPlaying: boolean;
  isLoading: boolean;
  duration: number;
  position: number;
  volume: number;
  shuffleMode: boolean;
  repeatMode: RepeatMode;
  likedSongs: Song[];
  history: Song[];
  shuffledIndices: number[];
}

interface PlayerContextValue extends PlayerState {
  play: (song: Song, queue?: Song[]) => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  next: () => Promise<void>;
  previous: () => Promise<void>;
  seekTo: (position: number) => Promise<void>;
  setVolume: (level: number) => Promise<void>;
  toggleShuffle: () => void;
  toggleRepeat: () => void;
  addToQueue: (song: Song) => void;
  removeFromQueue: (index: number) => void;
  likeSong: (song: Song) => Promise<void>;
  unlikeSong: (videoId: string) => Promise<void>;
  isLiked: (videoId: string) => boolean;
  clearHistory: () => Promise<void>;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

const LIKED_KEY = 'wavelength_liked';
const HISTORY_KEY = 'wavelength_history';

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const soundRef = useRef<Audio.Sound | null>(null);

  const [queue, setQueue] = useState<Song[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [currentSong, setCurrentSong] = useState<Song | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [duration, setDuration] = useState(0);
  const [position, setPosition] = useState(0);
  const [volume, setVolumeState] = useState(1);
  const [shuffleMode, setShuffleMode] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('off');
  const [likedSongs, setLikedSongs] = useState<Song[]>([]);
  const [history, setHistory] = useState<Song[]>([]);
  const [shuffledIndices, setShuffledIndices] = useState<number[]>([]);

  // Refs so playback callbacks always see latest values without re-registering
  const queueRef = useRef<Song[]>([]);
  const currentIndexRef = useRef(-1);
  const shuffleModeRef = useRef(false);
  const repeatModeRef = useRef<RepeatMode>('off');
  const shuffledIndicesRef = useRef<number[]>([]);
  const volumeRef = useRef(1);

  useEffect(() => { queueRef.current = queue; }, [queue]);
  useEffect(() => { currentIndexRef.current = currentIndex; }, [currentIndex]);
  useEffect(() => { shuffleModeRef.current = shuffleMode; }, [shuffleMode]);
  useEffect(() => { repeatModeRef.current = repeatMode; }, [repeatMode]);
  useEffect(() => { shuffledIndicesRef.current = shuffledIndices; }, [shuffledIndices]);

  useEffect(() => {
    Audio.setAudioModeAsync({
      staysActiveInBackground: true,
      shouldDuckAndroid: true,
      playThroughEarpieceAndroid: false,
      allowsRecordingIOS: false,
      interruptionModeIOS: InterruptionModeIOS.DoNotMix,
      playsInSilentModeIOS: true,
      interruptionModeAndroid: InterruptionModeAndroid.DoNotMix,
    });
    loadPersisted();
  }, []);

  async function loadPersisted() {
    try {
      const [likedRaw, historyRaw] = await Promise.all([
        AsyncStorage.getItem(LIKED_KEY),
        AsyncStorage.getItem(HISTORY_KEY),
      ]);
      if (likedRaw) setLikedSongs(JSON.parse(likedRaw));
      if (historyRaw) setHistory(JSON.parse(historyRaw));
    } catch {}
  }

  function buildShuffledIndices(length: number, currentIdx: number): number[] {
    const indices = Array.from({ length }, (_, i) => i).filter((i) => i !== currentIdx);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    return [currentIdx, ...indices];
  }

  function getNextIndex(idx: number): number {
    const q = queueRef.current;
    const si = shuffledIndicesRef.current;
    const rm = repeatModeRef.current;
    const sm = shuffleModeRef.current;

    if (sm && si.length > 0) {
      const pos = si.indexOf(idx);
      const nextPos = pos + 1;
      if (nextPos >= si.length) return rm === 'all' ? si[0] : -1;
      return si[nextPos];
    }
    if (idx + 1 >= q.length) return rm === 'all' ? 0 : -1;
    return idx + 1;
  }

  function getPrevIndex(idx: number): number {
    const q = queueRef.current;
    const si = shuffledIndicesRef.current;
    const sm = shuffleModeRef.current;

    if (sm && si.length > 0) {
      const pos = si.indexOf(idx);
      if (pos <= 0) return si[si.length - 1];
      return si[pos - 1];
    }
    if (idx - 1 < 0) return q.length - 1;
    return idx - 1;
  }

  function onPlaybackStatusUpdate(status: AVPlaybackStatus) {
    if (!status.isLoaded) return;
    setPosition(status.positionMillis / 1000);
    if (status.durationMillis) setDuration(status.durationMillis / 1000);
    setIsPlaying(status.isPlaying);

    if (status.didJustFinish) {
      handleSongEnd();
    }
  }

  async function handleSongEnd() {
    if (repeatModeRef.current === 'one') {
      await soundRef.current?.replayAsync();
      return;
    }
    const nextIdx = getNextIndex(currentIndexRef.current);
    if (nextIdx === -1) {
      setIsPlaying(false);
      setPosition(0);
      return;
    }
    await loadAndPlay(queueRef.current[nextIdx], queueRef.current, nextIdx);
  }

  async function unloadCurrent() {
    if (soundRef.current) {
      try { await soundRef.current.unloadAsync(); } catch {}
      soundRef.current = null;
    }
  }

  async function loadAndPlay(song: Song, newQueue: Song[], newIndex: number) {
    setIsLoading(true);
    setCurrentSong(song);
    setCurrentIndex(newIndex);
    currentIndexRef.current = newIndex;
    setPosition(0);
    setDuration(0);

    await unloadCurrent();

    try {
      const { audioUrl } = await resolveStreamUrls(song.videoId);
      const resolvedSong = { ...song, audioUrl };

      setQueue((prev) => {
        const updated = [...prev];
        updated[newIndex] = resolvedSong;
        queueRef.current = updated;
        return updated;
      });

      const { sound } = await Audio.Sound.createAsync(
        { uri: audioUrl },
        { shouldPlay: true, volume: volumeRef.current }
      );
      soundRef.current = sound;
      sound.setOnPlaybackStatusUpdate(onPlaybackStatusUpdate);
      setIsPlaying(true);

      saveToHistory(resolvedSong);
    } catch (err) {
      console.warn('Failed to load audio', err);
    } finally {
      setIsLoading(false);
    }
  }

  const play = useCallback(async (song: Song, newQueue?: Song[]) => {
    const targetQueue = newQueue ?? [song];
    const idx = targetQueue.findIndex((s) => s.videoId === song.videoId);
    const safeIdx = idx === -1 ? 0 : idx;

    setQueue(targetQueue);
    queueRef.current = targetQueue;

    if (shuffleModeRef.current) {
      const si = buildShuffledIndices(targetQueue.length, safeIdx);
      setShuffledIndices(si);
      shuffledIndicesRef.current = si;
    }

    await loadAndPlay(song, targetQueue, safeIdx);
  }, []);

  const pause = useCallback(async () => {
    await soundRef.current?.pauseAsync();
    setIsPlaying(false);
  }, []);

  const resume = useCallback(async () => {
    await soundRef.current?.playAsync();
    setIsPlaying(true);
  }, []);

  const next = useCallback(async () => {
    const q = queueRef.current;
    if (q.length === 0) return;
    const nextIdx = getNextIndex(currentIndexRef.current);
    if (nextIdx === -1) return;
    await loadAndPlay(q[nextIdx], q, nextIdx);
  }, []);

  const previous = useCallback(async () => {
    const q = queueRef.current;
    if (q.length === 0) return;

    const status = await soundRef.current?.getStatusAsync();
    const pos = status?.isLoaded ? status.positionMillis / 1000 : 0;

    if (pos > 3) {
      await soundRef.current?.setPositionAsync(0);
      return;
    }
    const prevIdx = getPrevIndex(currentIndexRef.current);
    await loadAndPlay(q[prevIdx], q, prevIdx);
  }, []);

  const seekTo = useCallback(async (pos: number) => {
    await soundRef.current?.setPositionAsync(pos * 1000);
    setPosition(pos);
  }, []);

  const setVolume = useCallback(async (level: number) => {
    volumeRef.current = level;
    setVolumeState(level);
    await soundRef.current?.setVolumeAsync(level);
  }, []);

  const toggleShuffle = useCallback(() => {
    setShuffleMode((prev) => {
      const next = !prev;
      shuffleModeRef.current = next;
      if (next && queueRef.current.length > 0) {
        const si = buildShuffledIndices(queueRef.current.length, currentIndexRef.current);
        setShuffledIndices(si);
        shuffledIndicesRef.current = si;
      }
      return next;
    });
  }, []);

  const toggleRepeat = useCallback(() => {
    setRepeatMode((prev) => {
      const next: RepeatMode = prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off';
      repeatModeRef.current = next;
      return next;
    });
  }, []);

  const addToQueue = useCallback((song: Song) => {
    setQueue((prev) => {
      const next = [...prev, song];
      queueRef.current = next;
      return next;
    });
  }, []);

  const removeFromQueue = useCallback((index: number) => {
    setQueue((prev) => {
      const next = prev.filter((_, i) => i !== index);
      queueRef.current = next;
      return next;
    });
    if (index < currentIndexRef.current) {
      setCurrentIndex((prev) => {
        const next = prev - 1;
        currentIndexRef.current = next;
        return next;
      });
    }
  }, []);

  const likeSong = useCallback(async (song: Song) => {
    setLikedSongs((prev) => {
      if (prev.find((s) => s.videoId === song.videoId)) return prev;
      const next = [song, ...prev];
      AsyncStorage.setItem(LIKED_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const unlikeSong = useCallback(async (videoId: string) => {
    setLikedSongs((prev) => {
      const next = prev.filter((s) => s.videoId !== videoId);
      AsyncStorage.setItem(LIKED_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const isLiked = useCallback(
    (videoId: string) => likedSongs.some((s) => s.videoId === videoId),
    [likedSongs]
  );

  function saveToHistory(song: Song) {
    setHistory((prev) => {
      const filtered = prev.filter((s) => s.videoId !== song.videoId);
      const next = [song, ...filtered].slice(0, 100);
      AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      return next;
    });
  }

  const clearHistory = useCallback(async () => {
    setHistory([]);
    await AsyncStorage.removeItem(HISTORY_KEY);
  }, []);

  const value: PlayerContextValue = {
    queue,
    currentIndex,
    currentSong,
    isPlaying,
    isLoading,
    duration,
    position,
    volume,
    shuffleMode,
    repeatMode,
    likedSongs,
    history,
    shuffledIndices,
    play,
    pause,
    resume,
    next,
    previous,
    seekTo,
    setVolume,
    toggleShuffle,
    toggleRepeat,
    addToQueue,
    removeFromQueue,
    likeSong,
    unlikeSong,
    isLiked,
    clearHistory,
  };

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayerContext(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayerContext must be used within PlayerProvider');
  return ctx;
}
