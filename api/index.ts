// Pure TypeScript DES-ECB Implementation & JioSaavn API Handler
// Single self-contained file for 100% reliable Vercel Serverless deployment.

// --- DES Tables ---
const IP = [
  58, 50, 42, 34, 26, 18, 10, 2, 60, 52, 44, 36, 28, 20, 12, 4,
  62, 54, 46, 38, 30, 22, 14, 6, 64, 56, 48, 40, 32, 24, 16, 8,
  57, 49, 41, 33, 25, 17, 9, 1, 59, 51, 43, 35, 27, 19, 11, 3,
  61, 53, 45, 37, 29, 21, 13, 5, 63, 55, 47, 39, 31, 23, 15, 7
];

const FP = [
  40, 8, 48, 16, 56, 24, 64, 32, 39, 7, 47, 15, 55, 23, 63, 31,
  38, 6, 46, 14, 54, 22, 62, 30, 37, 5, 45, 13, 53, 21, 61, 29,
  36, 4, 44, 12, 52, 20, 60, 28, 35, 3, 43, 11, 51, 19, 59, 27,
  34, 2, 42, 10, 50, 18, 58, 26, 33, 1, 41, 9, 49, 17, 57, 25
];

const PC1 = [
  57, 49, 41, 33, 25, 17, 9, 1, 58, 50, 42, 34, 26, 18, 10, 2,
  59, 51, 43, 35, 27, 19, 11, 3, 60, 52, 44, 36, 63, 55, 47, 39,
  31, 23, 15, 7, 62, 54, 46, 38, 30, 22, 14, 6, 61, 53, 45, 37,
  29, 21, 13, 5, 28, 20, 12, 4
];

const PC2 = [
  14, 17, 11, 24, 1, 5, 3, 28, 15, 6, 21, 10, 23, 19, 12, 4,
  26, 8, 16, 7, 27, 20, 13, 2, 41, 52, 31, 37, 47, 55, 30, 40,
  51, 45, 33, 48, 44, 49, 39, 56, 34, 53, 46, 42, 50, 36, 29, 32
];

const SHIFTS = [1, 1, 2, 2, 2, 2, 2, 2, 1, 2, 2, 2, 2, 2, 2, 1];

const E = [
  32, 1, 2, 3, 4, 5, 4, 5, 6, 7, 8, 9, 8, 9, 10, 11, 12, 13,
  12, 13, 14, 15, 16, 17, 16, 17, 18, 19, 20, 21, 20, 21, 22, 23, 24, 25,
  24, 25, 26, 27, 28, 29, 28, 29, 30, 31, 32, 1
];

const S_BOXES = [
  [14, 4, 13, 1, 2, 15, 11, 8, 3, 10, 6, 12, 5, 9, 0, 7, 0, 15, 7, 4, 14, 2, 13, 1, 10, 6, 12, 11, 9, 5, 3, 8, 4, 1, 14, 8, 13, 6, 2, 11, 15, 12, 9, 7, 3, 10, 5, 0, 15, 12, 8, 2, 4, 9, 1, 7, 5, 11, 3, 14, 10, 0, 6, 13],
  [15, 1, 8, 14, 6, 11, 3, 4, 9, 7, 2, 13, 12, 0, 5, 10, 3, 13, 4, 7, 15, 2, 8, 14, 12, 0, 1, 10, 6, 9, 11, 5, 0, 14, 7, 11, 10, 4, 13, 1, 5, 8, 12, 6, 9, 3, 2, 15, 13, 8, 10, 1, 3, 15, 4, 2, 11, 6, 7, 12, 0, 5, 14, 9],
  [10, 0, 9, 14, 6, 3, 15, 5, 1, 13, 12, 7, 11, 4, 2, 8, 13, 7, 0, 9, 3, 4, 6, 10, 2, 8, 5, 14, 12, 11, 15, 1, 13, 6, 4, 9, 8, 15, 3, 0, 11, 1, 2, 12, 5, 10, 14, 7, 1, 10, 13, 0, 6, 9, 8, 7, 4, 15, 14, 3, 11, 5, 2, 12],
  [7, 13, 14, 3, 0, 6, 9, 10, 1, 2, 8, 5, 11, 12, 4, 15, 13, 8, 11, 5, 6, 15, 0, 3, 4, 7, 2, 12, 1, 10, 14, 9, 10, 6, 9, 0, 12, 11, 7, 13, 15, 1, 3, 14, 5, 2, 8, 4, 3, 15, 0, 6, 10, 1, 13, 8, 9, 4, 5, 11, 12, 7, 2, 14],
  [2, 12, 4, 1, 7, 10, 11, 6, 8, 5, 3, 15, 13, 0, 14, 9, 14, 11, 2, 12, 4, 7, 13, 1, 5, 0, 15, 10, 3, 9, 8, 6, 4, 2, 1, 11, 10, 13, 7, 8, 15, 9, 12, 5, 6, 3, 0, 14, 11, 8, 12, 7, 1, 14, 2, 13, 6, 15, 0, 9, 10, 4, 5, 3],
  [12, 1, 10, 15, 9, 2, 6, 8, 0, 13, 3, 4, 14, 7, 5, 11, 10, 15, 4, 2, 7, 12, 9, 5, 6, 1, 13, 14, 0, 11, 3, 8, 9, 14, 15, 5, 2, 8, 12, 3, 7, 0, 4, 10, 1, 13, 11, 6, 4, 3, 2, 12, 9, 5, 15, 10, 11, 14, 1, 7, 6, 0, 8, 13],
  [4, 11, 2, 14, 15, 0, 8, 13, 3, 12, 9, 7, 5, 10, 6, 1, 13, 0, 11, 7, 4, 9, 1, 10, 14, 3, 5, 12, 2, 15, 8, 6, 1, 4, 11, 13, 12, 3, 7, 14, 10, 15, 6, 8, 0, 5, 9, 2, 6, 11, 13, 8, 1, 4, 10, 7, 9, 5, 0, 15, 14, 2, 3, 12],
  [13, 2, 8, 4, 6, 15, 11, 1, 10, 9, 3, 14, 5, 0, 12, 7, 1, 15, 13, 8, 10, 3, 7, 4, 12, 5, 6, 11, 0, 14, 9, 2, 7, 11, 4, 1, 9, 12, 14, 2, 0, 6, 10, 13, 15, 3, 5, 8, 2, 1, 14, 7, 4, 10, 8, 13, 15, 12, 9, 0, 3, 5, 6, 11]
];

