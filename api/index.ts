import { createDecipheriv } from 'node:crypto';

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
    artistMap: {
      primary_artists: SaavnArtist[];
    };
  };
}

interface SaavnAllSearch {
  artists: {
    results: SaavnArtist[];
  };
  songs: {
    results: SaavnSong[];
  };
}

// --- Helper Functions ---

const decryptMediaUrl = (encryptedMediaUrl: string): string => {
  if (!encryptedMediaUrl) return "";
  const algorithm = 'des-ecb';
  const key = Buffer.from('38346591', 'utf8');
  try {
    const decipher = createDecipheriv(algorithm, key, null);
    let decrypted = decipher.update(encryptedMediaUrl, 'base64', 'utf8');
    decrypted += decipher.final('utf8');
    const finalUrl = decrypted.trim().replace('http:', 'https:');
    return finalUrl.replace(/(_\d+)?\.mp4$/, '_320.mp4');
  } catch (error) {
    console.error('Decryption error:', error);
    return "";
  }
};

const renderSongs = (songs: SaavnSong[]): string => {
  return songs.map(song => {
    const encryptedUrl = song.more_info?.encrypted_media_url;
    const decryptedUrl = decryptMediaUrl(encryptedUrl);
    
    if (!decryptedUrl) return '';

    const title = song.title.replace(/&quot;/g, '"').replace(/&amp;/g, '&');
    const artist = song.more_info?.artistMap?.primary_artists?.map(a => a.name).join(', ') || 'Unknown Artist';
    const duration = song.more_info?.duration ? Number(song.more_info.duration) : 0;
    const image = song.image ? song.image.replace('150x150', '500x500') : '';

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

// --- API Route Handler ---

export default async function handler(request: Request) {
  const url = new URL(request.url);
  const query = url.searchParams.get('q')?.trim();

  if (!query) {
    return new Response('<div class="empty-state">Missing query parameter "q"</div>', { 
      status: 400,
      headers: { 'Content-Type': 'text/html', 'Access-Control-Allow-Origin': '*' }
    });
  }

  try {
    // 1. Try a more comprehensive search first to see if it's an artist
    const allSearchData = await fetchJioSaavn({
      '__call': 'autocomplete.get',
      'query': query
    }) as any;

    // Check if the top result is an artist or if there's a strong artist match
    const topArtist = allSearchData.artists?.data?.[0];
    const isArtistSearch = topArtist && (
      topArtist.title.toLowerCase() === query.toLowerCase() || 
      query.toLowerCase().includes(topArtist.title.toLowerCase())
    );

    let htmlResults = '';

    if (isArtistSearch) {
      console.log('Detected artist search for:', topArtist.title);
      // 2. If it's an artist, get their top songs
      // Note: Using search.getArtistResults or similar if needed, 
      // but let's try to get songs directly by artist ID if possible.
      // JioSaavn unofficial API usually has artist.getArtistPageDetails or search.getResults with artist name.
      // We'll use the artist name in a more specific search or get their page.
      const artistData = await fetchJioSaavn({
        '__call': 'artist.getArtistPageDetails',
        'artistId': topArtist.id
      }) as any;

      if (artistData && artistData.topSongs) {
        htmlResults = renderSongs(artistData.topSongs);
      }
    }

    // 3. Fallback to regular search if no artist results or not an artist search
    if (!htmlResults) {
      const searchData = await fetchJioSaavn({
        '__call': 'search.getResults',
        'q': query,
        'n': '25'
      }) as { results: SaavnSong[] };
      htmlResults = renderSongs(searchData.results || []);
    }

    if (!htmlResults) {
      return new Response('<div class="empty-state">No playable results found.</div>', {
        status: 200,
        headers: { 'Content-Type': 'text/html', 'Access-Control-Allow-Origin': '*' }
      });
    }

    return new Response(htmlResults, {
      status: 200,
      headers: { 
        'Content-Type': 'text/html',
        'Access-Control-Allow-Origin': '*'
      }
    });

  } catch (error: any) {
    console.error('Search handler error:', error);
    return new Response(`<div class="empty-state">Error: ${error.message}</div>`, { 
      status: 500,
      headers: { 'Content-Type': 'text/html', 'Access-Control-Allow-Origin': '*' }
    });
  }
}
