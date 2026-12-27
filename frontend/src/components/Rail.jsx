import MovieCard from './MovieCard';

export default function Rail({ title, items, onPlay, onShowAll, t, ranked = false }) {
  if (!items.length) return null;
  return (
    <section className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-3xl leading-none sm:text-4xl">{title}</h2>
        {onShowAll && <button type="button" onClick={onShowAll} className="min-h-11 shrink-0 text-sm font-semibold text-marquee hover:underline">{t.showAll}</button>}
      </div>
      <div className="-mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 no-scrollbar sm:-mx-8 sm:scroll-px-8 sm:gap-5 sm:px-8">
        {items.map((item, i) => (
          <MovieCard key={item.id} movie={item} onPlay={onPlay} t={t} rank={ranked ? i + 1 : undefined}
            className={`shrink-0 snap-start ${ranked ? '' : 'w-36 sm:w-44'}`} />
        ))}
      </div>
    </section>
  );
}
