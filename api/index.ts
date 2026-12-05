// Pure TypeScript DES-ECB Implementation & JioSaavn JSON API Handler

const IP = [
  58, 50, 42, 34, 26, 18, 10, 2, 60, 52, 44, 36, 28, 20, 12, 4,
  62, 54, 46, 38, 30, 22, 14, 6, 64, 56, 48, 40, 32, 24, 16, 8,
  57, 49, 41, 33, 25, 17, 9, 1, 59, 51, 43, 35, 27, 19, 11, 3,
  61, 53, 45, 37, 29, 21, 13, 5, 63, 55, 47, 39, 31, 23, 15, 7,
];

const FP = [
  40, 8, 48, 16, 56, 24, 64, 32, 39, 7, 47, 15, 55, 23, 63, 31,
  38, 6, 46, 14, 54, 22, 62, 30, 37, 5, 45, 13, 53, 21, 61, 29,
  36, 4, 44, 12, 52, 20, 60, 28, 35, 3, 43, 11, 51, 19, 59, 27,
  34, 2, 42, 10, 50, 18, 58, 26, 33, 1, 41, 9, 49, 17, 57, 25,
];

const PC1 = [
  57, 49, 41, 33, 25, 17, 9, 1, 58, 50, 42, 34, 26, 18, 10, 2,
  59, 51, 43, 35, 27, 19, 11, 3, 60, 52, 44, 36, 63, 55, 47, 39,
  31, 23, 15, 7, 62, 54, 46, 38, 30, 22, 14, 6, 61, 53, 45, 37,
  29, 21, 13, 5, 28, 20, 12, 4,
];

const PC2 = [
  14, 17, 11, 24, 1, 5, 3, 28, 15, 6, 21, 10, 23, 19, 12, 4,
  26, 8, 16, 7, 27, 20, 13, 2, 41, 52, 31, 37, 47, 55, 30, 40,
  51, 45, 33, 48, 44, 49, 39, 56, 34, 53, 46, 42, 50, 36, 29, 32,
];

const SHIFTS = [1, 1, 2, 2, 2, 2, 2, 2, 1, 2, 2, 2, 2, 2, 2, 1];

const E = [
  32, 1, 2, 3, 4, 5, 4, 5, 6, 7, 8, 9, 8, 9, 10, 11, 12, 13,
  12, 13, 14, 15, 16, 17, 16, 17, 18, 19, 20, 21, 20, 21, 22, 23, 24, 25,
  24, 25, 26, 27, 28, 29, 28, 29, 30, 31, 32, 1,
];

const S_BOXES = [
  [14, 4, 13, 1, 2, 15, 11, 8, 3, 10, 6, 12, 5, 9, 0, 7, 0, 15, 7, 4, 14, 2, 13, 1, 10, 6, 12, 11, 9, 5, 3, 8, 4, 1, 14, 8, 13, 6, 2, 11, 15, 12, 9, 7, 3, 10, 5, 0, 15, 12, 8, 2, 4, 9, 1, 7, 5, 11, 3, 14, 10, 0, 6, 13],
  [15, 1, 8, 14, 6, 11, 3, 4, 9, 7, 2, 13, 12, 0, 5, 10, 3, 13, 4, 7, 15, 2, 8, 14, 12, 0, 1, 10, 6, 9, 11, 5, 0, 14, 7, 11, 10, 4, 13, 1, 5, 8, 12, 6, 9, 3, 2, 15, 13, 8, 10, 1, 3, 15, 4, 2, 11, 6, 7, 12, 0, 5, 14, 9],
  [10, 0, 9, 14, 6, 3, 15, 5, 1, 13, 12, 7, 11, 4, 2, 8, 13, 7, 0, 9, 3, 4, 6, 10, 2, 8, 5, 14, 12, 11, 15, 1, 13, 6, 4, 9, 8, 15, 3, 0, 11, 1, 2, 12, 5, 10, 14, 7, 1, 10, 13, 0, 6, 9, 8, 7, 4, 15, 14, 3, 11, 5, 2, 12],
  [7, 13, 14, 3, 0, 6, 9, 10, 1, 2, 8, 5, 11, 12, 4, 15, 13, 8, 11, 5, 6, 15, 0, 3, 4, 7, 2, 12, 1, 10, 14, 9, 10, 6, 9, 0, 12, 11, 7, 13, 15, 1, 3, 14, 5, 2, 8, 4, 3, 15, 0, 6, 10, 1, 13, 8, 9, 4, 5, 11, 12, 7, 2, 14],
  [2, 12, 4, 1, 7, 10, 11, 6, 8, 5, 3, 15, 13, 0, 14, 9, 14, 11, 2, 12, 4, 7, 13, 1, 5, 0, 15, 10, 3, 9, 8, 6, 4, 2, 1, 11, 10, 13, 7, 8, 15, 9, 12, 5, 6, 3, 0, 14, 11, 8, 12, 7, 1, 14, 2, 13, 6, 15, 0, 9, 10, 4, 5, 3],
  [12, 1, 10, 15, 9, 2, 6, 8, 0, 13, 3, 4, 14, 7, 5, 11, 10, 15, 4, 2, 7, 12, 9, 5, 6, 1, 13, 14, 0, 11, 3, 8, 9, 14, 15, 5, 2, 8, 12, 3, 7, 0, 4, 10, 1, 13, 11, 6, 4, 3, 2, 12, 9, 5, 15, 10, 11, 14, 1, 7, 6, 0, 8, 13],
  [4, 11, 2, 14, 15, 0, 8, 13, 3, 12, 9, 7, 5, 10, 6, 1, 13, 0, 11, 7, 4, 9, 1, 10, 14, 3, 5, 12, 2, 15, 8, 6, 1, 4, 11, 13, 12, 3, 7, 14, 10, 15, 6, 8, 0, 5, 9, 2, 6, 11, 13, 8, 1, 4, 10, 7, 9, 5, 0, 15, 14, 2, 3, 12],
  [13, 2, 8, 4, 6, 15, 11, 1, 10, 9, 3, 14, 5, 0, 12, 7, 1, 15, 13, 8, 10, 3, 7, 4, 12, 5, 6, 11, 0, 14, 9, 2, 7, 11, 4, 1, 9, 12, 14, 2, 0, 6, 10, 13, 15, 3, 5, 8, 2, 1, 14, 7, 4, 10, 8, 13, 15, 12, 9, 0, 3, 5, 6, 11],
];

