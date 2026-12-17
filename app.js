/* L2J Météo — application logic
   Data: Open-Meteo (forecast + geocoding), no key, CORS enabled.
   Every state is rendered: loading, empty, error, filled, long content.
*/
'use strict';

const GEO = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST = 'https://api.open-meteo.com/v1/forecast';
const STORE_KEY = 'l2j.meteo.city.v1';
const DEFAULT_CITY = { name: 'Pantin', latitude: 48.8966, longitude: 2.4017, country: 'France', admin1: 'Île-de-France' };

const $ = (id) => document.getElementById(id);
const el = {
  cityBtn: $('cityBtn'), cityName: $('cityName'), cityMeta: $('cityMeta'),
  refresh: $('refreshBtn'), live: $('live'),
  loading: $('stateLoading'), error: $('stateError'), errorText: $('errorText'),
  empty: $('stateEmpty'), retry: $('retryBtn'), emptySearch: $('emptySearchBtn'),
  content: $('content'),
  heroPlace: $('heroPlace'), heroTemp: $('heroTemp'), heroCond: $('heroCond'),
  heroRange: $('heroRange'), heroFelt: $('heroFelt'),
  hourly: $('hourly'), daily: $('daily'), metrics: $('metrics'),
  sunrise: $('sunrise'), sunset: $('sunset'), sunDot: $('sunDot'), dayLength: $('dayLength'),
  updated: $('updated'),
  sheet: $('searchSheet'), form: $('searchForm'), input: $('searchInput'),
  results: $('results'), resultsEmpty: $('resultsEmpty'), clearSearch: $('clearSearch'),
  closeSheet: $('closeSheet')
};

/* ---------------------------------------------------------------- weather codes */
const CODES = {
  0:  { label: 'Ciel dégage',           icon: 'clear',    sky: 'clear'  },
  1:  { label: 'Plutôt dégagé',         icon: 'clear',    sky: 'clear'  },
  2:  { label: 'Partiellement nuageux', icon: 'partly',   sky: 'partly' },
  3:  { label: 'Couvert',               icon: 'cloud',    sky: 'cloudy' },
  45: { label: 'Brouillard',            icon: 'fog',      sky: 'fog'    },
  48: { label: 'Brouillard givrant',    icon: 'fog',      sky: 'fog'    },
  51: { label: 'Bruine légère',         icon: 'drizzle',  sky: 'rain'   },
  53: { label: 'Bruine',                icon: 'drizzle',  sky: 'rain'   },
  55: { label: 'Bruine dense',          icon: 'drizzle',  sky: 'rain'   },
  56: { label: 'Bruine verglaçante',    icon: 'sleet',    sky: 'rain'   },
  57: { label: 'Bruine verglaçante',    icon: 'sleet',    sky: 'rain'   },
  61: { label: 'Pluie faible',          icon: 'rain',     sky: 'rain'   },
  63: { label: 'Pluie',                 icon: 'rain',     sky: 'rain'   },
  65: { label: 'Forte pluie',           icon: 'rain',     sky: 'rain'   },
  66: { label: 'Pluie verglaçante',     icon: 'sleet',    sky: 'rain'   },
  67: { label: 'Pluie verglaçante',     icon: 'sleet',    sky: 'rain'   },
  71: { label: 'Neige faible',          icon: 'snow',     sky: 'snow'   },
  73: { label: 'Neige',                 icon: 'snow',     sky: 'snow'   },
  75: { label: 'Forte neige',           icon: 'snow',     sky: 'snow'   },
  77: { label: 'Grains de neige',       icon: 'snow',     sky: 'snow'   },
  80: { label: 'Averses',               icon: 'shower',   sky: 'rain'   },
  81: { label: 'Averses',               icon: 'shower',   sky: 'rain'   },
  82: { label: 'Averses violentes',     icon: 'shower',   sky: 'rain'   },
  85: { label: 'Averses de neige',      icon: 'snow',     sky: 'snow'   },
  86: { label: 'Averses de neige',      icon: 'snow',     sky: 'snow'   },
  95: { label: 'Orage',                 icon: 'storm',    sky: 'storm'  },
  96: { label: 'Orage grêleux',         icon: 'storm',    sky: 'storm'  },
  99: { label: 'Orage grêleux',         icon: 'storm',    sky: 'storm'  }
};
const codeInfo = (c) => CODES[c] || { label: 'Conditions variables', icon: 'cloud', sky: 'cloudy' };