const P = [
  16, 7, 20, 21, 29, 12, 28, 17, 1, 15, 23, 26, 5, 18, 31, 10,
  2, 8, 24, 14, 32, 27, 3, 9, 19, 13, 30, 6, 22, 11, 4, 25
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
  for (let i = 0; i < 6; i++) {
    xored[i] = expanded[i] ^ subkey[i];
  }

  const sBoxOutput = new Uint8Array(4);
  for (let i = 0; i < 8; i++) {
    const bitStart = i * 6 + 1;
    let b1 = getBit(xored, bitStart);
    let b2 = getBit(xored, bitStart + 1);
    let b3 = getBit(xored, bitStart + 2);
    let b4 = getBit(xored, bitStart + 3);
    let b5 = getBit(xored, bitStart + 4);
    let b6 = getBit(xored, bitStart + 5);

    const row = (b1 << 1) | b6;
    const col = (b2 << 3) | (b3 << 2) | (b4 << 1) | b5;
    const val = S_BOXES[i][row * 16 + col];

    const byteIdx = i >> 1;
    if (i % 2 === 0) {
      sBoxOutput[byteIdx] |= (val << 4);
    } else {
      sBoxOutput[byteIdx] |= val;
    }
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
    for (let i = 0; i < 4; i++) {
      nextR[i] = l[i] ^ f[i];
    }
    l = r;
    r = nextR;
  }

  const preOutput = new Uint8Array(8);
  preOutput.set(r, 0);
  preOutput.set(l, 4);
  return permute(preOutput, FP);
}

const DEFAULT_KEY_BYTES = new TextEncoder().encode('38346591');
const DEFAULT_SUBKEYS = generateSubkeys(DEFAULT_KEY_BYTES);
const DEFAULT_REVERSED_SUBKEYS = [...DEFAULT_SUBKEYS].reverse();

