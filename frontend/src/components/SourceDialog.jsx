import { useEffect, useRef, useState } from 'react';
import { isValidUrl } from '../lib/library';

export default function SourceDialog({ t, onClose, onSave }) {
  const ref = useRef(null);
  const [error, setError] = useState(false);
  useEffect(() => { const d = ref.current; if (!d.open) d.showModal(); }, []);

  const submit = (e) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const url = form.get('url').trim();
    if (!isValidUrl(url)) { setError(true); return; }
    onSave({ name: form.get('name').trim(), url });
  };
  const field = 'h-11 w-full rounded-lg border border-line bg-night px-3 text-base outline-none focus:border-marquee';

  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="source-title" className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-xl border border-line bg-panel p-5 text-ink backdrop:bg-black/70 sm:p-6">
      <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <h2 id="source-title" className="text-xl font-semibold">{t.addSource}</h2>
        <label className="flex flex-col gap-2 text-sm font-semibold">{t.sourceName}
          <input name="name" placeholder={t.sourceNamePh} className={`${field} font-normal placeholder:text-mute`} />
        </label>
        <div className="flex flex-col gap-2">
          <label htmlFor="source-url" className="text-sm font-semibold">{t.sourceUrl}</label>
          <input id="source-url" name="url" type="url" dir="ltr" aria-invalid={error} aria-describedby="source-hint" onChange={() => setError(false)} placeholder="https://example.com/video.m3u8" className={`${field} placeholder:text-mute`} />
          {error && <p role="alert" className="text-sm text-alert">{t.badUrl}</p>}
          <p id="source-hint" className="text-sm leading-relaxed text-mute">{t.sourceHint} <code dir="ltr" className="inline-block text-ink">{'{imdb} {title} {year} {season} {episode}'}</code></p>
        </div>
        <div className="flex gap-3">
          <button type="submit" className="btn btn-main">{t.saveSource}</button>
          <button type="button" onClick={onClose} className="btn">{t.cancel}</button>
        </div>
      </form>
    </dialog>
  );
}
