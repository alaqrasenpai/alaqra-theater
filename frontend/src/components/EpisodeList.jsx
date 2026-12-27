import { useState } from 'react';

export default function EpisodeList({ episodes, current, onPick, t }) {
  const seasons = [...new Set(episodes.map((e) => e.season))].sort((a, b) => a - b);
  const [picked, setPicked] = useState(null);
  const season = picked ?? current?.season ?? seasons[0];

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-4">
        <h2 className="text-2xl leading-none">{t.episodes}</h2>
        {seasons.length > 1 && (
          <select aria-label={t.season} value={season} onChange={(e) => setPicked(Number(e.target.value))} className="h-11 rounded-full bg-panel px-4 text-sm">
            {seasons.map((s) => <option key={s} value={s}>{t.season} {s}</option>)}
          </select>
        )}
      </div>
      <ol className="grid max-h-[26rem] gap-1 overflow-y-auto sm:grid-cols-2">
        {episodes.filter((e) => e.season === season).map((e) => {
          const active = current?.season === e.season && current?.number === e.number;
          return (
            <li key={e.id}>
              <button type="button" onClick={() => onPick(e)} aria-current={active || undefined}
                className={`flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 py-2 text-start ${active ? 'bg-raised font-semibold' : 'hover:bg-panel'}`}>
                <span className={`w-7 shrink-0 text-center font-display tabular-nums ${active ? 'text-marquee' : 'text-mute'}`}>{e.number}</span>
                <span className="min-w-0 truncate text-sm" dir="auto">{e.name || `${t.episode} ${e.number}`}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