const SKY = {
  clear:  { day: ['#1C3F73', '#0A1220', 'rgba(217,180,92,.20)'], night: ['#111B33', '#07080C', 'rgba(160,180,220,.10)'] },
  partly: { day: ['#21395B', '#090B10', 'rgba(217,180,92,.12)'], night: ['#141C2C', '#07080B', 'rgba(180,190,215,.08)'] },
  cloudy: { day: ['#2A3138', '#0A0B0D', 'rgba(200,205,215,.07)'], night: ['#1A1D22', '#07080A', 'rgba(180,190,205,.05)'] },
  fog:    { day: ['#2E3339', '#0B0C0E', 'rgba(210,215,220,.08)'], night: ['#1B1F24', '#08090B', 'rgba(200,205,215,.06)'] },
  rain:   { day: ['#1B2B3C', '#08090C', 'rgba(140,170,205,.10)'], night: ['#121A25', '#06080A', 'rgba(140,170,205,.07)'] },
  snow:   { day: ['#2A3C4E', '#0A0C10', 'rgba(200,220,240,.12)'], night: ['#18212C', '#07090C', 'rgba(200,220,240,.08)'] },
  storm:  { day: ['#241F33', '#07070A', 'rgba(180,160,230,.10)'], night: ['#181426', '#060609', 'rgba(180,160,230,.08)'] }
};

/* ---------------------------------------------------------------- icons, drawn here */
function icon(kind, size = 24) {
  const s = size, o = `width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"`;
  const sun = '<circle cx="9" cy="9" r="3.4"/><path d="M9 2.4v1.6M9 14.4v1.6M2.4 9h1.6M14.4 9h1.6M4.4 4.4l1.1 1.1M12.5 12.5l1.1 1.1M13.6 4.4l-1.1 1.1M5.5 12.5l-1.1 1.1"/>';
  const cloud = '<path d="M7 18h9.2a3.3 3.3 0 0 0 .3-6.6 5 5 0 0 0-9.6-1.2A3.9 3.9 0 0 0 7 18Z"/>';
  switch (kind) {
    case 'clear':   return `<svg ${o}>${sun}</svg>`;
    case 'partly':  return `<svg ${o}><circle cx="8" cy="8" r="2.8"/><path d="M8 2.8v1.2M2.8 8H4M3.9 3.9l.9.9M12.1 3.9l-.9.9"/><path d="M9.5 19h7.7a2.9 2.9 0 0 0 .3-5.8 4.4 4.4 0 0 0-8.4-1A3.4 3.4 0 0 0 9.5 19Z"/></svg>`;
    case 'cloud':   return `<svg ${o}>${cloud}</svg>`;
    case 'fog':     return `<svg ${o}>${cloud}<path d="M4.5 21h15M6.5 23h11"/></svg>`;
    case 'drizzle': return `<svg ${o}>${cloud}<path d="M8.5 20.2l-.6 1.6M12.2 20.2l-.6 1.6M15.9 20.2l-.6 1.6"/></svg>`;
    case 'rain':    return `<svg ${o}>${cloud}<path d="M8 20l-1 3M12 20l-1 3M16 20l-1 3"/></svg>`;
    case 'shower':  return `<svg ${o}><circle cx="7" cy="6.5" r="2.4"/><path d="M7 2.4v1M2.9 6.5h1M4.1 3.6l.7.7"/><path d="M9.5 18h7.6a2.9 2.9 0 0 0 .2-5.8 4.4 4.4 0 0 0-8.3-1A3.4 3.4 0 0 0 9.5 18Z"/><path d="M10 20l-.8 2.6M14 20l-.8 2.6M18 20l-.8 2.6"/></svg>`;
    case 'snow':    return `<svg ${o}>${cloud}<path d="M8 20.5v3M6.7 21.2l2.6 1.6M9.3 21.2l-2.6 1.6M16 20.5v3M14.7 21.2l2.6 1.6M17.3 21.2l-2.6 1.6"/></svg>`;
    case 'sleet':   return `<svg ${o}>${cloud}<path d="M9 20l-.7 3M14 20l-.7 3"/><path d="M16.5 20.3v2.8M15.4 20.9l2.2 1.5M17.6 20.9l-2.2 1.5"/></svg>`;
    case 'storm':   return `<svg ${o}>${cloud}<path d="M12.5 18.4l-2.6 3.2h3.2l-1.4 2.2"/></svg>`;
    case 'wind':    return `<svg ${o}><path d="M3 8h11a3 3 0 1 0-3-3"/><path d="M3 12h15a3 3 0 1 1-3 3"/><path d="M3 16h7"/></svg>`;
    case 'drop':    return `<svg ${o}><path d="M12 3.5s6 6.4 6 10a6 6 0 0 1-12 0c0-3.6 6-10 6-10Z"/></svg>`;
    case 'uv':      return `<svg ${o}><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4"/></svg>`;
    case 'gauge':   return `<svg ${o}><path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4.5-5.5"/></svg>`;
    default:        return `<svg ${o}>${cloud}</svg>`;
  }
}

