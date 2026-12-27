export const typeLabel = (item, t) =>
  ({ anime: t.animeBadge, kdrama: t.kdramaBadge, series: t.seriesBadge })[item.type] ?? t.movieBadge;
export const hasRating = (item) => Boolean(item.rating) && item.rating !== 'N/A';
export const hasYear = (item) => Boolean(item.year) && item.year !== 'N/A';
