import { useCallback, useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import MovieCard from './components/MovieCard';
import FeaturedHero from './components/FeaturedHero';
import BottomNav from './components/BottomNav';
import Rail from './components/Rail';
import TitlePage from './components/TitlePage';
import VideoPlayer from './components/VideoPlayer';
import { useLocalStorage } from './hooks/useLocalStorage';
import { translations } from './locales/translations';
import { fetchMovies, fetchSeries, fetchAnime, fetchKDrama } from './services/api';
import { commonGenres, genreLabel } from './lib/genres';
import { hasRating } from './lib/labels';
import { OPEN_FILMS } from './data/openFilms';

const PAGE = 24;
const FETCHERS = { movies: fetchMovies, series: fetchSeries, anime: fetchAnime, kdrama: fetchKDrama };
const normalize = (title) => title.toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9\u0600-\u06FF]/g, '');

// Anime and K-drama come first so a title listed twice keeps its specific category.
function deduplicate(items) {
  const rank = (m) => (m.type === 'series' ? 1 : 0);
  const seen = new Set();
  return items.filter((m) => m?.title).sort((a, b) => rank(a) - rank(b)).filter((m) => {
    const keys = [normalize(m.title), m.imdbCode?.trim().toLowerCase()].filter(Boolean);
    if (keys.some((k) => seen.has(k))) return false;
    keys.forEach((k) => seen.add(k));
    return true;
  });
}

async function load(tab, query) {
  if (tab !== 'all') return deduplicate(await FETCHERS[tab](query));
  const lists = await Promise.all(Object.values(FETCHERS).map((f) => f(query)));
  const longest = Math.max(...lists.map((l) => l.length));
  const mixed = Array.from({ length: longest }, (_, i) => lists.map((l) => l[i])).flat();
  const open = OPEN_FILMS.filter((f) => query && f.title.toLowerCase().includes(query.toLowerCase()));
  return deduplicate([...open, ...mixed]);
}

