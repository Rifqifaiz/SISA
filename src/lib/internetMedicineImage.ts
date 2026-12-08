/**
 * Pencari foto obat asli otomatis dari internet (Wikimedia Commons & Wikipedia Indonesia CORS API)
 * bila suatu merek/zat aktif belum tersedia di katalog 87 foto pasar Indonesia lokal.
 * Menyaring diagram rumus kimia 2D/3D agar hanya menampilkan foto fisik obat/kemasan asli;
 * bila tidak ditemukan di internet atau perangkat luring, mengembalikan `null` agar UI memakai ilustrasi SVG.
 */

const CACHE_PREFIX = 'sisa-net-img-v1:';
const memoryCache = new Map<string, string | null>();
const inflight = new Map<string, Promise<string | null>>();

const EXCLUDE_TITLE_RE =
  /(\.svg$|structure|skeletal|formula|molecule|ball[-_\s]?and[-_\s]?stick|spacefill|3d|mechanism|synthesis|pathway|receptor|crystal|logo|icon|flag|portrait)/i;

function readCached(key: string): string | null | undefined {
  if (memoryCache.has(key)) return memoryCache.get(key);
  try {
    const raw = sessionStorage.getItem(CACHE_PREFIX + key);
    if (raw === '__NONE__') {
      memoryCache.set(key, null);
      return null;
    }
    if (raw) {
      memoryCache.set(key, raw);
      return raw;
    }
  } catch {
    /* ignore storage error */
  }
  return undefined;
}

function writeCached(key: string, url: string | null): void {
  memoryCache.set(key, url);
  try {
    sessionStorage.setItem(CACHE_PREFIX + key, url ?? '__NONE__');
  } catch {
    /* ignore storage error */
  }
}

async function queryWikimediaCommons(query: string): Promise<string | null> {
  const q = query.trim();
  if (q.length < 3) return null;
  const endpoint =
    `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6` +
    `&gsrsearch=${encodeURIComponent(`${q} (tablet OR capsule OR blister OR packaging OR syrup OR medicine)`)}` +
    `&gsrlimit=6&prop=imageinfo&iiprop=url|mime&iiurlwidth=420&format=json&origin=*`;

  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), 5500);
  try {
    const res = await fetch(endpoint, { signal: ctrl.signal });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            title?: string;
            imageinfo?: Array<{ thumburl?: string; url?: string; mime?: string }>;
          }
        >;
      };
    };
    const pages = Object.values(data.query?.pages ?? {});
    for (const page of pages) {
      const title = page.title ?? '';
      if (EXCLUDE_TITLE_RE.test(title)) continue;
      const info = page.imageinfo?.[0];
      if (!info) continue;
      const mime = info.mime ?? '';
      if (!/^image\/(jpeg|png|webp)$/i.test(mime)) continue;
      const candidate = info.thumburl || info.url;
      if (candidate && !EXCLUDE_TITLE_RE.test(candidate)) {
        return candidate;
      }
    }
    return null;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

async function queryIndonesianWikipedia(query: string): Promise<string | null> {
  const q = query.trim();
  if (q.length < 3) return null;
  const endpoint =
    `https://id.wikipedia.org/w/api.php?action=query&generator=search` +
    `&gsrsearch=${encodeURIComponent(`${q} obat`)}` +
    `&gsrlimit=3&prop=pageimages&piprop=thumbnail&pithumbsize=420&format=json&origin=*`;

  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), 5000);
  try {
    const res = await fetch(endpoint, { signal: ctrl.signal });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            title?: string;
            thumbnail?: { source?: string };
          }
        >;
      };
    };
    for (const page of Object.values(data.query?.pages ?? {})) {
      const src = page.thumbnail?.source;
      if (!src) continue;
      if (EXCLUDE_TITLE_RE.test(src) || /\.svg(\.png)?$/i.test(src)) continue;
      return src;
    }
    return null;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function fetchInternetMedicineImage(name?: string, active?: string): Promise<string | null> {
  const cleanName = (name ?? '').replace(/\b\d+\s*(mg|ml|mcg|g|%)\b/gi, '').trim();
  const cleanActive = (active ?? '').split(/[+/]/)[0].trim();
  const cacheKey = `${cleanName.toLowerCase()}|${cleanActive.toLowerCase()}`;
  if (!cleanName && !cleanActive) return null;

  const cached = readCached(cacheKey);
  if (cached !== undefined) return cached;

  const existing = inflight.get(cacheKey);
  if (existing) return existing;

  const task = (async () => {
    try {
      if (cleanName) {
        const byBrandCommons = await queryWikimediaCommons(cleanName);
        if (byBrandCommons) {
          writeCached(cacheKey, byBrandCommons);
          return byBrandCommons;
        }
        const byBrandWiki = await queryIndonesianWikipedia(cleanName);
        if (byBrandWiki) {
          writeCached(cacheKey, byBrandWiki);
          return byBrandWiki;
        }
      }
      if (cleanActive && cleanActive.toLowerCase() !== cleanName.toLowerCase()) {
        const byActiveCommons = await queryWikimediaCommons(cleanActive);
        if (byActiveCommons) {
          writeCached(cacheKey, byActiveCommons);
          return byActiveCommons;
        }
      }
      writeCached(cacheKey, null);
      return null;
    } finally {
      inflight.delete(cacheKey);
    }
  })();

  inflight.set(cacheKey, task);
  return task;
}
