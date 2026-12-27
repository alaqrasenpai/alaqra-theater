import { useEffect, useRef, useState } from 'react';
import { ArrowRight, FolderOpen, Plus, RotateCcw, Star, Trash2, Upload } from 'lucide-react';
import { fetchEpisodes } from '../services/api';
import { addSource, getLastEpisode, isEpisodic, listSources, removeSource, saveLastEpisode, videoKey } from '../lib/library';
import { findSubtitle, readSubtitleFile } from '../lib/subtitles';
import { typeLabel, hasRating, hasYear } from '../lib/labels';
import { useLocalStorage } from '../hooks/useLocalStorage';
import Player from './Player';
import Poster from './Poster';
import Rail from './Rail';
import EpisodeList from './EpisodeList';
import SourceDialog from './SourceDialog';

function useSubtitle(movie, episode, key, enabled) {
  const [lang, setLang] = useLocalStorage('preferred_sub_lang', 'ara');
  const [upload, setUpload] = useState(null); // { key, url, name }
  const [result, setResult] = useState({ id: null, url: null });
  const uploaded = upload?.key === key ? upload : null;
  const id = `${key}|${lang}`;
  const wanted = enabled && !uploaded && lang !== 'off';

  useEffect(() => {
    if (!wanted) return;
    let stale = false;
    findSubtitle(movie, episode, lang).catch(() => null).then((url) => { if (!stale) setResult({ id, url }); });
    return () => { stale = true; };
  }, [wanted, id, movie, episode, lang]);

  const ready = result.id === id;
  return {
    lang: uploaded ? 'file' : lang,
    url: uploaded ? uploaded.url : wanted && ready ? result.url : null,
    status: uploaded ? 'file' : lang === 'off' ? 'off' : !enabled ? 'idle' : !ready ? 'loading' : result.url ? 'ready' : 'none',
    fileName: uploaded?.name,
    pick: (next) => { setUpload(null); setLang(next); },
    open: async (file) => {
      try { setUpload({ key, name: file.name, url: await readSubtitleFile(file) }); } catch { setUpload(null); setResult({ id, url: null }); }
    },
  };
}

function FileButton({ accept, onFile, className, children }) {
  const ref = useRef(null);
  return (
    <>
      <input ref={ref} type="file" accept={accept} className="hidden" onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; if (f) onFile(f); }} />
      <button type="button" className={className} onClick={() => ref.current.click()}>{children}</button>
    </>
  );
}

