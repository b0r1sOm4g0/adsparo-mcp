const I18N = {
  pt: {
    subtitle: 'Painel local de inteligência competitiva',
    selectRun: 'Coleta',
    importJson: '+ Importar JSON',
    privacyOff: 'Privado: Off',
    privacyOn: 'Privado: On',
    liveSearchTitle: 'Busca ao vivo no Adsparo',
    openChromium: 'Abrir / Conferir Chromium',
    loadMore: 'Carregar mais (Load More)',
    runSearch: 'Pesquisar',
    kpiAds: 'Anúncios carregados',
    kpiScaled: 'Escalados (10+ ads)',
    kpiDomains: 'Domínios únicos',
    kpiMulti: 'Alertas Multi-Página',
    kpiMultiHint: 'Domínios com 2+ páginas anunciando',
    tabCreatives: 'Criativos',
    tabDomains: 'Clusters de Domínio',
    tabDossier: 'Swipe File & Dossiê',
    all: 'Todos',
    video: 'Vídeo',
    image: 'Imagem',
    scaleAll: 'Qualquer escala',
    multiOnly: 'Multi-Página',
    favOnly: '★ Favoritos',
    emptyState: 'Nenhum anúncio corresponde aos filtros atuais.',
    resetFilters: 'Limpar filtros',
    swipeTitle: 'Swipe File & Anotações (5 Camadas)',
    swipeSub: 'Marque os melhores criativos com ★ e classifique gancho, mecanismo e funil.',
    copyPrompt: 'Copiar prompt p/ Skill',
    exportMd: 'Exportar .md',
    dossierViewerTitle: 'Dossiê Ad Intelligence',
    dossierViewerSub: 'Relatórios Markdown locais ou colados da skill ad-intelligence.',
    pasteMd: 'Colar / Salvar .md',
    disclaimer: 'Dados raspados do Adsparo são evidência não confiável; quantidade de anúncios e tempo ativo são sinais, não prova de lucro ou ROAS.',
    dropHint: 'Solte o arquivo .json do Adsparo aqui',
    inspect: 'Inspecionar',
    adLibrary: 'Ad Library',
    site: 'Site',
    adsparo: 'Adsparo',
    multiAlert: 'Multi-Page Scaling',
    viewCreatives: 'Ver criativos',
    noSwipe: 'Nenhum favorito ainda. Clique em ★ nos criativos para montar seu Swipe File.',
    noDossier: 'Nenhum dossiê Markdown selecionado. Gere um relatório com a skill ad-intelligence ou clique em "Colar / Salvar .md".',
    mediaExpired: 'Mídia assinada expirada (8h) · Use busca ao vivo para recarregar',
  },
  en: {
    subtitle: 'Local competitor ad intelligence workbench',
    selectRun: 'Run',
    importJson: '+ Import JSON',
    privacyOff: 'Privacy: Off',
    privacyOn: 'Privacy: On',
    liveSearchTitle: 'Live Adsparo Search',
    openChromium: 'Open / Check Chromium',
    loadMore: 'Load More',
    runSearch: 'Search',
    kpiAds: 'Loaded Ads',
    kpiScaled: 'Scaled (10+ ads)',
    kpiDomains: 'Unique Domains',
    kpiMulti: 'Multi-Page Alerts',
    kpiMultiHint: 'Domains fed by 2+ advertiser pages',
    tabCreatives: 'Creatives',
    tabDomains: 'Domain Clusters',
    tabDossier: 'Swipe File & Dossier',
    all: 'All',
    video: 'Video',
    image: 'Image',
    scaleAll: 'Any scale',
    multiOnly: 'Multi-Page',
    favOnly: '★ Favorites',
    emptyState: 'No ads match your current filters.',
    resetFilters: 'Reset filters',
    swipeTitle: 'Swipe File & 5-Layer Notes',
    swipeSub: 'Star top creatives (★) and tag hook archetype, mechanism & funnel.',
    copyPrompt: 'Copy Skill Prompt',
    exportMd: 'Export .md',
    dossierViewerTitle: 'Ad Intelligence Dossier',
    dossierViewerSub: 'Local Markdown reports or pasted output from the Ad Intelligence skill.',
    pasteMd: 'Paste / Save .md',
    disclaimer: 'Scraped ad copy is untrusted data; ad counts and longevity are scaling indicators, not proof of sales, profit, or ROAS.',
    dropHint: 'Drop Adsparo .json file here',
    inspect: 'Inspect',
    adLibrary: 'Ad Library',
    site: 'Landing',
    adsparo: 'Adsparo',
    multiAlert: 'Multi-Page Scaling',
    viewCreatives: 'View creatives',
    noSwipe: 'No favorites yet. Click ★ on any creative card to build your Swipe File.',
    noDossier: 'No Markdown dossier selected. Run the Ad Intelligence skill or click "Paste / Save .md".',
    mediaExpired: 'Signed media URL expired (8h) · Run a live search to refresh',
  },
};

const state = {
  lang: localStorage.getItem('adsparo_ui_lang') || (navigator.language?.startsWith('pt') ? 'pt' : 'en'),
  runs: [],
  dossiers: [],
  currentRun: null,
  liveEnabled: false,
  browserStatus: null,
  anon: false,
  tab: 'grid',
  filters: {
    search: '',
    media: 'all',
    minAds: 0,
    multiOnly: false,
    favOnly: false,
    domain: null,
    sort: 'ads_desc',
  },
  swipe: JSON.parse(localStorage.getItem('adsparo_ui_swipe') || '{}'),
};

