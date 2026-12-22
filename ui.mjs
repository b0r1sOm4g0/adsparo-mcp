#!/usr/bin/env node
import http from 'node:http';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { mkdir, chmod, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UI_DIR = path.join(__dirname, 'ui');
const DEFAULT_PORT = Number(process.env.ADSPARO_UI_PORT || 47812);
const SORT_KEYS = new Set(['date_found', 'date_updated', 'totalads']);
const DATE_RANGES = new Set([
  'All time', 'Today', 'Yesterday', 'Last 3 Days', 'Last 7 Days',
  'Last 30 Days', 'This Month', 'Last Month', 'This Year',
]);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
};

function makeId(filePath) {
  return createHash('sha1').update(filePath).digest('hex').slice(0, 12);
}

function parseAdCount(label) {
  const m = String(label || '').match(/(\d+)/);
  return m ? Number(m[1]) : 0;
}

function computeDomains(ads) {
  const groups = new Map();
  for (const ad of ads) {
    let domain = null;
    try { domain = new URL(ad.landing_url).hostname.replace(/^www\./, ''); } catch {}
    if (!domain) continue;
    const g = groups.get(domain) || { domain, ad_ids: [], pages: new Set(), total_ads_sum: 0 };
    g.ad_ids.push(ad.id);
    if (ad.page_name) g.pages.add(ad.page_name);
    g.total_ads_sum += parseAdCount(ad.ad_count_label);
    groups.set(domain, g);
  }
  return [...groups.values()].map(g => ({
    domain: g.domain,
    ad_ids: g.ad_ids,
    pages: [...g.pages],
    total_ads_sum: g.total_ads_sum,
  }));
}

function normalizeRunPayload(raw) {
  let obj = raw;
  if (obj && typeof obj === 'object' && !Array.isArray(obj) && obj.data && typeof obj.data === 'object' && Array.isArray(obj.data.ads)) {
    obj = obj.data;
  }
  if (Array.isArray(obj)) {
    obj = { ads: obj };
  }
  if (!obj || typeof obj !== 'object' || !Array.isArray(obj.ads)) return null;
  const ads = obj.ads.map(a => ({
    ...a,
    ad_count: parseAdCount(a.ad_count_label),
  }));
  const domains = computeDomains(ads);
  return {
    ...obj,
    ads,
    domains,
    loaded_count: obj.loaded_count ?? ads.length,
    collected_at: obj.collected_at || null,
    query: obj.query_aplicada || obj.query || null,
  };
}

async function listJsonFiles(targetPath, depth = 0, out = []) {
  if (depth > 2) return out;
  try {
    const st = await stat(targetPath);
    if (st.isFile() && targetPath.endsWith('.json')) {
      out.push({ filePath: path.resolve(targetPath), mtimeMs: st.mtimeMs });
      return out;
    }
    if (st.isDirectory()) {
      const entries = await readdir(targetPath, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'filtros.json') continue;
        if (entry.name.startsWith('detalhes-') || entry.name.startsWith('details-')) continue;
        await listJsonFiles(path.join(targetPath, entry.name), depth + 1, out);
      }
    }
  } catch {}
  return out;
}

async function listMarkdownFiles(targetPath, depth = 0, out = []) {
  if (depth > 2) return out;
  try {
    const st = await stat(targetPath);
    if (st.isFile() && targetPath.endsWith('.md')) {
      out.push({ filePath: path.resolve(targetPath), mtimeMs: st.mtimeMs });
      return out;
    }
    if (st.isDirectory()) {
      const entries = await readdir(targetPath, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
        await listMarkdownFiles(path.join(targetPath, entry.name), depth + 1, out);
      }
    }
  } catch {}
  return out;
}

export function openInSystemBrowser(url) {
  const cmd = process.platform === 'darwin' ? 'open'
    : process.platform === 'win32' ? 'cmd'
    : 'xdg-open';
  const args = process.platform === 'win32' ? ['/c', 'start', '', url] : [url];
  try {
    const child = execFile(cmd, args, { timeout: 5000 }, () => {});
    child.unref?.();
  } catch {}
}

