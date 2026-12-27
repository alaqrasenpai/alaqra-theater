const AR = {
  Action: 'أكشن', Adventure: 'مغامرات', Animation: 'رسوم متحركة', Biography: 'سيرة', Comedy: 'كوميديا', Crime: 'جريمة', Documentary: 'وثائقي',
  Drama: 'دراما', Family: 'عائلي', Fantasy: 'فانتازيا', History: 'تاريخ', Historical: 'تاريخ', Horror: 'رعب', Music: 'موسيقى', Mystery: 'غموض',
  Romance: 'رومانسي', 'Sci-Fi': 'خيال علمي', 'Science-Fiction': 'خيال علمي', Sport: 'رياضة', Sports: 'رياضة', Supernatural: 'خوارق', Thriller: 'إثارة', War: 'حرب', Western: 'غرب أمريكي',
  Medical: 'طبي', Legal: 'قانوني', Children: 'أطفال', Food: 'طعام', Travel: 'سفر', Espionage: 'تجسس',
};
const CATEGORY_NAMES = new Set(['Anime', 'K-Drama']);

export const genreLabel = (genre, lang) => (lang === 'ar' && AR[genre]) || genre;

/** Genres shared by at least three titles, most common first. */
export function commonGenres(items) {
  const counts = new Map();
  items.forEach((m) => m.genres?.forEach((g) => counts.set(g, (counts.get(g) ?? 0) + 1)));
  return [...counts].filter(([g, n]) => n >= 3 && n < items.length && !CATEGORY_NAMES.has(g)).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([g]) => g);
}
