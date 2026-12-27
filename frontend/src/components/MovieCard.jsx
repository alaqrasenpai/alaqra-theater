import Poster from './Poster';
import { getProgress } from '../lib/library';
import { typeLabel, hasRating, hasYear } from '../lib/labels';

export default function MovieCard({ movie, onPlay, t, rank, className = '' }) {
  const progress = getProgress(movie);
  return (
    <button type="button" onClick={() => onPlay(movie)} className={`group flex items-end text-start ${className}`}>
      {rank && (
        <span aria-hidden="true" className={`-me-3 shrink-0 font-display text-[7.5rem] leading-[0.72] text-velvet tabular-nums sm:text-[10rem] ${rank > 9 ? 'tracking-tighter' : ''}`}>{rank}</span>
      )}
      <span className={`relative flex min-w-0 flex-col gap-2.5 ${rank ? 'w-36 shrink-0 sm:w-44' : 'flex-1'}`}>
        <span className="relative block aspect-[2/3] w-full overflow-hidden rounded-2xl">
          <Poster item={movie} className="h-full w-full transition-transform duration-300 group-hover:scale-105" />
          {hasRating(movie) && <span className="absolute start-0 top-0 rounded-ee-2xl bg-black px-2.5 py-1 text-xs font-semibold tabular-nums">{movie.rating}</span>}
          {progress > 0 && <span className="absolute inset-x-0 bottom-0 h-1.5 bg-black/80"><span className="block h-full bg-marquee" style={{ width: `${progress * 100}%` }} /></span>}
        </span>
        {!rank && (
          <span className="flex flex-col gap-0.5">
            <span className="truncate text-sm font-semibold transition-colors group-hover:text-marquee" dir="auto">{movie.title}</span>
            <span className="flex gap-2 text-xs text-mute"><span>{typeLabel(movie, t)}</span>{hasYear(movie) && <span>{movie.year}</span>}</span>
          </span>
        )}
        {rank && <span className="sr-only">{rank}. {movie.title}</span>}
      </span>
    </button>
  );
}