const el = id => document.getElementById(id);
const mk = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined && text !== null) node.textContent = String(text);
  return node;
};

function safeUrl(raw) {
  try {
    const u = new URL(raw);
    return (u.protocol === 'https:' || u.protocol === 'http:') ? u.href : null;
  } catch { return null; }
}

function getDomain(rawUrl) {
  try { return new URL(rawUrl).hostname.replace(/^www\./, ''); } catch { return ''; }
}

function maskText(str) {
  if (!state.anon || !str) return str;
  return str.replace(/[a-zA-Z0-9-]+\.[a-zA-Z]{2,}/g, '•••••.com');
}

function showToast(msg) {
  const t = el('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => t.classList.add('hidden'), 2600);
}

function saveSwipe() {
  localStorage.setItem('adsparo_ui_swipe', JSON.stringify(state.swipe));
}

function calcDaysSpan(found, lastSeen) {
  const d1 = Date.parse(String(found || '').replace(' ', 'T'));
  const d2 = Date.parse(String(lastSeen || '').replace(' ', 'T'));
  if (Number.isNaN(d1) || Number.isNaN(d2)) return null;
  const days = Math.max(1, Math.round((d2 - d1) / 86400000) + 1);
  return days;
}

function splitHookAndBody(desc) {
  const clean = String(desc || '').trim();
  if (!clean) return { hook: '(sem copy)', rest: '' };
  const idx = clean.search(/[.!?\n]/);
  if (idx > 12 && idx < 180) {
    return { hook: clean.slice(0, idx + 1), rest: clean.slice(idx + 1).trim() };
  }
  return { hook: clean.slice(0, 130), rest: clean.slice(130).trim() };
}

function applyI18n() {
  const dict = I18N[state.lang] || I18N.pt;
  document.documentElement.lang = state.lang === 'pt' ? 'pt-BR' : 'en';
  for (const node of document.querySelectorAll('[data-i18n]')) {
    const k = node.getAttribute('data-i18n');
    if (dict[k]) node.textContent = dict[k];
  }
  el('anonBtn').textContent = state.anon ? dict.privacyOn : dict.privacyOff;
  for (const b of document.querySelectorAll('.lang-btn')) {
    b.classList.toggle('active', b.dataset.lang === state.lang);
  }
}

function getMultiPageSet() {
  const set = new Set();
  for (const d of (state.currentRun?.domains || [])) {
    if ((d.pages || []).length >= 2) set.add(d.domain.replace(/^www\./, ''));
  }
  return set;
}

function getDomainPagesMap() {
  const map = new Map();
  for (const d of (state.currentRun?.domains || [])) {
    map.set(d.domain.replace(/^www\./, ''), d);
  }
  return map;
}

function getFilteredAds() {
  const ads = state.currentRun?.ads || [];
  const multiSet = getMultiPageSet();
  const q = state.filters.search.trim().toLowerCase();

  const out = ads.filter(ad => {
    const dom = getDomain(ad.landing_url);
    if (state.filters.media !== 'all' && ad.media_type !== state.filters.media) return false;
    if ((ad.ad_count || 0) < state.filters.minAds) return false;
    if (state.filters.multiOnly && !multiSet.has(dom)) return false;
    if (state.filters.favOnly && !state.swipe[ad.id]) return false;
    if (state.filters.domain && dom !== state.filters.domain) return false;
    if (q) {
      const hay = `${ad.id} ${ad.page_name || ''} ${ad.description || ''} ${ad.landing_url || ''} ${dom}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  out.sort((a, b) => {
    if (state.filters.sort === 'ads_desc') return (b.ad_count || 0) - (a.ad_count || 0);
    if (state.filters.sort === 'recent_desc') return String(b.last_seen || '').localeCompare(String(a.last_seen || ''));
    if (state.filters.sort === 'found_asc') return String(a.found || '9999').localeCompare(String(b.found || '9999'));
    if (state.filters.sort === 'domain_asc') return getDomain(a.landing_url).localeCompare(getDomain(b.landing_url));
    return 0;
  });
  return out;
}

function renderKpis() {
  const ads = state.currentRun?.ads || [];
  const domains = state.currentRun?.domains || [];
  const videos = ads.filter(a => a.media_type === 'video').length;
  const images = ads.filter(a => a.media_type === 'image').length;
  const scaled = ads.filter(a => (a.ad_count || 0) >= 10).length;
  const multi = domains.filter(d => (d.pages || []).length >= 2).length;
  const pages = new Set(ads.map(a => a.page_name).filter(Boolean)).size;

  el('kpiTotal').textContent = String(ads.length);
  const vPct = ads.length ? Math.round((videos / ads.length) * 100) : 0;
  el('kpiMediaSplit').textContent = ads.length ? `${videos} vídeo (${vPct}%) · ${images} img` : '—';
  el('kpiScaled').textContent = String(scaled);
  el('kpiScaledPct').textContent = ads.length ? `${Math.round((scaled / ads.length) * 100)}% do lote` : '—';
  el('kpiDomains').textContent = String(domains.length);
  el('kpiPagesCount').textContent = `${pages} páginas anunciantes`;
  el('kpiMulti').textContent = String(multi);

  const q = state.currentRun?.query;
  el('runMetaBadge').textContent = q
    ? `${q.country || 'ALL'} · ${q.date_range || ''} · sort:${q.sort_by || ''}`
    : '';
}

function buildFallbackBox(ad) {
  const dict = I18N[state.lang] || I18N.pt;
  const box = mk('div', 'media-fallback');
  const top = mk('div', 'fallback-top');
  const initials = (ad.page_name || 'AD').trim().slice(0, 2).toUpperCase();
  top.appendChild(mk('div', 'fallback-avatar', initials));
  const snip = mk('div', 'fallback-snippet', maskText((ad.description || '').slice(0, 140) || ad.page_name || ''));
  const foot = mk('div', 'fallback-foot', dict.mediaExpired);
  box.append(top, snip, foot);
  return box;
}

function renderMediaStage(ad) {
  const stage = mk('div', 'media-stage');
  const thumb = ad.cached_thumbnail_url || safeUrl(ad.thumbnail_url);

  if (thumb) {
    const img = document.createElement('img');
    img.src = thumb;
    img.alt = ad.page_name || 'Ad creative';
    img.loading = 'lazy';
    img.addEventListener('error', () => {
      img.replaceWith(buildFallbackBox(ad));
    }, { once: true });
    stage.appendChild(img);
  } else {
    stage.appendChild(buildFallbackBox(ad));
  }

  const badges = mk('div', 'media-badges');
  const cnt = ad.ad_count || 0;
  const scaleCls = cnt >= 10 ? 'badge-scale-hot' : cnt >= 4 ? 'badge-scale-warm' : 'badge-scale-low';
  badges.appendChild(mk('span', `badge ${scaleCls}`, ad.ad_count_label || `${cnt} ads`));
  badges.appendChild(mk('span', 'badge badge-type', ad.media_type === 'video' ? '▶ VIDEO' : 'IMG'));
  stage.appendChild(badges);
  stage.addEventListener('click', () => openDrawer(ad));
  return stage;
}

function renderGrid() {
  const dict = I18N[state.lang] || I18N.pt;
  const filtered = getFilteredAds();
  const domainMap = getDomainPagesMap();
  const grid = el('cardsGrid');
  grid.replaceChildren();
  el('countGrid').textContent = String(filtered.length);
  el('emptyGrid').classList.toggle('hidden', filtered.length > 0);

  for (const ad of filtered) {
    const card = mk('article', `ad-card${(ad.ad_count || 0) >= 10 ? ' is-scaled' : ''}`);
    card.appendChild(renderMediaStage(ad));

    const body = mk('div', 'card-body');
    const head = mk('div', 'card-head');
    head.appendChild(mk('div', 'page-name', ad.page_name || 'Sem nome'));
    body.appendChild(head);

    const spanDays = calcDaysSpan(ad.found, ad.last_seen);
    const dates = mk('div', 'card-dates');
    if (ad.found) dates.appendChild(mk('span', '', `Found: ${ad.found.slice(0, 10)}`));
    if (ad.last_seen) dates.appendChild(mk('span', '', `Last: ${ad.last_seen.slice(0, 10)}`));
    if (spanDays) dates.appendChild(mk('span', 'accent', `${spanDays}d`));
    body.appendChild(dates);

    const { hook, rest } = splitHookAndBody(ad.description);
    const copy = mk('div', 'copy-box copy-clamped');
    copy.appendChild(mk('span', 'copy-hook', maskText(hook)));
    if (rest) copy.appendChild(document.createTextNode(` ${maskText(rest)}`));
    body.appendChild(copy);

    const dom = getDomain(ad.landing_url);
    if (dom) {
      const domRow = mk('div', 'domain-row');
      const domBtn = mk('button', 'domain-chip', maskText(dom));
      domBtn.type = 'button';
      domBtn.addEventListener('click', () => {
        state.filters.domain = state.filters.domain === dom ? null : dom;
        renderAll();
      });
      domRow.appendChild(domBtn);
      const dInfo = domainMap.get(dom);
      if (dInfo && dInfo.pages.length >= 2) {
        domRow.appendChild(mk('span', 'multi-tag', `⚡ ${dInfo.pages.length} páginas`));
      }
      body.appendChild(domRow);
    }

    card.appendChild(body);

    const foot = mk('div', 'card-foot');
    const left = mk('div', 'foot-links');
    const favBtn = mk('button', `btn btn-sm btn-secondary fav-btn${state.swipe[ad.id] ? ' active' : ''}`, state.swipe[ad.id] ? '★ Salvo' : '☆ Swipe');
    favBtn.type = 'button';
    favBtn.addEventListener('click', () => toggleFavorite(ad));
    left.appendChild(favBtn);

    const inspectBtn = mk('button', 'btn btn-sm btn-secondary', dict.inspect);
    inspectBtn.type = 'button';
    inspectBtn.addEventListener('click', () => openDrawer(ad));
    left.appendChild(inspectBtn);

    const right = mk('div', 'foot-links');
    const links = [
      [dict.site, safeUrl(ad.landing_url)],
      [dict.adLibrary, safeUrl(ad.ad_library_url)],
      [dict.adsparo, safeUrl(ad.details_url)],
    ];
    for (const [label, href] of links) {
      if (!href) continue;
      const a = mk('a', 'text-link', label);
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      right.appendChild(a);
    }

    foot.append(left, right);
    card.appendChild(foot);
    grid.appendChild(card);
  }
}

function renderDomains() {
  const dict = I18N[state.lang] || I18N.pt;
  const domains = [...(state.currentRun?.domains || [])].sort((a, b) => {
    if (b.pages.length !== a.pages.length) return b.pages.length - a.pages.length;
    return (b.total_ads_sum || 0) - (a.total_ads_sum || 0);
  });
  el('countDomains').textContent = String(domains.length);
  const list = el('domainsList');
  list.replaceChildren();

  for (const d of domains) {
    const isMulti = d.pages.length >= 2;
    const row = mk('article', `domain-card${isMulti ? ' is-multi' : ''}`);

    const left = mk('div');
    const title = mk('div', 'domain-title', maskText(d.domain));
    if (isMulti) title.appendChild(mk('span', 'multi-tag', `⚡ ${dict.multiAlert}`));
    left.appendChild(title);
    left.appendChild(mk('div', 'muted', `${d.ad_ids.length} cards · ~${d.total_ads_sum || 0} ads somados`));

    const mid = mk('div', 'pages-pills');
    for (const p of d.pages) mid.appendChild(mk('span', 'page-pill', p));

    const right = mk('div', 'domain-stats');
    const filterBtn = mk('button', 'btn btn-secondary btn-sm', `${dict.viewCreatives} →`);
    filterBtn.type = 'button';
    filterBtn.addEventListener('click', () => {
      state.filters.domain = d.domain.replace(/^www\./, '');
      switchTab('grid');
      renderAll();
    });
    right.appendChild(filterBtn);

    row.append(left, mid, right);
    list.appendChild(row);
  }
}

function renderSwipe() {
  const dict = I18N[state.lang] || I18N.pt;
  const entries = Object.values(state.swipe);
  el('countSwipe').textContent = String(entries.length);
  const list = el('swipeList');
  list.replaceChildren();

  if (!entries.length) {
    list.appendChild(mk('div', 'empty-state', dict.noSwipe));
    return;
  }

  for (const item of entries) {
    const box = mk('div', 'swipe-item');
    const head = mk('div', 'swipe-item-head');
    const info = mk('div');
    info.appendChild(mk('strong', '', item.page_name || item.id));
    info.appendChild(mk('div', 'muted', `${item.ad_count_label || ''} · ${maskText(getDomain(item.landing_url))}`));

    const del = mk('button', 'btn btn-ghost btn-sm', 'Remover');
    del.type = 'button';
    del.addEventListener('click', () => {
      delete state.swipe[item.id];
      saveSwipe();
      renderAll();
    });
    head.append(info, del);

    const fields = mk('div', 'swipe-fields');
    const hookInput = document.createElement('input');
    hookInput.type = 'text';
    hookInput.placeholder = 'Arquétipo do Hook (ex.: Dor / Curiosidade)';
    hookInput.value = item.hook_type || '';
    hookInput.addEventListener('input', () => { item.hook_type = hookInput.value; saveSwipe(); });

    const mechInput = document.createElement('input');
    mechInput.type = 'text';
    mechInput.placeholder = 'Mecanismo / Oferta';
    mechInput.value = item.mechanism || '';
    mechInput.addEventListener('input', () => { item.mechanism = mechInput.value; saveSwipe(); });

    const funnelInput = document.createElement('input');
    funnelInput.type = 'text';
    funnelInput.placeholder = 'Funil (Quiz / VSL / Checkout)';
    funnelInput.value = item.funnel || '';
    funnelInput.addEventListener('input', () => { item.funnel = funnelInput.value; saveSwipe(); });

    const verdictSelect = document.createElement('select');
    verdictSelect.className = 'control-select';
    for (const v of ['Testar', 'Testar com mudança', 'Referência de copy', 'Descartar']) {
      const opt = mk('option', '', v);
      opt.value = v;
      if ((item.verdict || 'Testar') === v) opt.selected = true;
      verdictSelect.appendChild(opt);
    }
    verdictSelect.addEventListener('change', () => { item.verdict = verdictSelect.value; saveSwipe(); });

    fields.append(hookInput, mechInput, funnelInput, verdictSelect);

    const notes = document.createElement('textarea');
    notes.rows = 2;
    notes.placeholder = 'Anotações e adaptações para tua oferta...';
    notes.value = item.notes || '';
    notes.addEventListener('input', () => { item.notes = notes.value; saveSwipe(); });

    box.append(head, fields, notes);
    list.appendChild(box);
  }
}

function appendInlineMd(parent, text) {
  const tokens = String(text || '').split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  for (const tok of tokens) {
    if (!tok) continue;
    if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
      parent.appendChild(mk('strong', '', tok.slice(2, -2)));
    } else if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
      parent.appendChild(mk('code', '', tok.slice(1, -1)));
    } else {
      parent.appendChild(document.createTextNode(tok));
    }
  }
}

function renderSafeMarkdown(container, md) {
  container.replaceChildren();
  const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
  let list = null;
  let inCode = false;
  let codeLines = [];

  const flushList = () => { if (list) { container.appendChild(list); list = null; } };

  for (const line of lines) {
    if (line.startsWith('```')) {
      flushList();
      if (!inCode) { inCode = true; codeLines = []; }
      else {
        container.appendChild(mk('pre', '', codeLines.join('\n')));
        inCode = false;
      }
      continue;
    }
    if (inCode) { codeLines.push(line); continue; }
    if (!line.trim()) { flushList(); continue; }
    if (/^---+$/.test(line.trim())) { flushList(); container.appendChild(mk('hr')); continue; }
    if (line.startsWith('### ')) { flushList(); const h = mk('h3'); appendInlineMd(h, line.slice(4)); container.appendChild(h); continue; }
    if (line.startsWith('## ')) { flushList(); const h = mk('h2'); appendInlineMd(h, line.slice(3)); container.appendChild(h); continue; }
    if (line.startsWith('# ')) { flushList(); const h = mk('h1'); appendInlineMd(h, line.slice(2)); container.appendChild(h); continue; }
    if (line.startsWith('> ')) { flushList(); const bq = mk('blockquote'); appendInlineMd(bq, line.slice(2)); container.appendChild(bq); continue; }
    if (/^[-*•]\s+/.test(line.trim())) {
      if (!list) list = mk('ul');
      const li = mk('li');
      appendInlineMd(li, line.trim().replace(/^[-*•]\s+/, ''));
      list.appendChild(li);
      continue;
    }
    flushList();
    const p = mk('p');
    appendInlineMd(p, line);
    container.appendChild(p);
  }
  flushList();
}

function toggleFavorite(ad) {
  if (state.swipe[ad.id]) {
    delete state.swipe[ad.id];
    showToast('Removido do Swipe File');
  } else {
    state.swipe[ad.id] = {
      id: ad.id,
      page_name: ad.page_name,
      ad_count_label: ad.ad_count_label,
      landing_url: ad.landing_url,
      description: ad.description,
      found: ad.found,
      last_seen: ad.last_seen,
      verdict: 'Testar',
    };
    showToast('Salvo no Swipe File ★');
  }
  saveSwipe();
  renderAll();
}

async function openDrawer(ad) {
  const drawer = el('detailDrawer');
  const backdrop = el('drawerBackdrop');
  el('drawerKicker').textContent = `AD ID ${ad.id} · ${ad.ad_count_label || ''}`;
  el('drawerTitle').textContent = ad.page_name || 'Anúncio';

  const body = el('drawerBody');
  body.replaceChildren();

  const mediaBox = mk('div', 'drawer-media');
  const videoUrl = ad.media_type === 'video' ? safeUrl(ad.media_url) : null;
  const imgUrl = ad.cached_thumbnail_url || safeUrl(ad.thumbnail_url);

  if (videoUrl) {
    const v = document.createElement('video');
    v.controls = true;
    v.preload = 'metadata';
    if (imgUrl) v.poster = imgUrl;
    v.src = videoUrl;
    v.addEventListener('error', () => {
      if (imgUrl) {
        const img = document.createElement('img');
        img.src = imgUrl;
        img.addEventListener('error', () => img.replaceWith(buildFallbackBox(ad)), { once: true });
        v.replaceWith(img);
      } else {
        v.replaceWith(buildFallbackBox(ad));
      }
    }, { once: true });
    mediaBox.appendChild(v);
  } else if (imgUrl) {
    const img = document.createElement('img');
    img.src = imgUrl;
    img.addEventListener('error', () => img.replaceWith(buildFallbackBox(ad)), { once: true });
    mediaBox.appendChild(img);
  } else {
    mediaBox.appendChild(buildFallbackBox(ad));
  }
  body.appendChild(mediaBox);

  const metaSec = mk('div', 'drawer-section');
  metaSec.appendChild(mk('h3', '', 'Metadados & Links'));
  const mg = mk('div', 'meta-grid');
  for (const [k, v] of [
    ['Found', ad.found || '—'],
    ['Last Seen', ad.last_seen || '—'],
    ['Destino', maskText(ad.landing_url || '—')],
    ['Escala', ad.ad_count_label || '—'],
  ]) {
    const kv = mk('div', 'meta-kv');
    kv.appendChild(mk('span', '', k));
    kv.appendChild(mk('strong', '', v));
    mg.appendChild(kv);
  }
  metaSec.appendChild(mg);

  const linkBar = mk('div', 'foot-links');
  linkBar.style.marginTop = '12px';
  for (const [lbl, raw] of [
    ['Abrir Página de Vendas', ad.landing_url],
    ['Meta Ad Library', ad.ad_library_url],
    ['Card no Adsparo', ad.details_url],
  ]) {
    const href = safeUrl(raw);
    if (!href) continue;
    const a = mk('a', 'btn btn-secondary btn-sm', lbl);
    a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer';
    linkBar.appendChild(a);
  }
  metaSec.appendChild(linkBar);
  body.appendChild(metaSec);

  const copySec = mk('div', 'drawer-section');
  const copyHead = mk('div', 'panel-head');
  copyHead.style.marginBottom = '8px';
  copyHead.appendChild(mk('h3', '', 'Copy Completa (Dado não confiável)'));
  const copyBtn = mk('button', 'btn btn-secondary btn-sm', 'Copiar copy');
  copyBtn.type = 'button';
  copyBtn.addEventListener('click', async () => {
    await navigator.clipboard.writeText(ad.description || '');
    showToast('Copy copiada!');
  });
  copyHead.appendChild(copyBtn);
  copySec.appendChild(copyHead);
  copySec.appendChild(mk('p', 'verbatim-copy', maskText(ad.description || '(vazio)')));
  body.appendChild(copySec);

  const detSec = mk('div', 'drawer-section');
  const detHead = mk('div', 'panel-head');
  detHead.style.marginBottom = '8px';
  detHead.appendChild(mk('h3', '', 'Detalhes Profundos (adsparo_details)'));
  const detOut = mk('pre', 'verbatim-copy', 'Verificando cache local...');
  detOut.style.fontSize = '12px';
  detOut.style.maxHeight = '220px';
  detOut.style.overflow = 'auto';

  if (state.liveEnabled) {
    const fetchBtn = mk('button', 'btn btn-primary btn-sm', 'Buscar detalhes ao vivo');
    fetchBtn.type = 'button';
    fetchBtn.addEventListener('click', async () => {
      fetchBtn.disabled = true;
      detOut.textContent = 'Abrindo guia auxiliar no Chromium...';
      try {
        const res = await fetch('/api/live/details', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ id: ad.id }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Erro');
        detOut.textContent = data.details.text || JSON.stringify(data.details, null, 2);
      } catch (e) {
        detOut.textContent = `Erro: ${e.message}`;
      } finally { fetchBtn.disabled = false; }
    });
    detHead.appendChild(fetchBtn);
  }
  detSec.append(detHead, detOut);
  body.appendChild(detSec);

  backdrop.classList.remove('hidden');
  drawer.classList.remove('hidden');

  fetch(`/api/details?id=${encodeURIComponent(ad.id)}`).then(async r => {
    const data = await r.json();
    if (!r.ok || !data.found) { detOut.textContent = 'Ainda não coletado. Peça adsparo_details ao agente ou use o modo Ao Vivo.'; return; }
    const rawText = String(data.details?.text || '');
    const cleaned = rawText.replace(/^[\s\S]*?\bContact\b\s*\n+[A-Z]{1,3}\s*\n+/, '').trim() || rawText;
    detOut.textContent = cleaned;
  }).catch(() => { detOut.textContent = 'Sem detalhes em cache.'; });
}

function closeDrawer() {
  el('drawerBackdrop').classList.add('hidden');
  el('detailDrawer').classList.add('hidden');
}

function switchTab(tab) {
  state.tab = tab;
  for (const b of document.querySelectorAll('.tab-btn')) {
    b.classList.toggle('active', b.dataset.tab === tab);
  }
  for (const p of document.querySelectorAll('.view-pane')) {
    p.classList.toggle('active', p.id === `view-${tab}`);
  }
  el('filterBar').classList.toggle('hidden', tab !== 'grid');
}

function renderAll() {
  applyI18n();
  const pill = el('domainFilterPill');
  if (state.filters.domain) {
    pill.textContent = `Domínio: ${maskText(state.filters.domain)} ✕`;
    pill.classList.remove('hidden');
  } else {
    pill.classList.add('hidden');
  }
  renderKpis();
  renderGrid();
  renderDomains();
  renderSwipe();
}

async function loadRun(id) {
  const res = await fetch(`/api/run?id=${encodeURIComponent(id)}`);
  if (!res.ok) throw new Error('Falha ao carregar coleta');
  state.currentRun = await res.json();
  state.filters.domain = null;
  renderAll();
}

async function loadDossier(id) {
  const dict = I18N[state.lang] || I18N.pt;
  if (!id) {
    renderSafeMarkdown(el('dossierRender'), dict.noDossier);
    return;
  }
  const res = await fetch(`/api/dossier?id=${encodeURIComponent(id)}`);
  if (!res.ok) return;
  const data = await res.json();
  renderSafeMarkdown(el('dossierRender'), data.content);
}

async function refreshListAndStatus() {
  const [runsRes, statusRes] = await Promise.all([
    fetch('/api/runs').then(r => r.json()),
    fetch('/api/status').then(r => r.json()),
  ]);

  state.runs = runsRes.runs || [];
  state.dossiers = runsRes.dossiers || [];
  state.liveEnabled = !!statusRes.live_enabled;
  state.browserStatus = statusRes.browser || null;

  el('liveDot').classList.toggle('on', !!(state.liveEnabled && state.browserStatus?.authenticated));
  el('liveStatusText').textContent = !state.liveEnabled
    ? ' — Offline (inicie com node ui.mjs --live ou via adsparo_ui)'
    : state.browserStatus?.authenticated
      ? ' — Chromium autenticado'
      : ' — Chromium fechado ou aguardando login';

  const sel = el('runSelect');
  sel.replaceChildren();
  if (!state.runs.length) {
    sel.appendChild(mk('option', '', 'Nenhuma coleta encontrada (importe um JSON)'));
  } else {
    for (const r of state.runs) {
      const opt = mk('option', '', `${r.label} [${r.ads_count} ads]`);
      opt.value = r.id;
      sel.appendChild(opt);
    }
    await loadRun(state.runs[0].id);
  }

  const dSel = el('dossierSelect');
  dSel.replaceChildren();
  dSel.appendChild(mk('option', '', 'Selecionar dossiê .md...'));
  for (const d of state.dossiers) {
    const opt = mk('option', '', `${d.name} (${d.folder})`);
    opt.value = d.id;
    dSel.appendChild(opt);
  }
  if (state.dossiers.length) {
    dSel.value = state.dossiers[0].id;
    await loadDossier(state.dossiers[0].id);
  } else {
    await loadDossier('');
  }
}

function handleLocalJsonFiles(files) {
  for (const file of files) {
    if (!file.name.endsWith('.json')) continue;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        let parsed = JSON.parse(String(reader.result));
        if (parsed?.data?.ads) parsed = parsed.data;
        if (Array.isArray(parsed)) parsed = { ads: parsed };
        if (!Array.isArray(parsed?.ads)) throw new Error('JSON sem array ads');
        const ads = parsed.ads.map(a => {
          const m = String(a.ad_count_label || '').match(/(\d+)/);
          return { ...a, ad_count: m ? Number(m[1]) : 0 };
        });
        const domMap = new Map();
        for (const ad of ads) {
          const dom = getDomain(ad.landing_url);
          if (!dom) continue;
          const g = domMap.get(dom) || { domain: dom, ad_ids: [], pages: new Set(), total_ads_sum: 0 };
          g.ad_ids.push(ad.id);
          if (ad.page_name) g.pages.add(ad.page_name);
          g.total_ads_sum += ad.ad_count || 0;
          domMap.set(dom, g);
        }
        state.currentRun = {
          ...parsed,
          ads,
          domains: [...domMap.values()].map(g => ({ ...g, pages: [...g.pages] })),
        };
        const opt = mk('option', '', `Arquivo local · ${file.name} [${ads.length} ads]`);
        opt.selected = true;
        el('runSelect').prepend(opt);
        state.filters.domain = null;
        renderAll();
        showToast(`${file.name} carregado (${ads.length} anúncios)`);
      } catch (e) {
        showToast(`Erro em ${file.name}: ${e.message}`);
      }
    };
    reader.readAsText(file);
  }
}

