// Everything the viewer saves lives in localStorage: sources, servers, playback position.
const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const write = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full or blocked */ }
};

const SOURCES = 'alaqra_sources';
const SERVERS = 'alaqra_servers';
const PROGRESS = 'alaqra_progress';
const LAST_EPISODE = 'alaqra_last_episode';

export const isEpisodic = (item) => ['series', 'anime', 'kdrama'].includes(item?.type);
export const videoKey = (item, ep) => (ep ? `${item.id}:s${ep.season}e${ep.number}` : String(item.id));

const PLACEHOLDER = /\{(imdb|title|year|season|episode)\}/g;
export const isTemplate = (url) => url.search(PLACEHOLDER) !== -1;

function fillTemplate(url, item, ep) {
  const values = { imdb: item.imdbCode, title: item.title, year: item.year, season: ep?.season, episode: ep?.number };
  const names = [...url.matchAll(PLACEHOLDER)].map((m) => m[1]);
  // A server that needs a value this title does not have cannot serve it.
  if (names.some((n) => values[n] === undefined || values[n] === '')) return null;
  return url.replace(PLACEHOLDER, (_, n) => encodeURIComponent(values[n]));
}

export function isValidUrl(url) {
  try { return ['http:', 'https:'].includes(new URL(url.replace(PLACEHOLDER, 'x')).protocol); } catch { return false; }
}

export function listSources(item, ep) {
  const own = read(SOURCES, {})[videoKey(item, ep)] ?? [];
  const servers = read(SERVERS, [])
    .map((s) => ({ ...s, url: fillTemplate(s.url, item, ep), isServer: true }))
    .filter((s) => s.url);
  return [...(item.sources ?? []).map((s) => ({ ...s, builtIn: true })), ...own, ...servers];
}

export function addSource(item, ep, { name, url }) {
  const entry = { id: crypto.randomUUID?.() ?? String(Date.now()), name, url };
  if (isTemplate(url)) {
    write(SERVERS, [...read(SERVERS, []), entry]);
  } else {
    const all = read(SOURCES, {});
    const key = videoKey(item, ep);
    write(SOURCES, { ...all, [key]: [...(all[key] ?? []), entry] });
  }
  return entry.id;
}

export function removeSource(item, ep, source) {
  if (source.isServer) {
    write(SERVERS, read(SERVERS, []).filter((s) => s.id !== source.id));
  } else {
    const all = read(SOURCES, {});
    const key = videoKey(item, ep);
    write(SOURCES, { ...all, [key]: (all[key] ?? []).filter((s) => s.id !== source.id) });
  }
}

export const getPosition = (key) => read(PROGRESS, {})[key]?.time ?? 0;
export function savePosition(key, time, duration) {
  const all = read(PROGRESS, {});
  // Treat the last stretch as finished so the next play starts over.
  if (time > duration * 0.95) delete all[key];
  else all[key] = { time, duration };
  write(PROGRESS, all);
}

export const getLastEpisode = (item) => read(LAST_EPISODE, {})[item.id] ?? null;
export const saveLastEpisode = (item, ep) =>
  write(LAST_EPISODE, { ...read(LAST_EPISODE, {}), [item.id]: { season: ep.season, number: ep.number } });

export function getProgress(item) {
  const entry = read(PROGRESS, {})[videoKey(item, isEpisodic(item) ? getLastEpisode(item) : null)];
  return entry?.duration ? entry.time / entry.duration : 0;
}