/* ---------------------------------------------------------------- formatting */
const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
const round = (v) => (v === null || v === undefined || Number.isNaN(v) ? null : Math.round(v));
const fmtTemp = (v) => { const r = round(v); return r === null ? '—' : `${r}°`; };
const fmtHour = (iso) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
const fmtDay = (iso, i) => {
  if (i === 0) return "Aujourd'hui";
  return new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '');
};
const fmtClock = (iso) => (iso ? new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '—');
const windDir = (deg) => {
  if (deg === null || deg === undefined) return '';
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
  return names[Math.round(deg / 45) % 8];
};
function uvLabel(uv) {
  if (uv === null || uv === undefined) return '';
  if (uv < 3) return 'Faible';
  if (uv < 6) return 'Modéré';
  if (uv < 8) return 'Élevé';
  if (uv < 11) return 'Très élevé';
  return 'Extrême';
}

/* ---------------------------------------------------------------- state */
let state = { city: null, data: null, days: 7, loading: false };
let searchTimer = null;
let searchIndex = -1;
let lastResults = [];

function setView(view) {
  el.loading.hidden = view !== 'loading';
  el.error.hidden = view !== 'error';
  el.empty.hidden = view !== 'empty';
  el.content.hidden = view !== 'content';
}

function applySky(kind, isDay) {
  const set = SKY[kind] || SKY.cloudy;
  const [a, b, c] = isDay ? set.day : set.night;
  const root = document.documentElement.style;
  root.setProperty('--sky-a', a);
  root.setProperty('--sky-b', b);
  root.setProperty('--sky-c', c);
  document.body.dataset.phase = isDay ? 'day' : 'night';
  document.querySelector('meta[name="theme-color"]').setAttribute('content', isDay ? '#0A1220' : '#08090C');
}

/* ---------------------------------------------------------------- data */
async function getJSON(url, ms = 12000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`Le service météo a répondu ${res.status}.`);
    return await res.json();
  } finally {
    clearTimeout(t);
  }
}

async function geocode(q) {
  const url = `${GEO}?name=${encodeURIComponent(q)}&count=6&language=fr&format=json`;
  const data = await getJSON(url);
  return (data.results || []).map((r) => ({
    id: `${r.latitude},${r.longitude}`,
    name: r.name,
    latitude: r.latitude,
    longitude: r.longitude,
    country: r.country || '',
    admin1: r.admin1 || '',
    countryCode: r.country_code || ''
  }));
}