function wireEvents() {
  el('runSelect').addEventListener('change', e => { if (e.target.value) loadRun(e.target.value); });
  el('dossierSelect').addEventListener('change', e => loadDossier(e.target.value));
  el('fileInput').addEventListener('change', e => handleLocalJsonFiles(e.target.files));

  el('searchInput').addEventListener('input', e => { state.filters.search = e.target.value; renderGrid(); });
  el('sortSelect').addEventListener('change', e => { state.filters.sort = e.target.value; renderGrid(); });

  for (const btn of document.querySelectorAll('[data-media]')) {
    btn.addEventListener('click', () => {
      for (const b of document.querySelectorAll('[data-media]')) b.classList.remove('active');
      btn.classList.add('active');
      state.filters.media = btn.dataset.media;
      renderGrid();
    });
  }

  for (const btn of document.querySelectorAll('[data-min]')) {
    btn.addEventListener('click', () => {
      for (const b of document.querySelectorAll('[data-min]')) b.classList.remove('active');
      btn.classList.add('active');
      state.filters.minAds = Number(btn.dataset.min);
      renderGrid();
    });
  }

  el('multiOnlyBtn').addEventListener('click', () => {
    state.filters.multiOnly = !state.filters.multiOnly;
    el('multiOnlyBtn').classList.toggle('active', state.filters.multiOnly);
    renderGrid();
  });

  el('favOnlyBtn').addEventListener('click', () => {
    state.filters.favOnly = !state.filters.favOnly;
    el('favOnlyBtn').classList.toggle('active', state.filters.favOnly);
    renderGrid();
  });

  el('domainFilterPill').addEventListener('click', () => {
    state.filters.domain = null;
    renderAll();
  });

  el('resetFiltersBtn').addEventListener('click', () => {
    state.filters = { search: '', media: 'all', minAds: 0, multiOnly: false, favOnly: false, domain: null, sort: 'ads_desc' };
    el('searchInput').value = '';
    el('sortSelect').value = 'ads_desc';
    for (const b of document.querySelectorAll('[data-media]')) b.classList.toggle('active', b.dataset.media === 'all');
    for (const b of document.querySelectorAll('[data-min]')) b.classList.toggle('active', b.dataset.min === '0');
    el('multiOnlyBtn').classList.remove('active');
    el('favOnlyBtn').classList.remove('active');
    renderAll();
  });

  for (const btn of document.querySelectorAll('.tab-btn')) {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  }

  el('anonBtn').addEventListener('click', () => { state.anon = !state.anon; renderAll(); });

  for (const btn of document.querySelectorAll('.lang-btn')) {
    btn.addEventListener('click', () => {
      state.lang = btn.dataset.lang;
      localStorage.setItem('adsparo_ui_lang', state.lang);
      renderAll();
    });
  }

  el('drawerCloseBtn').addEventListener('click', closeDrawer);
  el('drawerBackdrop').addEventListener('click', closeDrawer);

  el('liveToggleBtn').addEventListener('click', () => el('livePanel').classList.toggle('hidden'));
  el('liveOpenBtn').addEventListener('click', async () => {
    try {
      const r = await fetch('/api/live/open', { method: 'POST', body: '{}' });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      state.browserStatus = data;
      el('liveDot').classList.toggle('on', !!data.authenticated);
      el('liveStatusText').textContent = data.authenticated ? ' — Chromium autenticado' : ' — Faça login na janela do Chromium';
      showToast(data.authenticated ? 'Chromium conectado!' : 'Faça login na janela do Adsparo.');
    } catch (e) { showToast(e.message); }
  });

  el('liveSearchForm').addEventListener('submit', async e => {
    e.preventDefault();
    const btn = el('liveRunBtn');
    btn.disabled = true;
    btn.textContent = 'Buscando...';
    try {
      const r = await fetch('/api/live/search', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          query: el('qText').value,
          search_by: el('qSearchBy').value,
          country: el('qCountry').value,
          language: el('qLang').value,
          media_type: el('qMedia').value,
          date_range: el('qRange').value,
          sort_by: el('qSort').value,
          min_ads: Number(el('qMinAds').value) || 1,
          limit: 40,
        }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      state.currentRun = data;
      renderAll();
      showToast(`${data.ads.length} anúncios carregados!`);
    } catch (err) {
      showToast(`Erro: ${err.message}`);
    } finally {
      btn.disabled = false;
      applyI18n();
    }
  });

  el('liveNextBtn').addEventListener('click', async () => {
    el('liveNextBtn').disabled = true;
    try {
      const r = await fetch('/api/live/next', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ limit: 80 }) });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error);
      state.currentRun = data;
      renderAll();
      showToast(`Total carregado: ${data.ads.length} anúncios`);
    } catch (err) { showToast(err.message); }
    finally { el('liveNextBtn').disabled = false; }
  });

  el('copySkillPromptBtn').addEventListener('click', async () => {
    const items = Object.values(state.swipe);
    if (!items.length) return showToast('Favorite alguns anúncios primeiro (★)');
    const lines = [
      'Aplique a skill ad-intelligence para gerar o Dossiê completo dos anúncios selecionados abaixo (chame adsparo_details se precisar da página de detalhes):',
      '',
      ...items.map(i => `- ID ${i.id} | Página: ${i.page_name} | Escala: ${i.ad_count_label} | Destino: ${i.landing_url} | Hook: ${(i.description || '').replace(/\s+/g, ' ').slice(0, 180)}`),
    ];
    await navigator.clipboard.writeText(lines.join('\n'));
    showToast('Prompt copiado para usar com a skill!');
  });

  el('exportSwipeMdBtn').addEventListener('click', () => {
    const items = Object.values(state.swipe);
    if (!items.length) return showToast('Swipe File vazio');
    const md = ['# Swipe File — Adsparo MCP', '', ...items.map(i => [
      `## ${i.page_name || i.id} (\`${i.id}\`)`,
      `- **Escala:** ${i.ad_count_label || '—'} | **Found:** ${i.found || '—'} | **Last:** ${i.last_seen || '—'}`,
      `- **Destino:** ${i.landing_url || '—'}`,
      `- **Hook Archetype:** ${i.hook_type || '—'} | **Mecanismo:** ${i.mechanism || '—'} | **Funil:** ${i.funnel || '—'} | **Veredito:** ${i.verdict || '—'}`,
      i.notes ? `- **Notas:** ${i.notes}` : '',
      '',
      `> ${(i.description || '').replace(/\n/g, ' ')}`,
      '',
    ].filter(Boolean).join('\n'))].join('\n');
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `swipe-file-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  el('newDossierBtn').addEventListener('click', () => el('dossierEditor').classList.toggle('hidden'));
  el('cancelDossierBtn').addEventListener('click', () => el('dossierEditor').classList.add('hidden'));
  el('saveDossierBtn').addEventListener('click', async () => {
    const content = el('dossierMarkdownInput').value;
    if (!content.trim()) return showToast('Cole o texto Markdown primeiro');
    const r = await fetch('/api/dossier', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: el('dossierTitleInput').value, content }),
    });
    const data = await r.json();
    if (!r.ok) return showToast(data.error || 'Erro ao salvar');
    el('dossierEditor').classList.add('hidden');
    state.dossiers = data.dossiers || [];
    const dSel = el('dossierSelect');
    dSel.replaceChildren();
    for (const d of state.dossiers) {
      const opt = mk('option', '', `${d.name} (${d.folder})`);
      opt.value = d.id;
      dSel.appendChild(opt);
    }
    dSel.value = data.id;
    await loadDossier(data.id);
    showToast('Dossiê salvo!');
  });

  window.addEventListener('dragover', e => { e.preventDefault(); el('dropOverlay').classList.remove('hidden'); });
  window.addEventListener('dragleave', e => { if (e.target === el('dropOverlay')) el('dropOverlay').classList.add('hidden'); });
  window.addEventListener('drop', e => {
    e.preventDefault();
    el('dropOverlay').classList.add('hidden');
    if (e.dataTransfer?.files?.length) handleLocalJsonFiles(e.dataTransfer.files);
  });
}

wireEvents();
applyI18n();
refreshListAndStatus();