export default function TitlePage({ movie, onBack, related, onOpen, uiLang, t }) {
  const episodic = isEpisodic(movie);
  const [episodes, setEpisodes] = useState(null);
  const [picked, setPicked] = useState(() => getLastEpisode(movie));
  const [localFile, setLocalFile] = useState(null); // { key, url, name }
  const [chosen, setChosen] = useState(null);       // { key, id }
  const [failed, setFailed] = useState({ key: null, ids: [] });
  const [attempt, setAttempt] = useState(0);
  const [adding, setAdding] = useState(false);
  const [, refresh] = useState(0);

  useEffect(() => {
    if (!episodic) return;
    let stale = false;
    fetchEpisodes(movie.id).then((list) => { if (!stale) setEpisodes(list.filter((e) => e.number)); });
    return () => { stale = true; };
  }, [movie, episodic]);

  const list = episodes ?? [];
  const at = Math.max(0, list.findIndex((e) => e.season === picked?.season && e.number === picked?.number));
  const episode = episodic ? list[at] ?? null : null;
  const next = episodic ? list[at + 1] : null;
  const waiting = episodic && episodes === null;
  const key = videoKey(movie, episode);

  const file = localFile?.key === key ? { id: 'file', name: localFile.name, url: localFile.url, isFile: true } : null;
  const sources = waiting ? [] : [...(file ? [file] : []), ...listSources(movie, episode)];
  const failedIds = failed.key === key ? failed.ids : [];
  const source = (chosen?.key === key && sources.find((s) => s.id === chosen.id)) || sources.find((s) => !failedIds.includes(s.id)) || sources[0];
  const broken = source && failedIds.includes(source.id);
  const subtitle = useSubtitle(movie, episode, key, Boolean(source));

  const pickEpisode = (e) => { setPicked(e); saveLastEpisode(movie, e); };
  const pickSource = (id) => { setFailed({ key, ids: failedIds.filter((f) => f !== id) }); setChosen({ key, id }); setAttempt((n) => n + 1); };
  const handleFail = () => {
    const ids = [...failedIds, source.id];
    setFailed({ key, ids });
    const fallback = sources.find((s) => !ids.includes(s.id));
    if (fallback) setChosen({ key, id: fallback.id });
  };
  const openFile = (f) => {
    if (localFile) URL.revokeObjectURL(localFile.url);
    setLocalFile({ key, name: f.name, url: URL.createObjectURL(f) });
    pickSource('file');
  };

  const sourceName = (s, i) => s.name || `${s.isServer ? t.server : t.source} ${i + 1}`;
  const subText = { file: `${t.subFile} ${subtitle.fileName}`, off: t.subIsOff, loading: t.subLoading, ready: t.subReady, none: t.subNone, idle: '' }[subtitle.status];
  const chip = (on) => `min-h-11 rounded-lg px-4 text-sm font-semibold transition-colors ${on ? 'bg-ink text-night' : 'bg-panel hover:bg-raised'}`;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4">
        <button type="button" onClick={onBack} className="flex min-h-11 items-center gap-2 self-start text-sm font-semibold text-mute hover:text-ink"><ArrowRight size={18} className="ltr:rotate-180" />{t.backToHome}</button>

        <div className="relative -mx-4 aspect-video overflow-hidden bg-black sm:mx-auto sm:w-full sm:max-w-[calc(72dvh*16/9)] sm:rounded-xl">
          {source && !broken ? (
            <Player key={`${key}|${source.id}|${attempt}`} url={source.url} storageKey={key} subtitleUrl={subtitle.url} uiLang={uiLang} t={t} onFail={handleFail} onNext={next ? () => pickEpisode(next) : undefined} />
          ) : (
            <>
              <img src={movie.poster} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-25 blur-2xl" />
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center sm:gap-5">
                {waiting ? <p className="text-mute">{t.loadingEpisodes}</p> : (
                  <>
                    <h2 className="text-base font-semibold sm:text-2xl">{broken ? t.allFailed : t.noSourceTitle}</h2>
                    <p className="hidden max-w-[48ch] leading-relaxed text-ink/80 sm:block">{broken ? t.allFailedBody : t.noSourceBody}</p>
                    <div className="flex flex-wrap justify-center gap-2 sm:gap-3">
                      {broken
                        ? <button type="button" onClick={() => pickSource(source.id)} className="btn btn-main"><RotateCcw size={18} />{t.retry}</button>
                        : <FileButton accept="video/*,.mkv" onFile={openFile} className="btn btn-main"><FolderOpen size={18} />{t.openFile}</FileButton>}
                      <button type="button" onClick={() => setAdding(true)} className="btn"><Plus size={18} />{t.addSource}</button>
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </div>
        {!broken && failedIds.length > 0 && source && <p role="status" className="text-sm text-marquee">{t.switched} {sourceName(source, sources.indexOf(source))}</p>}
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <div className="flex min-w-0 flex-col gap-8">
          <div className="flex items-start gap-5">
            <Poster item={movie} className="hidden aspect-[2/3] w-28 shrink-0 rounded-lg sm:block" />
            <div className="flex min-w-0 flex-col gap-3">
              <h1 className="text-2xl leading-snug font-bold text-balance sm:text-3xl" dir="auto">{movie.title}</h1>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-mute">
                <span>{typeLabel(movie, t)}</span>
                {hasYear(movie) && <span>{movie.year}</span>}
                {hasRating(movie) && <span className="flex items-center gap-1 text-ink"><Star size={14} className="fill-marquee text-marquee" />{movie.rating}</span>}
                {episode && <span className="text-ink">{t.season} {episode.season}، {t.episode} {episode.number}</span>}
              </p>
              <p className="max-w-[68ch] leading-relaxed text-ink/85" dir="auto">{movie.summary || t.noSummary}</p>
            </div>
          </div>
          {episodic && !waiting && (list.length ? <EpisodeList episodes={list} current={episode} onPick={pickEpisode} t={t} /> : <p className="text-sm text-mute">{t.noEpisodes}</p>)}
        </div>

        <aside className="flex flex-col gap-8">
          <section className="flex flex-col gap-3">
            <h2 className="text-2xl leading-none">{t.sources}</h2>
            {sources.map((s, i) => (
              <div key={s.id} className="flex gap-2">
                <button type="button" onClick={() => pickSource(s.id)} aria-pressed={s === source} className={`${chip(s === source)} min-w-0 flex-1 truncate text-start`} dir="auto">{sourceName(s, i)}</button>
                {!s.builtIn && !s.isFile && <button type="button" aria-label={`${t.removeSource}: ${sourceName(s, i)}`} onClick={() => { removeSource(movie, episode, s); refresh((n) => n + 1); }} className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-mute hover:bg-panel hover:text-alert"><Trash2 size={18} /></button>}
              </div>
            ))}
            <button type="button" disabled={waiting} onClick={() => setAdding(true)} className="btn"><Plus size={18} />{t.addSource}</button>
            <FileButton accept="video/*,.mkv" onFile={openFile} className="btn"><FolderOpen size={18} />{t.openFile}</FileButton>
          </section>

          <section className="flex flex-col gap-3">
            <h2 className="text-2xl leading-none">{t.subtitles}</h2>
            <div className="flex flex-wrap gap-2">
              {[['ara', t.arabic], ['eng', t.english], ['off', t.subOff]].map(([id, label]) => (
                <button key={id} type="button" aria-pressed={subtitle.lang === id} onClick={() => subtitle.pick(id)} className={chip(subtitle.lang === id)}>{label}</button>
              ))}
            </div>
            <FileButton accept=".srt,.vtt" onFile={subtitle.open} className="btn"><Upload size={18} />{t.subUpload}</FileButton>
            {subText && <p role="status" className="text-sm leading-relaxed break-words text-mute">{subText}</p>}
          </section>
        </aside>
      </div>

      <Rail title={t.related} items={related.filter((m) => m.id !== movie.id && m.type === movie.type).slice(0, 14)} onPlay={onOpen} t={t} />

      {adding && <SourceDialog t={t} onClose={() => setAdding(false)} onSave={(s) => { const id = addSource(movie, episode, s); setAdding(false); pickSource(id); }} />}
    </div>
  );
}
