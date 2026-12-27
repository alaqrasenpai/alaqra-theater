import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { ArrowRight, ExternalLink, Loader2, Maximize2, Minimize2, Star, Upload } from 'lucide-react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { API_BASE, fetchEpisodes } from '../services/api';
import { getLastEpisode, isEpisodic, saveLastEpisode } from '../lib/library';
import { findSubtitle, readSubtitleFile } from '../lib/subtitles';
import { typeLabel, hasRating, hasYear } from '../lib/labels';
import Poster from './Poster';
import Rail from './Rail';
import EpisodeList from './EpisodeList';

const SERVERS = [1, 2, 3, 4];

// Torrent streaming and the subtitle panel need the local backend, so the published build leaves them out.
const LOCAL = import.meta.env.DEV;

// Only server 1 accepts a subtitle language in its URL; the others offer it in their own menu.
const EMBEDMASTER_SUBS = {
  ara: '?lang=ar&sub=ar&default_sub=ar&sub_lang=ar&subtitles=arabic&cc_load_policy=1',
  eng: '?lang=en&sub=en&default_sub=en&sub_lang=en&subtitles=english&cc_load_policy=1',
};

function serverUrl(server, movie, episode, lang) {
  const id = movie.imdbCode || encodeURIComponent(movie.title);
  const ep = movie.imdbCode && isEpisodic(movie) ? episode ?? { season: 1, number: 1 } : null;
  const audio = movie.type === 'anime' ? 'dub=0&sub=1&audio=ja' : '';
  const query = audio && `?${audio}`;
  const more = audio && `&${audio}`;

  switch (server) {
    case 2: return ep ? `https://vidsrc.pm/embed/tv/${id}/${ep.season}/${ep.number}${query}` : `https://vidsrc.pm/embed/movie/${id}${query}`;
    case 3: return ep ? `https://2embed.cc/embedtv/${id}&s=${ep.season}&e=${ep.number}${more}` : `https://2embed.cc/embed/${id}${more}`;
    case 4: return ep ? `https://multiembed.mov/?video_id=${id}&s=${ep.season}&e=${ep.number}${more}` : `https://multiembed.mov/?video_id=${id}${more}`;
    default: {
      const subs = EMBEDMASTER_SUBS[lang] ?? '';
      return ep ? `https://embedmaster.link/tv/${id}/${ep.season}/${ep.number}${subs}` : `https://embedmaster.link/movie/${id}${subs}`;
    }
  }
}

