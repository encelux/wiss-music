import { createDecipheriv } from 'node:crypto';

interface SaavnSong {
  id: string;
  title?: string;
  subtitle?: string;
  image?: string;
  more_info?: {
    album?: string;
    duration?: string | number;
    encrypted_media_url?: string;
    artistMap?: { primary_artists?: { name: string }[] };
  };
}

interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  srcId: string;
  imgId: string;
}

const KEY = Buffer.from('38346591', 'utf8');
const PROD_ORIGIN = 'https://wiss-music.vercel.app';

const corsHeaders = (req: Request): HeadersInit => {
  const origin = req.headers.get('origin') || '';
  const allowed =
    origin === PROD_ORIGIN || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
      ? origin
      : PROD_ORIGIN;
  return {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    Vary: 'Origin',
  };
};

const decryptId = (enc: string): string => {
  if (!enc) return '';
  try {
    const d = createDecipheriv('des-ecb', KEY, null);
    return (d.update(enc, 'base64', 'utf8') + d.final('utf8'))
      .trim()
      .replace(/^https?:\/\/aac\.saavncdn\.com\/(.*?)_\d+\.mp4$/, '$1');
  } catch {
    return '';
  }
};

const clean = (s = '') =>
  s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;/g, "'");

const mapSongs = (songs: SaavnSong[]): Track[] =>
  songs
    .map((s) => {
      const info = s.more_info ?? {};
      const srcId = decryptId(info.encrypted_media_url || '');
      if (!srcId) return null;
      const artist =
        info.artistMap?.primary_artists?.map((a) => clean(a.name)).join(', ') ||
        clean(s.subtitle?.split(' - ')[0]) ||
        'Unknown Artist';
      const imgId = String(s.image || '').replace(
        /^https?:\/\/c\.saavncdn\.com\/(.*?)-\d+x\d+\.\w+$/,
        '$1',
      );
      return {
        id: s.id,
        title: clean(s.title),
        artist,
        album: clean(info.album),
        duration: Number(info.duration) || 0,
        srcId,
        imgId,
      };
    })
    .filter((t): t is Track => t !== null);

const fetchJioSaavn = async (params: Record<string, string>) => {
  const res = await fetch(
    `https://www.jiosaavn.com/api.php?_format=json&_marker=0&api_version=4&ctx=web6dot0&${new URLSearchParams(params)}`,
    { headers: { 'User-Agent': 'Mozilla/5.0' } },
  );
  if (!res.ok) throw new Error(`JioSaavn API error: ${res.status}`);
  return res.json();
};

export default {
  async fetch(req: Request): Promise<Response> {
    const headers = corsHeaders(req);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });

    const query = new URL(req.url).searchParams.get('q')?.trim() || '';
    if (!query) return Response.json([], { headers });

    try {
      const auto = (await fetchJioSaavn({
        __call: 'autocomplete.get',
        query,
      })) as { artists?: { data?: { id: string; title: string }[] } };

      const topArtist = auto.artists?.data?.[0];
      const isArtist =
        topArtist &&
        (topArtist.title.toLowerCase() === query.toLowerCase() ||
          query.toLowerCase().includes(topArtist.title.toLowerCase()));

      let tracks: Track[] = [];
      if (isArtist) {
        const artistData = (await fetchJioSaavn({
          __call: 'artist.getArtistPageDetails',
          artistId: topArtist.id,
        })) as { topSongs?: SaavnSong[] };
        if (artistData.topSongs) tracks = mapSongs(artistData.topSongs);
      }

      if (!tracks.length) {
        const searchData = (await fetchJioSaavn({
          __call: 'search.getResults',
          q: query,
          n: '25',
        })) as { results?: SaavnSong[] };
        tracks = mapSongs(searchData.results || []);
      }

      return Response.json(tracks, { headers });
    } catch (e) {
      return Response.json(
        { error: e instanceof Error ? e.message : 'Internal Server Error' },
        { status: 500, headers },
      );
    }
  },
};