const P = [
  16, 7, 20, 21, 29, 12, 28, 17, 1, 15, 23, 26, 5, 18, 31, 10,
  2, 8, 24, 14, 32, 27, 3, 9, 19, 13, 30, 6, 22, 11, 4, 25,
];

function getBit(bytes: Uint8Array, bitIndex1Based: number): number {
  const byteIndex = (bitIndex1Based - 1) >> 3;
  const bitOffset = 7 - ((bitIndex1Based - 1) & 7);
  return (bytes[byteIndex] >> bitOffset) & 1;
}

function permute(src: Uint8Array, table: number[]): Uint8Array {
  const outBytes = new Uint8Array(Math.ceil(table.length / 8));
  for (let i = 0; i < table.length; i++) {
    const bit = getBit(src, table[i]);
    const byteIndex = i >> 3;
    const bitOffset = 7 - (i & 7);
    outBytes[byteIndex] |= bit << bitOffset;
  }
  return outBytes;
}

function generateSubkeys(keyBytes: Uint8Array): Uint8Array[] {
  const key56 = permute(keyBytes, PC1);
  let c = 0;
  let d = 0;
  for (let i = 1; i <= 28; i++) {
    c = (c << 1) | getBit(key56, i);
    d = (d << 1) | getBit(key56, i + 28);
  }

  const subkeys: Uint8Array[] = [];
  for (let round = 0; round < 16; round++) {
    const shift = SHIFTS[round];
    c = ((c << shift) | (c >>> (28 - shift))) & 0x0fffffff;
    d = ((d << shift) | (d >>> (28 - shift))) & 0x0fffffff;

    const cd = new Uint8Array(7);
    for (let i = 0; i < 28; i++) {
      const bitC = (c >> (27 - i)) & 1;
      const bitD = (d >> (27 - i)) & 1;
      cd[i >> 3] |= bitC << (7 - (i & 7));
      const idxD = i + 28;
      cd[idxD >> 3] |= bitD << (7 - (idxD & 7));
    }
    subkeys.push(permute(cd, PC2));
  }
  return subkeys;
}

function feistel(rBytes: Uint8Array, subkey: Uint8Array): Uint8Array {
  const expanded = permute(rBytes, E);
  const xored = new Uint8Array(6);
  for (let i = 0; i < 6; i++) xored[i] = expanded[i] ^ subkey[i];

  const sBoxOutput = new Uint8Array(4);
  for (let i = 0; i < 8; i++) {
    const bitStart = i * 6 + 1;
    const b1 = getBit(xored, bitStart);
    const b2 = getBit(xored, bitStart + 1);
    const b3 = getBit(xored, bitStart + 2);
    const b4 = getBit(xored, bitStart + 3);
    const b5 = getBit(xored, bitStart + 4);
    const b6 = getBit(xored, bitStart + 5);
    const row = (b1 << 1) | b6;
    const col = (b2 << 3) | (b3 << 2) | (b4 << 1) | b5;
    const val = S_BOXES[i][row * 16 + col];
    const byteIdx = i >> 1;
    sBoxOutput[byteIdx] |= i % 2 === 0 ? val << 4 : val;
  }
  return permute(sBoxOutput, P);
}