async function fetchForecast(city) {
  const params = new URLSearchParams({
    latitude: city.latitude,
    longitude: city.longitude,
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m',
    hourly: 'temperature_2m,weather_code,precipitation_probability,is_day',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max,precipitation_sum,wind_speed_10m_max',
    timezone: 'auto',
    forecast_days: '10',
    wind_speed_unit: 'kmh'
  });
  return getJSON(`${FORECAST}?${params.toString()}`);
}

/* ---------------------------------------------------------------- render */
function render(data) {
  const c = data.current;
  const info = codeInfo(c.weather_code);
  const today = data.daily;
  applySky(info.sky, c.is_day === 1);

  el.cityName.textContent = state.city.name;
  el.cityMeta.textContent = [state.city.admin1, state.city.country].filter(Boolean).join(', ') || 'Météo locale';
  el.heroPlace.textContent = state.city.name;
  el.heroTemp.querySelector('.hero__num').textContent = nf.format(round(c.temperature_2m) ?? 0);
  el.heroCond.textContent = info.label;
  el.heroRange.textContent = `Max ${fmtTemp(today.temperature_2m_max[0])} · Min ${fmtTemp(today.temperature_2m_min[0])}`;
  el.heroFelt.textContent = `Ressenti ${fmtTemp(c.apparent_temperature)}`;
  document.title = `${fmtTemp(c.temperature_2m)} ${state.city.name} — Météo L2J`;

  renderHourly(data);
  renderDaily(data);
  renderMetrics(data);
  renderSun(data);

  el.updated.textContent = `mis à jour à ${fmtHour(data.current.time)}`;
  el.live.textContent = `${state.city.name} : ${fmtTemp(c.temperature_2m)}, ${info.label}.`;
  setView('content');
}

function renderHourly(data) {
  const now = new Date(data.current.time);
  const times = data.hourly.time;
  let start = times.findIndex((t) => new Date(t) >= now);
  if (start < 0) start = 0;
  const end = Math.min(start + 24, times.length);
  const frag = document.createDocumentFragment();

  for (let i = start; i < end; i++) {
    const kind = codeInfo(data.hourly.weather_code[i]).icon;
    const pop = data.hourly.precipitation_probability?.[i];
    const isNow = i === start;
    const node = document.createElement('div');
    node.className = `hour${isNow ? ' is-now' : ''}`;
    node.setAttribute('role', 'listitem');
    node.innerHTML = `
      <span class="hour__time">${isNow ? 'Maint.' : fmtHour(times[i])}</span>
      <span class="hour__icon">${icon(kind, 24)}</span>
      <span class="hour__temp">${fmtTemp(data.hourly.temperature_2m[i])}</span>
      <span class="hour__pop">${pop && pop >= 20 ? pop + '%' : ''}</span>`;
    node.setAttribute('aria-label', `${isNow ? 'Maintenant' : fmtHour(times[i])}, ${fmtTemp(data.hourly.temperature_2m[i])}, ${codeInfo(data.hourly.weather_code[i]).label}${pop ? `, ${pop} % de pluie` : ''}`);
    frag.appendChild(node);
  }
  el.hourly.replaceChildren(frag);
}

function renderDaily(data) {
  const d = data.daily;
  const count = Math.min(state.days, d.time.length);
  const mins = d.temperature_2m_min.slice(0, count);
  const maxs = d.temperature_2m_max.slice(0, count);
  const low = Math.min(...mins);
  const high = Math.max(...maxs);
  const span = Math.max(high - low, 1);
  const frag = document.createDocumentFragment();

  for (let i = 0; i < count; i++) {
    const info = codeInfo(d.weather_code[i]);
    const left = ((mins[i] - low) / span) * 100;
    const width = Math.max(((maxs[i] - mins[i]) / span) * 100, 6);
    const pop = d.precipitation_probability_max?.[i];
    const li = document.createElement('li');
    li.className = 'day';
    li.innerHTML = `
      <span class="day__name">${fmtDay(d.time[i], i)}</span>
      <span class="day__icon">${icon(info.icon, 22)}</span>
      <span class="day__pop">${pop >= 20 ? pop + '%' : ''}</span>
      <span class="day__bar" aria-hidden="true"><span style="left:${left}%;width:${width}%"></span></span>
      <span class="day__temps"><span class="day__min">${fmtTemp(mins[i])}</span><span class="day__max">${fmtTemp(maxs[i])}</span></span>`;
    li.setAttribute('aria-label', `${fmtDay(d.time[i], i)}, ${info.label}, minimum ${fmtTemp(mins[i])}, maximum ${fmtTemp(maxs[i])}${pop >= 20 ? `, ${pop} % de pluie` : ''}`);
    frag.appendChild(li);
  }
  el.daily.replaceChildren(frag);
}