function base64ToBytes(base64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(base64, 'base64'));
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function decryptMediaUrl(encryptedMediaUrl: string): string {
  if (!encryptedMediaUrl) return "";
  try {
    const cipherBytes = base64ToBytes(encryptedMediaUrl);
    if (cipherBytes.length % 8 !== 0) return "";

    const plainBytes = new Uint8Array(cipherBytes.length);
    for (let i = 0; i < cipherBytes.length; i += 8) {
      const block = cipherBytes.subarray(i, i + 8);
      const decBlock = decryptBlock(block, DEFAULT_REVERSED_SUBKEYS);
      plainBytes.set(decBlock, i);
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

    const decrypted = new TextDecoder().decode(plainBytes.subarray(0, unpaddedLength));
    const finalUrl = decrypted.trim().replace('http:', 'https:');
    return finalUrl.replace(/(_\d+)?\.mp4$/, '_320.mp4');
  } catch (error) {
    console.error('Decryption error:', error);
    return "";
  }
}

// --- Interfaces ---
interface SaavnArtist {
  id: string;
  name: string;
  role?: string;
  image?: string;
  type?: string;
}

interface SaavnSong {
  id: string;
  title: string;
  image: string;
  album: string;
  more_info: {
    duration: string | number;
    encrypted_media_url: string;
    artistMap?: {
      primary_artists?: SaavnArtist[];
    };
  };
}

const renderSongs = (songs: SaavnSong[]): string => {
  return songs.map(song => {
    const encryptedUrl = song.more_info?.encrypted_media_url;
    const decryptedUrl = decryptMediaUrl(encryptedUrl);
    
    if (!decryptedUrl) return '';

    const title = (song.title || '').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
    const artist = song.more_info?.artistMap?.primary_artists?.map(a => a.name).join(', ') || 'Unknown Artist';
    const duration = song.more_info?.duration ? Number(song.more_info.duration) : 0;
    const image = song.image ? song.image.replace('150x150', '500x500') : '/placeholder.svg';

    return `
      <div class="track-item" 
           data-url="${decryptedUrl}" 
           data-title="${encodeURIComponent(title)}" 
           data-artist="${encodeURIComponent(artist)}" 
           data-image="${image}" 
           data-duration="${duration}">
        <div class="track-image-wrapper">
          <img src="${image}" alt="${title}" loading="lazy" />
        </div>
        <div class="track-info">
          <span class="title">${title}</span>
          <span class="artist">${artist}</span>
        </div>
      </div>
    `;
  }).join('');
};

const fetchJioSaavn = async (params: Record<string, string>) => {
  const baseUrl = 'https://www.jiosaavn.com/api.php?_format=json&_marker=0&api_version=4&ctx=web6dot0';
  const urlParams = new URLSearchParams(params);
  const response = await fetch(`${baseUrl}&${urlParams.toString()}`, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/108.0.0.0 Safari/537.36'
    }
  });
  if (!response.ok) throw new Error(`JioSaavn API error: ${response.status}`);
  return response.json();
};

// --- Universal Handler (Node.js Serverless + Edge / Web Standards) ---
export default async function handler(req: any, res?: any) {
  // Extract query parameter safely across Node (req.query/req.url) and Web Request (req.url)
  let query = '';
  try {
    if (req?.query?.q) {
      query = String(req.query.q).trim();
    } else if (req?.url) {
      const parsedUrl = new URL(req.url, 'http://localhost');
      query = parsedUrl.searchParams.get('q')?.trim() || '';
    }
  } catch (e) {
    console.error('URL parse error:', e);
  }

  const sendResponse = (statusCode: number, html: string) => {
    // If standard Node.js serverless response object is present
    if (res && typeof res.status === 'function') {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.status(statusCode).send(html);
      return;
    }
    // Web Standard Response (Edge, Vite, Bun)
    return new Response(html, {
      status: statusCode,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Access-Control-Allow-Origin': '*'
      }
    });
  };

  if (!query) {
    return sendResponse(400, '<div class="empty-state">Missing query parameter "q"</div>');
  }

  try {
    const allSearchData = await fetchJioSaavn({
      '__call': 'autocomplete.get',
      'query': query
    }) as any;

    const topArtist = allSearchData.artists?.data?.[0];
    const isArtistSearch = topArtist && (
      topArtist.title.toLowerCase() === query.toLowerCase() || 
      query.toLowerCase().includes(topArtist.title.toLowerCase())
    );

    let htmlResults = '';

    if (isArtistSearch) {
      const artistData = await fetchJioSaavn({
        '__call': 'artist.getArtistPageDetails',
        'artistId': topArtist.id
      }) as any;

      if (artistData && artistData.topSongs) {
        htmlResults = renderSongs(artistData.topSongs);
      }
    }

    if (!htmlResults) {
      const searchData = await fetchJioSaavn({
        '__call': 'search.getResults',
        'q': query,
        'n': '25'
      }) as { results: SaavnSong[] };
      htmlResults = renderSongs(searchData.results || []);
    }

    if (!htmlResults) {
      return sendResponse(200, '<div class="empty-state">No playable results found.</div>');
    }

    return sendResponse(200, htmlResults);

  } catch (error: any) {
    console.error('Search handler error:', error);
    return sendResponse(500, `<div class="empty-state">Error: ${error.message}</div>`);
  }
}