export async function startUiServer({
  port = DEFAULT_PORT,
  browser = null,
  extraPaths = [],
  dataDir = process.env.ADSPARO_DATA_DIR || path.join(homedir(), '.local/share/adsparo-mcp'),
} = {}) {
  const runsDir = path.join(dataDir, 'runs');
  const detailsDir = path.join(dataDir, 'details');
  const mediaCacheDir = path.join(dataDir, 'media-cache');
  const dossiersDir = path.join(dataDir, 'dossiers');

  const searchRoots = () => {
    const candidates = [
      runsDir,
      ...extraPaths,
      ...(process.env.ADSPARO_UI_DIRS ? process.env.ADSPARO_UI_DIRS.split(path.delimiter).filter(Boolean) : []),
      path.join(process.cwd(), 'pesquisa'),
      path.join(process.cwd(), 'minerar-ofertas', 'pesquisa'),
      path.join(process.cwd(), 'minerar-ofertas', 'evidencias'),
    ];
    return [...new Set(candidates.map(p => path.resolve(p)))];
  };

  const runRegistry = new Map();
  const dossierRegistry = new Map();

  async function scanRuns() {
    runRegistry.clear();
    const seen = new Set();
    const files = [];
    for (const root of searchRoots()) {
      for (const item of await listJsonFiles(root)) {
        if (seen.has(item.filePath)) continue;
        seen.add(item.filePath);
        files.push(item);
      }
    }
    files.sort((a, b) => {
      const aLatest = path.basename(a.filePath) === 'latest.json' ? 1 : 0;
      const bLatest = path.basename(b.filePath) === 'latest.json' ? 1 : 0;
      if (aLatest !== bLatest) return bLatest - aLatest;
      return b.mtimeMs - a.mtimeMs;
    });

    const items = [];
    for (const f of files) {
      try {
        const raw = JSON.parse(await readFile(f.filePath, 'utf8'));
        const norm = normalizeRunPayload(raw);
        if (!norm) continue;
        const id = makeId(f.filePath);
        const relParent = path.basename(path.dirname(f.filePath));
        const base = path.basename(f.filePath);
        const queryTerm = norm.query?.query ? `"${norm.query.query}"` : null;
        const country = norm.query?.country || '';
        const label = base === 'latest.json'
          ? `Última coleta MCP${queryTerm ? ` · ${queryTerm}` : ''}${country ? ` (${country})` : ''}`
          : `${base.replace(/\.json$/, '')}${queryTerm ? ` · ${queryTerm}` : ''} (${relParent})`;
        runRegistry.set(id, { filePath: f.filePath, mtimeMs: f.mtimeMs });
        items.push({
          id,
          label,
          filename: base,
          source_dir: relParent,
          collected_at: norm.collected_at || new Date(f.mtimeMs).toISOString(),
          query: norm.query,
          ads_count: norm.ads.length,
          domains_count: norm.domains.length,
          multi_page_domains: norm.domains.filter(d => d.pages.length >= 2).length,
        });
      } catch {}
    }
    return items;
  }

  async function scanDossiers() {
    dossierRegistry.clear();
    const seen = new Set();
    const files = [];
    for (const root of [dossiersDir, ...searchRoots()]) {
      for (const item of await listMarkdownFiles(root)) {
        if (seen.has(item.filePath)) continue;
        seen.add(item.filePath);
        files.push(item);
      }
    }
    files.sort((a, b) => b.mtimeMs - a.mtimeMs);
    return files.map(f => {
      const id = makeId(f.filePath);
      dossierRegistry.set(id, f.filePath);
      return {
        id,
        name: path.basename(f.filePath),
        folder: path.basename(path.dirname(f.filePath)),
        updated_at: new Date(f.mtimeMs).toISOString(),
      };
    });
  }

  async function enrichAds(ads) {
    let mediaFiles = new Set();
    let detailFiles = new Set();
    try { mediaFiles = new Set(await readdir(mediaCacheDir)); } catch {}
    try { detailFiles = new Set(await readdir(detailsDir)); } catch {}

    return ads.map(ad => {
      const safeId = /^\d{1,30}$/.test(ad.id || '') ? ad.id : null;
      let cached = null;
      if (safeId) {
        for (const ext of ['jpg', 'png', 'webp']) {
          if (mediaFiles.has(`${safeId}.${ext}`)) {
            cached = `/api/media/${safeId}.${ext}`;
            break;
          }
        }
      }
      return {
        ...ad,
        cached_thumbnail_url: cached,
        has_details: safeId ? detailFiles.has(`${safeId}.json`) : false,
      };
    });
  }

  const sendJson = (res, code, obj) => {
    res.writeHead(code, {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    });
    res.end(JSON.stringify(obj));
  };

  const readJsonBody = async req => {
    let raw = '';
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 1024 * 1024) throw new Error('Payload muito grande.');
    }
    return raw ? JSON.parse(raw) : {};
  };

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, `http://127.0.0.1:${port}`);
      const pathname = url.pathname;

      if (req.method === 'GET' && (pathname === '/' || pathname === '/index.html' || pathname === '/styles.css' || pathname === '/app.js')) {
        const fileName = pathname === '/' ? 'index.html' : pathname.slice(1);
        const target = path.join(UI_DIR, fileName);
        const body = await readFile(target);
        res.writeHead(200, {
          'content-type': MIME[path.extname(fileName)] || 'application/octet-stream',
          'cache-control': 'no-store',
          'x-content-type-options': 'nosniff',
        });
        return res.end(body);
      }

      if (req.method === 'GET' && pathname === '/api/status') {
        const browserStatus = browser ? await browser.status().catch(e => ({ open: false, error: e.message })) : null;
        return sendJson(res, 200, {
          live_enabled: !!browser,
          browser: browserStatus,
          data_dir: dataDir,
        });
      }

      if (req.method === 'GET' && pathname === '/api/runs') {
        const runs = await scanRuns();
        const dossiers = await scanDossiers();
        return sendJson(res, 200, { runs, dossiers });
      }

      if (req.method === 'GET' && pathname === '/api/run') {
        const id = url.searchParams.get('id') || '';
        if (!runRegistry.size) await scanRuns();
        const entry = runRegistry.get(id);
        if (!entry) return sendJson(res, 404, { error: 'Coleta não encontrada.' });
        const raw = JSON.parse(await readFile(entry.filePath, 'utf8'));
        const norm = normalizeRunPayload(raw);
        if (!norm) return sendJson(res, 400, { error: 'Formato JSON inválido.' });
        norm.ads = await enrichAds(norm.ads);
        return sendJson(res, 200, norm);
      }

      if (req.method === 'GET' && pathname === '/api/dossier') {
        const id = url.searchParams.get('id') || '';
        if (!dossierRegistry.size) await scanDossiers();
        const filePath = dossierRegistry.get(id);
        if (!filePath) return sendJson(res, 404, { error: 'Dossiê não encontrado.' });
        const content = await readFile(filePath, 'utf8');
        return sendJson(res, 200, { id, name: path.basename(filePath), content });
      }

      if (req.method === 'POST' && pathname === '/api/dossier') {
        const body = await readJsonBody(req);
        const title = String(body.title || 'dossie-adsparo').toLowerCase().replace(/[^a-z0-9-_]+/g, '-').slice(0, 50) || 'dossie';
        const content = String(body.content || '').slice(0, 200_000);
        if (!content.trim()) return sendJson(res, 400, { error: 'Conteúdo vazio.' });
        await mkdir(dossiersDir, { recursive: true, mode: 0o700 });
        await chmod(dossiersDir, 0o700);
        const file = path.join(dossiersDir, `${new Date().toISOString().slice(0, 10)}-${title}.md`);
        await writeFile(file, content, { mode: 0o600 });
        await chmod(file, 0o600);
        const dossiers = await scanDossiers();
        return sendJson(res, 200, { ok: true, id: makeId(file), dossiers });
      }

      if (req.method === 'GET' && pathname.startsWith('/api/media/')) {
        const fileName = path.basename(pathname.slice('/api/media/'.length));
        if (!/^\d{1,30}\.(jpg|png|webp)$/.test(fileName)) {
          return sendJson(res, 400, { error: 'Arquivo inválido.' });
        }
        const target = path.join(mediaCacheDir, fileName);
        try {
          const buf = await readFile(target);
          res.writeHead(200, {
            'content-type': MIME[path.extname(fileName)] || 'application/octet-stream',
            'cache-control': 'public, max-age=86400',
            'x-content-type-options': 'nosniff',
          });
          return res.end(buf);
        } catch {
          return sendJson(res, 404, { error: 'Mídia não encontrada.' });
        }
      }

      if (req.method === 'GET' && pathname === '/api/details') {
        const adId = url.searchParams.get('id') || '';
        if (!/^\d{1,30}$/.test(adId)) return sendJson(res, 400, { error: 'ID inválido.' });
        try {
          const cached = JSON.parse(await readFile(path.join(detailsDir, `${adId}.json`), 'utf8'));
          return sendJson(res, 200, { found: true, source: 'cache', details: cached });
        } catch {
          return sendJson(res, 200, { found: false, details: null });
        }
      }

      if (req.method === 'POST' && pathname.startsWith('/api/live/')) {
        if (!browser) return sendJson(res, 400, { error: 'Modo ao vivo desativado. Inicie com node ui.mjs --live ou via adsparo_ui.' });
        const action = pathname.slice('/api/live/'.length);
        const body = await readJsonBody(req);

        if (action === 'open') {
          const st = await browser.exclusive(() => browser.open());
          return sendJson(res, 200, st);
        }
        if (action === 'filters') {
          const data = await browser.exclusive(() => browser.filters());
          return sendJson(res, 200, data);
        }
        if (action === 'search') {
          const args = {
            query: String(body.query || '').trim().slice(0, 500),
            search_by: ['description', 'p_title', 'cta_link'].includes(body.search_by) ? body.search_by : 'description',
            country: String(body.country || ''),
            language: String(body.language || ''),
            media_type: ['', '1', '2'].includes(body.media_type) ? body.media_type : '',
            categories: Array.isArray(body.categories) ? body.categories.slice(0, 10).map(String) : [],
            platform: String(body.platform || ''),
            techs: Array.isArray(body.techs) ? body.techs.slice(0, 5).map(String) : [],
            tld: String(body.tld || ''),
            sort_by: SORT_KEYS.has(body.sort_by) ? body.sort_by : 'totalads',
            sort_direction: body.sort_direction === 'asc' ? 'asc' : 'desc',
            date_range: DATE_RANGES.has(body.date_range) ? body.date_range : 'All time',
            min_ads: Math.max(1, Math.min(998, Number(body.min_ads) || 1)),
            max_ads: Math.max(7, Math.min(1000, Number(body.max_ads) || 999)),
            limit: Math.max(1, Math.min(100, Number(body.limit) || 25)),
          };
          if (args.min_ads >= args.max_ads) return sendJson(res, 400, { error: 'min_ads deve ser menor que max_ads.' });
          const data = await browser.exclusive(() => browser.search(args));
          const norm = normalizeRunPayload(data);
          norm.ads = await enrichAds(norm.ads);
          return sendJson(res, 200, norm);
        }
        if (action === 'next') {
          const limit = Math.max(1, Math.min(100, Number(body.limit) || 40));
          const data = await browser.exclusive(() => browser.next(limit));
          const norm = normalizeRunPayload(data);
          norm.ads = await enrichAds(norm.ads);
          return sendJson(res, 200, norm);
        }
        if (action === 'details') {
          const id = String(body.id || '');
          if (!/^\d{1,30}$/.test(id)) return sendJson(res, 400, { error: 'ID inválido.' });
          const data = await browser.exclusive(() => browser.details(id));
          return sendJson(res, 200, { source: 'live', details: data });
        }
        return sendJson(res, 404, { error: 'Ação ao vivo desconhecida.' });
      }

      return sendJson(res, 404, { error: 'Rota não encontrada.' });
    } catch (err) {
      return sendJson(res, 500, { error: err.message || 'Erro interno.' });
    }
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolve);
  });

  const addr = server.address();
  const actualPort = typeof addr === 'object' && addr ? addr.port : port;
  const url = `http://127.0.0.1:${actualPort}`;
  return { server, url, port: actualPort, close: () => new Promise(r => server.close(() => r())) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  const live = args.includes('--live');
  const noOpen = args.includes('--no-open');
  const portFlagIdx = args.indexOf('--port');
  const port = portFlagIdx !== -1 ? Number(args[portFlagIdx + 1]) || DEFAULT_PORT : DEFAULT_PORT;
  const extraPaths = args.filter((a, i) => !a.startsWith('--') && (portFlagIdx === -1 || i !== portFlagIdx + 1));

  let browser = null;
  if (live) {
    const { AdsparoBrowser } = await import('./browser.mjs');
    browser = new AdsparoBrowser();
  }

  const ui = await startUiServer({ port, browser, extraPaths });
  console.log(`Adsparo UI rodando em ${ui.url}${live ? ' (modo ao vivo)' : ''}`);
  if (!noOpen) openInSystemBrowser(ui.url);

  for (const sig of ['SIGINT', 'SIGTERM']) {
    process.on(sig, async () => {
      await ui.close();
      if (browser) await browser.exclusive(() => browser.close()).catch(() => {});
      process.exit(0);
    });
  }
}
