import { createDecipheriv } from 'node:crypto';
// --- Helper Functions ---
const decryptMediaUrl = (encryptedMediaUrl) => {
    if (!encryptedMediaUrl)
        return "";
    const algorithm = 'des-ecb';
    // Using key from reference: '38346591'
    const key = Buffer.from('38346591', 'utf8');
    try {
        const decipher = createDecipheriv(algorithm, key, null);
        let decrypted = decipher.update(encryptedMediaUrl, 'base64', 'utf8');
        decrypted += decipher.final('utf8');
        // Reference pattern: ensure https and trim based on .mp4
        const finalUrl = decrypted.trim().replace('http:', 'https:');
        // Ensure we get the 320kbps stream if possible
        return finalUrl.replace(/(_\d+)?\.mp4$/, '_320.mp4');
    }
    catch (error) {
        console.error('Decryption error:', error);
        return "";
    }
};
// --- API Route Handler (Vercel Node.js) ---
export default async function handler(request) {
    const url = new URL(request.url);
    const query = url.searchParams.get('q');
    if (!query) {
        return new Response('<div class="empty-state">Missing query parameter "q"</div>', {
            status: 400,
            headers: { 'Content-Type': 'text/html', 'Access-Control-Allow-Origin': '*' }
        });
    }
    const jioSaavnApiUrl = `https://www.jiosaavn.com/api.php?_format=json&_marker=0&api_version=4&ctx=web6dot0&__call=search.getResults&q=${encodeURIComponent(query)}&p=0&n=20`;
    try {
        const response = await fetch(jioSaavnApiUrl, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/108.0.0.0 Safari/537.36'
            }
        });
        if (!response.ok)
            throw new Error('JioSaavn API error');
        const data = await response.json();
        const htmlResults = (data.results || []).map(song => {
            const encryptedUrl = song.more_info?.encrypted_media_url;
            const decryptedUrl = decryptMediaUrl(encryptedUrl);
            if (!decryptedUrl)
                return '';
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
    }
    catch (error) {
        return new Response(`<div class="empty-state">Error: ${error.message}</div>`, {
            status: 500,
            headers: { 'Content-Type': 'text/html', 'Access-Control-Allow-Origin': '*' }
        });
    }
}
