const FETCH_TIMEOUT_MS = 5000;

async function fetchJson(url: string): Promise<any | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'LifeOS/1.0 (cover lookup)' },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function upscaleItunesArtwork(url: string): string {
  return url.replace(/\/\d+x\d+bb(?=\.)/, '/600x600bb').replace(/\/\d+x\d+(?=\.)/, '/600x600');
}

async function fetchItunesCover(title: string, media: 'movie' | 'tvShow'): Promise<string> {
  const q = encodeURIComponent(title.trim());
  const url = `https://itunes.apple.com/search?term=${q}&media=${media}&limit=1`;
  const data = await fetchJson(url);
  const result = data?.results?.[0];
  const artwork: unknown = result?.artworkUrl100 ?? result?.artworkUrl60;
  if (typeof artwork !== 'string' || !artwork) return '';
  return upscaleItunesArtwork(artwork);
}

async function fetchBookCover(title: string): Promise<string> {
  const q = encodeURIComponent(title.trim());
  const url = `https://openlibrary.org/search.json?title=${q}&limit=1&fields=cover_i`;
  const data = await fetchJson(url);
  const coverId = data?.docs?.[0]?.cover_i;
  if (typeof coverId !== 'number') return '';
  return `https://covers.openlibrary.org/b/id/${coverId}-L.jpg`;
}

export async function fetchFslCover(title: string, type: string): Promise<string> {
  const normalized = title.trim();
  if (!normalized) return '';
  try {
    if (type === 'FILM') return await fetchItunesCover(normalized, 'movie');
    if (type === 'SERIES') return await fetchItunesCover(normalized, 'tvShow');
    if (type === 'BOOK') return await fetchBookCover(normalized);
  } catch {
    return '';
  }
  return '';
}
