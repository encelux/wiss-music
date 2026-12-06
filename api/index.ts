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
  img: string;
  src: string;
}

const KEY = Buffer.from('38346591', 'utf8');
const HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Access-Control-Allow-Origin': '*',
};

const decrypt = (enc: string): string => {
  if (!enc) return '';
  try {
    const decipher = createDecipheriv('des-ecb', KEY, null);
    return (decipher.update(enc, 'base64', 'utf8') + decipher.final('utf8'))
      .trim()
      .replace('http:', 'https:')
      .replace(/(_\d+)?\.mp4$/, '_160.mp4');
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
      const src = decrypt(info.encrypted_media_url || '');
      if (!src) return null;
      const artist =
        info.artistMap?.primary_artists?.map((a) => clean(a.name)).join(', ') ||
        clean(s.subtitle?.split(' - ')[0]) ||
        'Unknown Artist';
      return {
        id: s.id,
        title: clean(s.title),
        artist,
        album: clean(info.album),
        duration: Number(info.duration) || 0,
        img: String(s.image || '').replace('-150x150.', '-500x500.') || '/placeholder.svg',
        src,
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
    const query = new URL(req.url).searchParams.get('q')?.trim() || '';
    if (!query) return Response.json([], { headers: HEADERS });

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

      return Response.json(tracks, { headers: HEADERS });
    } catch (e) {
      return Response.json(
        { error: e instanceof Error ? e.message : 'Internal Server Error' },
        { status: 500, headers: HEADERS },
      );
    }
  },
};