function decryptBlock(block: Uint8Array, reversedSubkeys: Uint8Array[]): Uint8Array {
  const ip = permute(block, IP);
  let l = ip.slice(0, 4);
  let r = ip.slice(4, 8);
  for (let round = 0; round < 16; round++) {
    const f = feistel(r, reversedSubkeys[round]);
    const nextR = new Uint8Array(4);
    for (let i = 0; i < 4; i++) nextR[i] = l[i] ^ f[i];
    l = r;
    r = nextR;
  }
  const preOutput = new Uint8Array(8);
  preOutput.set(r, 0);
  preOutput.set(l, 4);
  return permute(preOutput, FP);
}

const DEFAULT_REVERSED_SUBKEYS = [
  ...generateSubkeys(new TextEncoder().encode('38346591')),
].reverse();

function base64ToBytes(base64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(base64, 'base64'));
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function decryptMediaUrl(encryptedMediaUrl: string): string {
  if (!encryptedMediaUrl) return '';
  try {
    const cipherBytes = base64ToBytes(encryptedMediaUrl);
    if (cipherBytes.length % 8 !== 0) return '';

    const plainBytes = new Uint8Array(cipherBytes.length);
    for (let i = 0; i < cipherBytes.length; i += 8) {
      plainBytes.set(decryptBlock(cipherBytes.subarray(i, i + 8), DEFAULT_REVERSED_SUBKEYS), i);
    }

    const padLen = plainBytes[plainBytes.length - 1];
    let unpaddedLength = plainBytes.length;
    if (padLen >= 1 && padLen <= 8) {
      let valid = true;
      for (let i = plainBytes.length - padLen; i < plainBytes.length; i++) {
        if (plainBytes[i] !== padLen) {
          valid = false;
          break;
        }
      }
      if (valid) unpaddedLength = plainBytes.length - padLen;
    }

    return new TextDecoder()
      .decode(plainBytes.subarray(0, unpaddedLength))
      .trim()
      .replace('http:', 'https:')
      .replace(/(_\d+)?\.mp4$/, '_160.mp4');
  } catch {
    return '';
  }
}

interface SaavnSong {
  id: string;
  title?: string;
  subtitle?: string;
  image?: string;
  more_info?: {
    album?: string;
    duration?: string | number;
    encrypted_media_url?: string;
    artistMap?: {
      primary_artists?: { name: string }[];
    };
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

interface NodeReq {
  url?: string;
  query?: { q?: string | string[] };
}

interface NodeRes {
  setHeader(name: string, value: string): void;
  status(code: number): { send(body: string): void };
}

const clean = (s = '') =>
  s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;/g, "'");

const mapSongs = (songs: SaavnSong[]): Track[] =>
  songs
    .map((s) => {
      const info = s.more_info ?? {};
      const src = decryptMediaUrl(info.encrypted_media_url || '');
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
  const baseUrl = 'https://www.jiosaavn.com/api.php?_format=json&_marker=0&api_version=4&ctx=web6dot0';
  const res = await fetch(`${baseUrl}&${new URLSearchParams(params).toString()}`, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
  });
  if (!res.ok) throw new Error(`JioSaavn API error: ${res.status}`);
  return res.json();
};

export default async function handler(req: Request | NodeReq, res?: NodeRes) {
  let query = '';
  if ('query' in req && req.query?.q) {
    query = String(Array.isArray(req.query.q) ? req.query.q[0] : req.query.q).trim();
  } else if (req.url) {
    query = new URL(req.url, 'http://localhost').searchParams.get('q')?.trim() || '';
  }

  const sendJson = (statusCode: number, body: unknown) => {
    const payload = JSON.stringify(body);
    if (res && typeof res.status === 'function') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.status(statusCode).send(payload);
      return;
    }
    return new Response(payload, {
      status: statusCode,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Access-Control-Allow-Origin': '*',
      },
    });
  };

  if (!query) return sendJson(200, []);

  try {
    const allSearchData = (await fetchJioSaavn({
      __call: 'autocomplete.get',
      query,
    })) as { artists?: { data?: { id: string; title: string }[] } };

    const topArtist = allSearchData.artists?.data?.[0];
    const isArtistSearch =
      topArtist &&
      (topArtist.title.toLowerCase() === query.toLowerCase() ||
        query.toLowerCase().includes(topArtist.title.toLowerCase()));

    let tracks: Track[] = [];
    if (isArtistSearch) {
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

    return sendJson(200, tracks);
  } catch (error) {
    return sendJson(500, {
      error: error instanceof Error ? error.message : 'Internal Server Error',
    });
  }
}