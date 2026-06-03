import axios from 'axios';
import { Platform } from 'react-native';

// ─── YouTube Data API v3 (search + metadata) ─────────────────────────────────
// Free tier: 10,000 units/day. Search = 100 units, videos.list = 1 unit.
// Get your key at console.cloud.google.com → YouTube Data API v3.

const YT_API_KEY = process.env.EXPO_PUBLIC_YOUTUBE_API_KEY ?? '';
const YT_BASE = 'https://www.googleapis.com/youtube/v3';

// ─── Piped API (stream URL extraction only) ───────────────────────────────────
// Only called when a song is actually played — not for search/browse.
// On web: routed through the local proxy (run `node proxy.js`) to bypass CORS.
const PIPED_BACKENDS =
  Platform.OS === 'web'
    ? ['http://localhost:3001']
    : [
        'https://pipedapi.adminforge.de',
        'https://api.piped.projectsegfau.lt',
        'https://pipedapi.kavin.rocks',
        'https://pipedapi.reallyaweso.me',
      ];

// ─── YouTube API types ────────────────────────────────────────────────────────

interface YTSearchItem {
  id: { videoId: string };
  snippet: {
    title: string;
    channelTitle: string;
    thumbnails: {
      high?: { url: string };
      medium?: { url: string };
      default?: { url: string };
    };
  };
}

interface YTVideoItem {
  id: string;
  snippet: {
    title: string;
    channelTitle: string;
    thumbnails: {
      high?: { url: string };
      medium?: { url: string };
      default?: { url: string };
    };
  };
  contentDetails: {
    duration: string; // ISO 8601 e.g. "PT4M30S"
  };
}

interface PipedAudioStream {
  url: string;
  mimeType: string;
  bitrate: number;
  videoOnly: boolean;
}

interface PipedVideoStream {
  url: string;
  mimeType: string;
  quality: string;
  videoOnly: boolean;
  height: number;
}

interface PipedStreams {
  audioStreams: PipedAudioStream[];
  videoStreams: PipedVideoStream[];
}

// ─── Public Song type (rest of app uses this) ─────────────────────────────────

export interface Song {
  videoId: string;
  title: string;
  author: string;
  lengthSeconds: number;
  thumbnail: string;
  audioUrl?: string;
  videoUrl?: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function parseISO8601Duration(iso: string): number {
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return 0;
  return (parseInt(m[1] ?? '0') * 3600) +
         (parseInt(m[2] ?? '0') * 60) +
         (parseInt(m[3] ?? '0'));
}

function bestThumbnail(
  thumbnails: YTSearchItem['snippet']['thumbnails']
): string {
  return (
    thumbnails.high?.url ??
    thumbnails.medium?.url ??
    thumbnails.default?.url ??
    ''
  );
}

export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

// ─── YouTube API helpers ──────────────────────────────────────────────────────

async function ytGet<T>(endpoint: string, params: Record<string, string>): Promise<T> {
  if (!YT_API_KEY || YT_API_KEY === 'your_api_key_here') {
    throw new Error(
      'YouTube API key missing. Add EXPO_PUBLIC_YOUTUBE_API_KEY to your .env file.'
    );
  }
  const query = new URLSearchParams({ ...params, key: YT_API_KEY }).toString();
  const res = await axios.get<T>(`${YT_BASE}/${endpoint}?${query}`, { timeout: 10000 });
  return res.data;
}

// Batch-fetch durations for a list of video IDs (1 API unit per call).
async function fetchDurations(ids: string[]): Promise<Record<string, number>> {
  if (ids.length === 0) return {};
  const data = await ytGet<{ items: YTVideoItem[] }>('videos', {
    part: 'contentDetails',
    id: ids.join(','),
    maxResults: '50',
  });
  const map: Record<string, number> = {};
  for (const item of data.items) {
    map[item.id] = parseISO8601Duration(item.contentDetails.duration);
  }
  return map;
}

// ─── Piped stream resolution ──────────────────────────────────────────────────

async function pipedGet<T>(path: string): Promise<T> {
  let lastErr: unknown;
  for (const base of PIPED_BACKENDS) {
    try {
      const res = await axios.get<T>(`${base}${path}`, { timeout: 10000 });
      if (
        res.data &&
        typeof res.data === 'object' &&
        'error' in (res.data as object)
      ) {
        lastErr = new Error((res.data as unknown as { error: string }).error);
        continue;
      }
      return res.data;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr ?? new Error('All Piped backends failed');
}

// ─── Public API functions ─────────────────────────────────────────────────────

export async function searchVideos(query: string): Promise<Song[]> {
  // 1) Search — 100 units
  const searchData = await ytGet<{ items: YTSearchItem[] }>('search', {
    part: 'snippet',
    type: 'video',
    videoCategoryId: '10', // Music category
    q: query,
    maxResults: '25',
  });

  const items = searchData.items.filter((i) => i.id?.videoId);
  const ids = items.map((i) => i.id.videoId);

  // 2) Batch-fetch durations — 1 unit
  const durations = await fetchDurations(ids);

  return items.map((item) => ({
    videoId: item.id.videoId,
    title: item.snippet.title,
    author: item.snippet.channelTitle,
    lengthSeconds: durations[item.id.videoId] ?? 0,
    thumbnail: bestThumbnail(item.snippet.thumbnails),
  }));
}

export async function getTrending(): Promise<Song[]> {
  // Most popular music videos — 1 unit
  const data = await ytGet<{ items: YTVideoItem[] }>('videos', {
    part: 'snippet,contentDetails',
    chart: 'mostPopular',
    videoCategoryId: '10', // Music
    regionCode: 'US',
    maxResults: '25',
  });

  return data.items.map((item) => ({
    videoId: item.id,
    title: item.snippet.title,
    author: item.snippet.channelTitle,
    lengthSeconds: parseISO8601Duration(item.contentDetails.duration),
    thumbnail: bestThumbnail(item.snippet.thumbnails),
  }));
}

export async function resolveStreamUrls(
  videoId: string
): Promise<{ audioUrl: string; videoUrl: string }> {
  const streams = await pipedGet<PipedStreams>(`/streams/${videoId}`);

  const audioStreams = streams.audioStreams
    .filter((s) => !s.videoOnly && s.mimeType.includes('audio'))
    .sort((a, b) => b.bitrate - a.bitrate);

  const videoStreams = streams.videoStreams
    .filter((s) => !s.videoOnly && s.mimeType.includes('video'))
    .sort((a, b) => b.height - a.height);

  return {
    audioUrl: audioStreams[0]?.url ?? '',
    videoUrl: videoStreams[0]?.url ?? '',
  };
}
