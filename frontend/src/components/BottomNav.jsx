import { TABS } from '../lib/tabs';

const label = (id, t) => (id === 'all' ? t.home : id === 'kdrama' ? t.kdramaShort : t[id]);

/** Red strip: down the side on desktop, along the bottom on phones. */
export default function BottomNav({ activeTab, setActiveTab, t }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex bg-velvet pb-[env(safe-area-inset-bottom)] md:inset-x-auto md:inset-y-0 md:start-0 md:w-24 md:flex-col md:justify-center md:gap-1 md:p-2">
      {TABS.map(({ id, icon: Icon }) => {
        const active = activeTab === id;
        return (
          <button key={id} type="button" onClick={() => setActiveTab(id)} aria-current={active ? 'page' : undefined}
            className="group flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[11px] text-white focus-visible:outline-white md:min-h-18 md:flex-none md:text-xs">
            <span className={`grid h-8 w-12 place-items-center rounded-full transition-colors ${active ? 'bg-black' : 'group-hover:bg-black/25'}`}><Icon size={20} /></span>
            <span className={`max-w-full truncate px-0.5 ${active ? 'font-semibold' : ''}`}>{label(id, t)}</span>
          </button>
        );
      })}
    </nav>
  );
}