/** Watch page for external servers and torrent streaming. */
export default function VideoPlayer({ movie, onBack, allMovies = [], onPlayOtherMovie, uiLang, t }) {
  const episodic = isEpisodic(movie);
  const [mode, setMode] = useState('direct');
  const [server, setServer] = useState(1);
  const [episodes, setEpisodes] = useState(null);
  const [picked, setPicked] = useState(() => getLastEpisode(movie));
  const [stream, setStream] = useState({ status: 'idle' }); // idle | loading | error | ready
  const [animeTorrents, setAnimeTorrents] = useState([]);
  const [torrentUrl, setTorrentUrl] = useState(null);
  const [lang, setLang] = useLocalStorage('preferred_sub_lang', 'ara');
  const [file, setFile] = useState(null); // { name, url }
  const [found, setFound] = useState({ id: null, url: null });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const stageRef = useRef(null);
  const fileRef = useRef(null);
  const request = useRef(0);

  const list = episodes ?? [];
  const episode = episodic ? list.find((e) => e.season === picked?.season && e.number === picked?.number) ?? list[0] ?? null : null;
  const waiting = episodic && episodes === null;
  const torrent = LOCAL && mode === 'torrent';
  // Without the panel, the server follows the site language.
  const serverLang = LOCAL ? lang : uiLang === 'ar' ? 'ara' : 'off';

  useEffect(() => {
    if (!episodic) return;
    let stale = false;
    fetchEpisodes(movie.id).then((all) => { if (!stale) setEpisodes(all.filter((e) => e.number)); });
    return () => { stale = true; };
  }, [movie, episodic]);

  useEffect(() => {
    if (!LOCAL || movie.type !== 'anime') return;
    let stale = false;
    axios.get(`${API_BASE}/api/search/anime-torrents`, { params: { title: movie.title } })
      .then((res) => { if (!stale) setAnimeTorrents(res.data?.torrents ?? []); })
      .catch(() => {});
    return () => { stale = true; };
  }, [movie]);

  useEffect(() => {
    const update = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);

  // Our own <video> (torrent mode) shows the subtitle file directly.
  const season = episode?.season;
  const number = episode?.number;
  const subId = `${lang}|${season}|${number}`;
  const wantsSub = torrent && !file && lang !== 'off' && !waiting;
  useEffect(() => {
    if (!wantsSub) return;
    let stale = false;
    findSubtitle(movie, number ? { season, number } : null, lang).catch(() => null)
      .then((url) => { if (!stale) setFound({ id: `${lang}|${season}|${number}`, url }); });
    return () => { stale = true; };
  }, [wantsSub, movie, season, number, lang]);

  const subUrl = file?.url ?? (wantsSub && found.id === subId ? found.url : null);
  const subStatus = torrent
    ? file ? `${t.subFile} ${file.name}` : lang === 'off' ? t.subIsOff : found.id !== subId ? t.subLoading : found.url ? t.subReady : t.subNone
    : server === 1 ? (lang === 'off' ? t.subServerOff : t.subServerAsked) : t.subServerMenu;

  const startTorrent = async (params) => {
    const id = ++request.current;
    setStream({ status: 'loading' });
    try {
      const { data } = await axios.get(`${API_BASE}/api/torrent/start`, { params });
      if (id === request.current) setStream({ status: 'ready', url: data.streamUrl });
    } catch (err) {
      if (id === request.current) setStream({ status: 'error', message: err.response?.data?.error });
    }
  };
  const playRelease = (url) => { setMode('torrent'); setTorrentUrl(url); startTorrent({ torrentUrl: url }); };
  const openTorrent = () => {
    if (torrent) return;
    if (animeTorrents[0]) { playRelease(torrentUrl ?? animeTorrents[0].torrentUrl); return; }
    setMode('torrent');
    const magnet = movie.torrents?.[0]?.magnet;
    if (magnet) startTorrent({ magnet }); else setStream({ status: 'error', message: t.noTorrent });
  };
  const openServer = (n) => { request.current += 1; setStream({ status: 'idle' }); setMode('direct'); setServer(n); };
  const pickLang = (next) => { setFile(null); setLang(next); };
  const openFile = async (f) => {
    try { setFile({ name: f.name, url: await readSubtitleFile(f) }); } catch { setFile(null); }
  };
  const toggleFullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : stageRef.current?.requestFullscreen?.())?.catch?.(() => {});

  const pill = (on) => `min-h-11 rounded-full px-5 text-sm font-semibold transition-colors ${on ? 'bg-velvet text-white' : 'bg-panel hover:bg-raised'}`;

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-4">
          <button type="button" onClick={onBack} className="flex min-h-11 items-center gap-2 text-sm font-semibold text-mute hover:text-ink"><ArrowRight size={18} className="ltr:rotate-180" />{t.backToHome}</button>
          <button type="button" onClick={toggleFullscreen} className="flex min-h-11 items-center gap-2 text-sm font-semibold text-mute hover:text-ink"><Maximize2 size={18} />{t.fullscreen}</button>
        </div>

        <div ref={stageRef} className={`relative overflow-hidden bg-black ${isFullscreen ? 'h-full w-full' : '-mx-4 aspect-video sm:mx-auto sm:w-full sm:max-w-[calc(72dvh*16/9)] sm:rounded-3xl'}`}>
          {waiting ? <Status>{t.loadingEpisodes}</Status>
            : !torrent ? (
              <iframe key={`${server}-${season}-${number}`} src={serverUrl(server, movie, episode, serverLang)} title={movie.title} className="h-full w-full border-0" allowFullScreen
                allow="accelerometer *; autoplay *; clipboard-write *; encrypted-media *; gyroscope *; picture-in-picture *; fullscreen *" />
            ) : stream.status === 'ready' ? (
              <video key={stream.url} src={stream.url} controls autoPlay playsInline className="h-full w-full object-contain">
                {subUrl && <track key={subUrl} kind="subtitles" src={subUrl} srcLang={lang === 'eng' ? 'en' : 'ar'} label={lang === 'eng' ? t.english : t.arabic} default ref={(el) => { if (el) el.track.mode = 'showing'; }} />}
              </video>
            ) : stream.status === 'error' ? (
              <div className="flex h-full flex-col items-center justify-center gap-4 p-4 text-center">
                <p className="max-w-[48ch] text-sm leading-relaxed sm:text-base">{stream.message || t.allFailed}</p>
                <button type="button" onClick={() => openServer(1)} className="btn btn-main">{t.switchToDirect}</button>
              </div>
            ) : <Status>{t.buffering}</Status>}
          {isFullscreen && <button type="button" onClick={toggleFullscreen} aria-label={t.exitFullscreen} className="absolute start-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-black/70 hover:bg-velvet"><Minimize2 size={18} /></button>}
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-[1fr_22rem]">
        <div className="flex min-w-0 flex-col gap-10">
          <div className="flex items-start gap-6">
            <Poster item={movie} className="hidden aspect-[2/3] w-36 shrink-0 rounded-2xl sm:block" />
            <div className="flex min-w-0 flex-col gap-3">
              <h1 className="text-4xl leading-tight text-balance break-words sm:text-5xl sm:leading-[1.15]" dir="auto">{movie.title}</h1>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-mute">
                <span>{typeLabel(movie, t)}</span>
                {hasYear(movie) && <span>{movie.year}</span>}
                {hasRating(movie) && <span className="flex items-center gap-1 text-ink"><Star size={14} className="fill-marquee text-marquee" />{movie.rating}</span>}
                {episode && <span className="text-ink">{t.season} {season}، {t.episode} {number}</span>}
                {movie.type === 'anime' && <span>{t.jpAudio}</span>}
              </p>
              <p className="max-w-[68ch] leading-relaxed text-ink/85" dir="auto">{movie.summary || t.noSummary}</p>
            </div>
          </div>

          {episodic && !waiting && (list.length
            ? <EpisodeList episodes={list} current={episode} onPick={(e) => { setPicked(e); saveLastEpisode(movie, e); }} t={t} />
            : <p className="text-sm text-mute">{t.noEpisodes}</p>)}

          {LOCAL && animeTorrents.length > 0 && (
            <section className="flex flex-col gap-4">
              <h2 className="text-2xl leading-none">{t.releases}</h2>
              <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto">
                {animeTorrents.map((r) => (
                  <li key={r.torrentUrl}>
                    <button type="button" onClick={() => playRelease(r.torrentUrl)} aria-pressed={torrent && torrentUrl === r.torrentUrl}
                      className={`flex min-h-12 w-full items-center gap-4 rounded-2xl px-4 py-2 text-start text-sm ${torrent && torrentUrl === r.torrentUrl ? 'bg-velvet' : 'hover:bg-panel'}`}>
                      <span className="min-w-0 flex-1 truncate" dir="ltr">{r.title}</span>
                      <span className="shrink-0 text-xs tabular-nums" dir="ltr">{r.size}</span>
                      <span className="hidden shrink-0 text-xs sm:block">{r.seeders} {t.seeders}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="flex flex-col gap-10">
          <section className="flex flex-col gap-4">
            <h2 className="text-2xl leading-none">{t.servers}</h2>
            <div className="grid grid-cols-2 gap-2">
              {SERVERS.map((n) => <button key={n} type="button" aria-pressed={!torrent && server === n} onClick={() => openServer(n)} className={pill(!torrent && server === n)}>{t.server} {n}</button>)}
              {LOCAL && <button type="button" aria-pressed={torrent} onClick={openTorrent} className={`${pill(torrent)} col-span-2`}>{t.torrentShort}</button>}
            </div>
            {!torrent && <p className="text-sm leading-relaxed text-mute">{t.serverHint}</p>}
          </section>

          {LOCAL && (
            <section className="flex flex-col gap-4">
              <h2 className="text-2xl leading-none">{t.subtitles}</h2>
              <div className="flex flex-wrap gap-2">
                {[['ara', t.arabic], ['eng', t.english], ['off', t.subOff]].map(([id, label]) => {
                  const on = lang === id && !(torrent && file);
                  return <button key={id} type="button" aria-pressed={on} onClick={() => pickLang(id)} className={pill(on)}>{label}</button>;
                })}
              </div>
              <p role="status" className="text-sm leading-relaxed break-words text-mute">{subStatus}</p>
              {torrent && (
                <>
                  <input ref={fileRef} type="file" accept=".srt,.vtt" className="hidden" onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; if (f) openFile(f); }} />
                  <button type="button" onClick={() => fileRef.current.click()} className="btn"><Upload size={18} />{t.subUpload}</button>
                </>
              )}
              <a href={`https://www.opensubtitles.org/ar/search/sublanguageid-ara/moviename-${encodeURIComponent(movie.title)}`} target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-2 self-start text-sm font-semibold underline underline-offset-4"><ExternalLink size={16} />{t.externalSubSearch}</a>
            </section>
          )}
        </aside>
      </div>

      <Rail title={t.related} items={allMovies.filter((m) => m.id !== movie.id && m.type === movie.type).slice(0, 14)} onPlay={onPlayOtherMovie} t={t} />
    </div>
  );
}

function Status({ children }) {
  return <div role="status" className="flex h-full flex-col items-center justify-center gap-4 text-sm text-mute"><Loader2 size={36} className="animate-spin text-marquee" />{children}</div>;
}
