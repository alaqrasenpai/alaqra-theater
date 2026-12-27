// Blender Foundation films, released under Creative Commons Attribution.
export const OPEN_FILMS = [
  {
    id: 'open-tears-of-steel', title: 'Tears of Steel', year: 2012, type: 'movie', open: true, imdbCode: 'tt2285752', genres: ['Sci-Fi', 'Short'],
    poster: 'https://commons.wikimedia.org/wiki/Special:FilePath/Tos-poster.png?width=500',
    summary: 'A group of warriors and scientists gather at the Oude Kerk in Amsterdam to stage a crucial event from the past, in a desperate attempt to rescue the world from destructive robots.',
    sources: [{ id: 'tos', name: 'Blender', url: 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8' }],
  },
  {
    id: 'open-big-buck-bunny', title: 'Big Buck Bunny', year: 2008, type: 'movie', open: true, imdbCode: 'tt1254207', genres: ['Animation', 'Comedy', 'Short'],
    poster: 'https://commons.wikimedia.org/wiki/Special:FilePath/Big_buck_bunny_poster_big.jpg?width=500',
    summary: 'A giant rabbit with a heart bigger than himself takes gentle revenge on three rodents who spoil his morning.',
    sources: [{ id: 'bbb', name: 'Blender', url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8' }],
  },
];
