import { useState } from 'react';
import Poster from './Poster';
import { typeLabel, hasRating, hasYear } from '../lib/labels';

function Facts({ item, t }) {
  return (
    <p className="flex flex-wrap gap-x-3 text-sm text-white/85">
      <span>{typeLabel(item, t)}</span>
      {hasYear(item) && <span>{item.year}</span>}
      {hasRating(item) && <span dir="ltr" className="font-semibold text-white">{item.rating} / 10</span>}
    </p>
  );
}

/** A row of posters; picking one opens it like a curtain to show its details. */
export default function FeaturedHero({ movies, onPlay, t }) {
  const picks = movies.filter((m) => m.poster && m.summary).slice(0, 5);
  const [open, setOpen] = useState(0);
  if (!picks.length) return null;

  return (
    <section aria-label={t.picks}>
      {/* Desktop */}
      <div className="hidden h-[30rem] gap-3 lg:flex">
        {picks.map((m, i) => {
          const active = i === open;
          return (
            <div key={m.id} className={`flex min-w-0 basis-0 overflow-hidden rounded-3xl transition-[flex-grow] duration-500 ease-out ${active ? 'grow-[7] bg-velvet' : 'grow'}`}>
              <button type="button" aria-expanded={active} aria-label={m.title} onClick={() => (active ? onPlay(m) : setOpen(i))}
                className={`group h-full overflow-hidden -outline-offset-4 ${active ? 'w-80 shrink-0' : 'w-full'}`}>
                <Poster item={m} eager className={`h-full w-full transition duration-300 ${active ? '' : 'brightness-50 group-hover:brightness-90'}`} />
              </button>
              {active && (
                <div className="flex min-w-0 flex-1 flex-col items-start justify-end gap-4 p-7">
                  <h1 className="line-clamp-4 text-4xl leading-[1.15] text-balance break-words xl:text-5xl xl:leading-[1.1]" dir="auto">{m.title}</h1>
                  <Facts item={m} t={t} />
                  <p className="line-clamp-4 leading-relaxed text-white/90" dir="auto">{m.summary}</p>
                  <button type="button" onClick={() => onPlay(m)} className="mt-1 min-h-12 rounded-full bg-black px-7 font-semibold transition-colors hover:bg-white hover:text-black focus-visible:outline-white">{t.details}</button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Phone and tablet */}
      <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 no-scrollbar sm:-mx-8 sm:scroll-px-8 sm:px-8 lg:hidden">
        {picks.map((m) => (
          <button key={m.id} type="button" onClick={() => onPlay(m)} className="flex w-[78%] shrink-0 snap-start flex-col overflow-hidden rounded-3xl bg-velvet text-start sm:w-80">
            <Poster item={m} eager className="aspect-[4/5] w-full object-top" />
            <span className="flex flex-col gap-1.5 p-4">
              <span className="truncate font-display text-2xl leading-tight" dir="auto">{m.title}</span>
              <Facts item={m} t={t} />
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