function metric(label, iconName, value, unit, note, extra = '') {
  return `<div class="metric">
    <span class="metric__label">${icon(iconName, 14)}${label}</span>
    <span class="metric__value">${value}${unit ? `<small>${unit}</small>` : ''}${extra}</span>
    ${note ? `<span class="metric__note">${note}</span>` : ''}
  </div>`;
}

function renderMetrics(data) {
  const c = data.current;
  const d = data.daily;
  const gust = c.wind_gusts_10m;
  const uv = d.uv_index_max?.[0];
  const arrow = `<span class="metric__arrow" style="transform:rotate(${(c.wind_direction_10m ?? 0) + 180}deg)" aria-hidden="true">↑</span>`;
  el.metrics.innerHTML = [
    metric('Vent', 'wind', round(c.wind_speed_10m) ?? '—', ' km/h', `${windDir(c.wind_direction_10m)}${gust ? ` · rafales ${round(gust)} km/h` : ''}`, arrow),
    metric('Humidité', 'drop', round(c.relative_humidity_2m) ?? '—', ' %', c.relative_humidity_2m >= 80 ? 'Air très humide' : c.relative_humidity_2m <= 35 ? 'Air sec' : 'Confortable'),
    metric('Indice UV', 'uv', uv === null || uv === undefined ? '—' : Math.round(uv), '', uvLabel(uv)),
    metric('Pression', 'gauge', round(c.pressure_msl ?? c.surface_pressure) ?? '—', ' hPa', (c.pressure_msl ?? 1013) < 1005 ? 'Basse, instable' : (c.pressure_msl ?? 1013) > 1022 ? 'Haute, stable' : 'Normale'),
    metric('Pluie aujourd\'hui', 'rain', Math.round((d.precipitation_sum?.[0] ?? 0) * 10) / 10, ' mm', `${d.precipitation_probability_max?.[0] ?? 0} % de risque`),
    metric('Nuages', 'cloud', round(c.cloud_cover) ?? '—', ' %', 'Couverture du ciel')
  ].join('');
}

function renderSun(data) {
  const d = data.daily;
  const rise = d.sunrise?.[0];
  const set = d.sunset?.[0];
  el.sunrise.textContent = fmtClock(rise);
  el.sunset.textContent = fmtClock(set);
  if (!rise || !set) return;

  const length = (new Date(set) - new Date(rise)) / 3600000;
  el.dayLength.textContent = `${Math.floor(length)} h ${String(Math.round((length % 1) * 60)).padStart(2, '0')} de jour`;

  const now = new Date(data.current.time);
  const t = Math.min(Math.max((now - new Date(rise)) / (new Date(set) - new Date(rise)), 0), 1);
  const x = 150 - 130 * Math.cos(Math.PI * t);
  const y = 110 - 100 * Math.sin(Math.PI * t);
  el.sunDot.setAttribute('cx', x.toFixed(1));
  el.sunDot.setAttribute('cy', y.toFixed(1));
}

/* ---------------------------------------------------------------- loading flow */
async function load(city) {
  if (!city) { setView('empty'); return; }
  state.city = city;
  state.loading = true;
  el.refresh.classList.add('is-busy');
  el.refresh.setAttribute('aria-busy', 'true');
  if (!state.data) setView('loading');

  try {
    const data = await fetchForecast(city);
    state.data = data;
    render(data);
    try { localStorage.setItem(STORE_KEY, JSON.stringify(city)); } catch (_) {}
  } catch (err) {
    const msg = err.name === 'AbortError'
      ? 'Le service météo met trop de temps à répondre.'
      : (err.message || 'La connexion au service météo a échoué.');
    el.errorText.textContent = msg;
    setView('error');
  } finally {
    state.loading = false;
    el.refresh.classList.remove('is-busy');
    el.refresh.removeAttribute('aria-busy');
  }
}