export default function App() {
  const [tab, setTab] = useState('all');
  const [query, setQuery] = useState('');
  const [result, setResult] = useState({ key: null, items: [] });
  const [limit, setLimit] = useState(PAGE);
  const [genre, setGenre] = useState(null);
  const [active, setActive] = useState(null);
  const [history, setHistory] = useLocalStorage('alaqra_watch_history', []);
  const [uiLang, setUiLang] = useLocalStorage('ui_lang', 'ar');
  const t = translations[uiLang] ?? translations.ar;

  useEffect(() => {
    document.documentElement.lang = uiLang;
    document.documentElement.dir = uiLang === 'ar' ? 'rtl' : 'ltr';
  }, [uiLang]);

  const key = `${tab}|${query}`;
  useEffect(() => {
    if (tab === 'history') return;
    let stale = false;
    load(tab, query).catch(() => []).then((items) => { if (!stale) setResult({ key: `${tab}|${query}`, items }); });
    return () => { stale = true; };
  }, [tab, query]);

  // The browser's back button closes the title page instead of leaving the site.
  const onPop = useCallback(() => setActive(null), []);
  useEffect(() => { window.addEventListener('popstate', onPop); return () => window.removeEventListener('popstate', onPop); }, [onPop]);

  const openTitle = (item) => {
    if (!active) window.history.pushState({ title: item.id }, '');
    setActive(item);
    setHistory([item, ...history.filter((m) => m.id !== item.id)].slice(0, 30));
    window.scrollTo(0, 0);
  };
  const go = (nextTab, nextQuery = '') => { setTab(nextTab); setQuery(nextQuery); setGenre(null); setLimit(PAGE); window.scrollTo(0, 0); };

  const items = tab === 'history' ? history : result.items;
  const loading = tab !== 'history' && result.key !== key;
  const isHome = tab === 'all' && !query;
  const ofType = (type) => items.filter((m) => m.type === type).slice(0, 18);
  const topRated = items.filter(hasRating).sort((a, b) => b.rating - a.rating).slice(0, 10);
  const genres = tab === 'history' ? [] : commonGenres(items);
  const shown = genre ? items.filter((m) => m.genres?.includes(genre)) : items;
  const heading = query ? `${t.searchResultsFor} "${query}"`
    : { movies: t.latestMovies, series: t.series, anime: t.popularAnime, kdrama: t.popularKdrama, history: t.history }[tab];

  return (
    <div className={`flex min-h-dvh flex-col ${active ? '' : 'md:ps-24'}`}>
      {!active && <Navbar onSearch={(q) => go(tab === 'history' ? 'all' : tab, q)} onHome={() => go('all')} uiLang={uiLang} setUiLang={setUiLang} t={t} onSelectMovie={openTitle} />}

      <main className={`mx-auto w-full flex-1 overflow-x-clip px-4 sm:px-8 ${active ? 'max-w-7xl pt-2 pb-12' : 'max-w-[90rem] pt-2 pb-16'}`}>
        {active && !active.open ? (
          <VideoPlayer key={active.id} movie={active} onBack={() => window.history.back()} allMovies={items} onPlayOtherMovie={openTitle} uiLang={uiLang} t={t} />
        ) : active ? (
          <TitlePage key={active.id} movie={active} onBack={() => window.history.back()} related={items} onOpen={openTitle} uiLang={uiLang} t={t} />
        ) : loading ? (
          <div role="status" aria-label={t.loading} className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-5 xl:grid-cols-6">
            {Array.from({ length: 12 }, (_, i) => <div key={i} className="aspect-[2/3] animate-pulse rounded-2xl bg-panel" />)}
          </div>
        ) : isHome ? (
          <div className="flex flex-col gap-14">
            <FeaturedHero movies={items} onPlay={openTitle} t={t} />
            <Rail title={t.continueWatching} items={history.slice(0, 12)} onPlay={openTitle} onShowAll={() => go('history')} t={t} />
            <Rail title={t.topRated} items={topRated} onPlay={openTitle} t={t} ranked />
            <Rail title={t.openFilms} items={OPEN_FILMS} onPlay={openTitle} t={t} />
            <Rail title={t.movies} items={ofType('movie')} onPlay={openTitle} onShowAll={() => go('movies')} t={t} />
            <Rail title={t.series} items={ofType('series')} onPlay={openTitle} onShowAll={() => go('series')} t={t} />
            <Rail title={t.kdrama} items={ofType('kdrama')} onPlay={openTitle} onShowAll={() => go('kdrama')} t={t} />
            <Rail title={t.anime} items={ofType('anime')} onPlay={openTitle} onShowAll={() => go('anime')} t={t} />
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between gap-4">
              <h1 className="min-w-0 text-4xl leading-tight break-words sm:text-5xl">{heading}</h1>
              {tab === 'history' && items.length > 0 && <button type="button" onClick={() => setHistory([])} className="btn shrink-0">{t.clearHistory}</button>}
            </div>
            {genres.length > 1 && (
              <div role="group" aria-label={t.genre} className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 no-scrollbar sm:mx-0 sm:flex-wrap sm:px-0">
                {[null, ...genres].map((g) => (
                  <button key={g ?? 'all'} type="button" aria-pressed={genre === g} onClick={() => { setGenre(g); setLimit(PAGE); }}
                    className={`min-h-11 shrink-0 rounded-full px-5 text-sm font-semibold transition-colors ${genre === g ? 'bg-velvet text-white' : 'bg-panel hover:bg-raised'}`}>{g ? genreLabel(g, uiLang) : t.allGenres}</button>
                ))}
              </div>
            )}
            {items.length === 0 ? <p className="py-16 text-center text-mute">{tab === 'history' ? t.noHistory : t.noResults}</p> : (
              <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-4 sm:gap-x-5 sm:gap-y-9 xl:grid-cols-6">
                {shown.slice(0, limit).map((item) => <MovieCard key={item.id} movie={item} onPlay={openTitle} t={t} />)}
              </div>
            )}
            {shown.length > limit && <button type="button" onClick={() => setLimit(limit + PAGE)} className="btn self-center">{t.loadMore}</button>}
          </div>
        )}
      </main>

      {!active && (
        <footer className="px-4 pt-6 pb-28 text-center text-sm text-mute md:pb-6">
          <p>{t.footerDesc} {t.developedBy} <a href="https://alaqra.dev" target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline underline-offset-4">alaqra.dev</a></p>
        </footer>
      )}
      {!active && <BottomNav activeTab={tab} setActiveTab={go} t={t} />}
    </div>
  );
}
