import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Languages, Search, X } from 'lucide-react';
import { fetchAutocomplete } from '../services/api';
import { typeLabel, hasYear } from '../lib/labels';
import Poster from './Poster';

function SearchBox({ t, onSearch, onSelect, autoFocus }) {
  const [query, setQuery] = useState('');
  const [found, setFound] = useState({ query: '', items: [] });
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);
  const term = query.trim();

  useEffect(() => {
    if (term.length < 2) return;
    let stale = false;
    const timer = setTimeout(async () => {
      const items = await fetchAutocomplete(term);
      if (!stale) setFound({ query: term, items });
    }, 250);
    return () => { stale = true; clearTimeout(timer); };
  }, [term]);

  const submit = (e) => { e.preventDefault(); setOpen(false); onSearch(term); };
  const loading = found.query !== term;

  return (
    <div ref={boxRef} className="relative w-full"
      onBlur={(e) => { if (!boxRef.current.contains(e.relatedTarget)) setOpen(false); }}
      onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}>
      <form onSubmit={submit} role="search" className="flex h-12 items-center rounded-full bg-panel ps-4 focus-within:ring-2 focus-within:ring-marquee">
        <Search size={18} className="shrink-0 text-mute" />
        <input value={query} autoFocus={autoFocus} onFocus={() => setOpen(true)} onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          aria-label={t.searchTitle} placeholder={t.searchPlaceholder} enterKeyHint="search"
          className="h-full min-w-0 flex-1 bg-transparent px-3 text-base outline-none placeholder:text-mute sm:text-sm" />
        {query && <button type="button" aria-label={t.clearSearch} onClick={() => { setQuery(''); onSearch(''); }} className="grid h-11 w-11 shrink-0 place-items-center text-mute hover:text-ink"><X size={18} /></button>}
      </form>

      {open && term.length >= 2 && (
        <div className="absolute inset-x-0 top-full z-50 mt-2 max-h-[70vh] overflow-y-auto rounded-3xl border border-line bg-panel p-2 shadow-2xl">
          {loading ? <p className="p-3 text-sm text-mute">{t.loading}</p>
            : !found.items.length ? <p className="p-3 text-sm text-mute">{t.noResults}</p>
            : <>
              {found.items.map((item) => (
                <button key={item.id} type="button" onClick={() => { setOpen(false); onSelect(item); }} className="flex w-full items-center gap-3 rounded-2xl p-1.5 text-start hover:bg-raised">
                  <Poster item={{ ...item, title: '' }} className="h-14 w-10 shrink-0 rounded" />
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="truncate text-sm font-semibold" dir="auto">{item.title}</span>
                    <span className="flex gap-2 text-xs text-mute"><span>{typeLabel(item, t)}</span>{hasYear(item) && <span>{item.year}</span>}</span>
                  </span>
                </button>
              ))}
              <button type="button" onClick={submit} className="min-h-11 w-full truncate px-3 text-sm font-semibold text-marquee hover:underline">{t.viewAllResults} "{term}"</button>
            </>}
        </div>
      )}
    </div>
  );
}

export default function Navbar({ onSearch, onHome, uiLang, setUiLang, t, onSelectMovie }) {
  const [mobileSearch, setMobileSearch] = useState(false);
  const closeAnd = (fn) => (value) => { if (value !== '') setMobileSearch(false); fn(value); };

  return (
    <header className="sticky top-0 z-30 bg-black">
      <div className="mx-auto flex h-18 max-w-[90rem] items-center gap-4 px-4 sm:px-8">
        {mobileSearch ? (
          <>
            <button type="button" aria-label={t.closeSearch} onClick={() => setMobileSearch(false)} className="-ms-2 grid h-11 w-11 shrink-0 place-items-center"><ArrowRight size={22} className="ltr:rotate-180" /></button>
            <SearchBox t={t} onSearch={closeAnd(onSearch)} onSelect={closeAnd(onSelectMovie)} autoFocus />
          </>
        ) : (
          <>
            <button type="button" onClick={onHome} className="shrink-0 font-display text-3xl leading-none whitespace-nowrap" dir="ltr">Alaqra <span className="text-marquee">theater</span></button>
            <div className="mx-auto hidden w-full max-w-lg md:block"><SearchBox t={t} onSearch={onSearch} onSelect={onSelectMovie} /></div>
            <button type="button" aria-label={t.searchTitle} onClick={() => setMobileSearch(true)} className="ms-auto grid h-11 w-11 place-items-center md:hidden"><Search size={22} /></button>
            <button type="button" onClick={() => setUiLang(uiLang === 'ar' ? 'en' : 'ar')} title={uiLang === 'ar' ? 'Switch to English' : 'التحويل للعربية'} className="flex h-11 shrink-0 items-center gap-1.5 text-sm font-semibold text-mute hover:text-ink"><Languages size={18} />{t.langSwitch}</button>
          </>
        )}
      </div>
    </header>
  );
}