function restoreCity() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return DEFAULT_CITY;
}

/* ---------------------------------------------------------------- search sheet */
function openSheet() {
  if (!el.sheet.open) el.sheet.showModal();
  el.input.value = '';
  el.results.replaceChildren();
  el.resultsEmpty.hidden = true;
  el.clearSearch.hidden = true;
  setTimeout(() => el.input.focus(), 40);
}

function closeSheet() {
  if (el.sheet.open) el.sheet.close();
}

function renderResults(list) {
  lastResults = list;
  searchIndex = -1;
  const frag = document.createDocumentFragment();
  list.forEach((r, i) => {
    const li = document.createElement('li');
    li.setAttribute('role', 'presentation');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'result';
    btn.setAttribute('role', 'option');
    btn.dataset.i = i;
    btn.innerHTML = `
      <span class="result__name">${escapeHTML(r.name)}</span>
      <span class="result__flag">${escapeHTML(r.countryCode || '')}</span>
      <span class="result__meta">${escapeHTML([r.admin1, r.country].filter(Boolean).join(', '))}</span>`;
    btn.addEventListener('click', () => choose(r));
    li.appendChild(btn);
    frag.appendChild(li);
  });
  el.results.replaceChildren(frag);
}

function escapeHTML(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function choose(city) {
  closeSheet();
  state.data = null;
  load(city);
}

el.input.addEventListener('input', () => {
  const q = el.input.value.trim();
  el.clearSearch.hidden = !q;
  clearTimeout(searchTimer);
  if (q.length < 2) {
    el.results.replaceChildren();
    el.resultsEmpty.hidden = true;
    return;
  }
  searchTimer = setTimeout(async () => {
    try {
      const list = await geocode(q);
      renderResults(list);
      el.resultsEmpty.hidden = list.length > 0;
    } catch (_) {
      el.results.replaceChildren();
      el.resultsEmpty.hidden = false;
      el.resultsEmpty.textContent = 'Recherche indisponible, réessayez.';
    }
  }, 280);
});

el.input.addEventListener('keydown', (e) => {
  const items = [...el.results.querySelectorAll('.result')];
  if (!items.length) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    searchIndex = e.key === 'ArrowDown'
      ? (searchIndex + 1) % items.length
      : (searchIndex - 1 + items.length) % items.length;
    items.forEach((n, i) => n.classList.toggle('is-active', i === searchIndex));
    items[searchIndex].scrollIntoView({ block: 'nearest' });
  } else if (e.key === 'Enter') {
    e.preventDefault();
    const pick = items[searchIndex] || items[0];
    pick.click();
  }
});

el.clearSearch.addEventListener('click', () => {
  el.input.value = '';
  el.input.focus();
  el.clearSearch.hidden = true;
  el.results.replaceChildren();
  el.resultsEmpty.hidden = true;
});

el.cityBtn.addEventListener('click', openSheet);
el.emptySearch.addEventListener('click', openSheet);
el.closeSheet.addEventListener('click', closeSheet);
el.sheet.addEventListener('click', (e) => { if (e.target === el.sheet) closeSheet(); });

/* ---------------------------------------------------------------- controls */
el.refresh.addEventListener('click', () => load(state.city));
el.retry.addEventListener('click', () => load(state.city));

document.querySelectorAll('.segmented__btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.days = Number(btn.dataset.days);
    document.querySelectorAll('.segmented__btn').forEach((b) => {
      const on = b === btn;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    if (state.data) renderDaily(state.data);
  });
});

/* keep the data honest when the tab comes back */
let lastLoad = Date.now();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && Date.now() - lastLoad > 10 * 60 * 1000) {
    lastLoad = Date.now();
    load(state.city);
  }
});

/* ---------------------------------------------------------------- start */
load(restoreCity());
