import { useEffect, useRef } from 'react';
import Artplayer from 'artplayer';
import arabic from 'artplayer/i18n/ar';
import { getPosition, savePosition } from '../lib/library';

const isHls = (url) => /\.m3u8($|[?#])/i.test(url);
const icon = (paths) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
const ICONS = {
  back: icon('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'),
  forward: icon('<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>'),
  next: icon('<path d="m5 4 10 8-10 8z"/><path d="M19 5v14"/>'),
};

function addTrackMenu(art, name, label, options, onPick) {
  const current = options.find((o) => o.default) ?? options[0];
  art.setting.update({
    name, html: label, tooltip: current.html, width: 220, selector: options,
    onSelect(item) { onPick(item.value); return item.html; },
  });
}

async function playHls(art, video, url, t, fail) {
  const { default: Hls } = await import('hls.js');
  if (art.isDestroy) return;
  if (!Hls.isSupported()) { video.src = url; return; }

  const hls = new Hls();
  art.on('destroy', () => hls.destroy());
  hls.on(Hls.Events.MANIFEST_PARSED, () => {
    if (hls.levels.length < 2) return;
    const levels = hls.levels
      .map((l, value) => ({ html: l.height ? `${l.height}p` : `${Math.round(l.bitrate / 1000)} kbps`, value, rate: l.bitrate }))
      .sort((a, b) => b.rate - a.rate)
      .filter((l, i, all) => all.findIndex((o) => o.html === l.html) === i);
    addTrackMenu(art, 'quality', t.quality, [{ html: t.auto, value: -1, default: true }, ...levels], (v) => { hls.nextLevel = v; });
  });
  hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, (_, { audioTracks }) => {
    if (audioTracks.length < 2) return;
    addTrackMenu(art, 'audio', t.audio, audioTracks.map((a, value) => ({ html: a.name || a.lang, value, default: value === hls.audioTrack })), (v) => { hls.audioTrack = v; });
  });
  let recovered = false;
  hls.on(Hls.Events.ERROR, (_, data) => {
    if (!data.fatal) return;
    if (data.type === Hls.ErrorTypes.MEDIA_ERROR && !recovered) { recovered = true; hls.recoverMediaError(); } else fail();
  });
  hls.loadSource(url);
  hls.attachMedia(video);
}

/** Ad-free player for direct MP4/WebM/M3U8 URLs and local files. Remount it (key) to change video. */
export default function Player({ url, storageKey, subtitleUrl, uiLang, t, onFail, onNext }) {
  const boxRef = useRef(null);
  const artRef = useRef(null);
  const handlers = useRef({ onFail, onNext });
  const hasNext = Boolean(onNext);

  useEffect(() => { handlers.current = { onFail, onNext }; });

  useEffect(() => {
    let failed = false;
    const fail = () => { if (!failed) { failed = true; handlers.current.onFail?.(); } };
    const skip = (seconds) => function onClick() { this.seek = Math.max(0, this.currentTime + seconds); };

    const art = new Artplayer({
      container: boxRef.current,
      url,
      type: isHls(url) ? 'm3u8' : '',
      customType: { m3u8: (video, src, instance) => playHls(instance, video, src, t, fail) },
      lang: uiLang === 'ar' ? 'ar' : 'en',
      i18n: { ar: arabic },
      theme: '#e5202c',
      autoplay: true,
      setting: true, playbackRate: true, aspectRatio: true, subtitleOffset: true,
      pip: true, fullscreen: true, fullscreenWeb: true, airplay: true,
      hotkey: true, mutex: true, playsInline: true, lock: true, fastForward: true, autoOrientation: true, miniProgressBar: true,
      settings: [{
        name: 'subtitle-size', html: t.subSize, tooltip: '26px', range: [26, 16, 52, 2],
        onChange(item) { this.subtitle.style({ fontSize: `${item.range[0]}px` }); return `${item.range[0]}px`; },
      }],
      controls: [
        { name: 'back10', position: 'left', index: 11, html: ICONS.back, tooltip: t.back10, click: skip(-10) },
        { name: 'forward10', position: 'left', index: 12, html: ICONS.forward, tooltip: t.fwd10, click: skip(10) },
        ...(hasNext ? [{ name: 'next', position: 'left', index: 13, html: ICONS.next, tooltip: t.nextEpisode, click: () => handlers.current.onNext?.() }] : []),
      ],
    });
    artRef.current = art;

    let lastSaved = 0;
    art.once('video:loadedmetadata', () => {
      const position = getPosition(storageKey);
      if (position > 5) art.currentTime = position;
    });
    art.on('video:timeupdate', () => {
      if (Math.abs(art.currentTime - lastSaved) < 5 || !Number.isFinite(art.duration) || !art.duration) return;
      lastSaved = art.currentTime;
      savePosition(storageKey, art.currentTime, art.duration);
    });
    art.on('video:ended', () => handlers.current.onNext?.());
    // hls.js reports its own errors; this covers plain files.
    art.on('video:error', () => { if (!isHls(url)) fail(); });

    return () => {
      if (art.currentTime > 5 && Number.isFinite(art.duration)) savePosition(storageKey, art.currentTime, art.duration);
      artRef.current = null;
      art.destroy(true);
    };
  }, [url, storageKey, uiLang, t, hasNext]);

  useEffect(() => {
    const art = artRef.current;
    if (!art) return;
    if (subtitleUrl) {
      art.subtitle.switch(subtitleUrl, { type: 'vtt', escape: true }).catch(() => {});
      art.subtitle.show = true;
    } else {
      art.subtitle.show = false;
    }
  }, [subtitleUrl, url, storageKey, uiLang, t, hasNext]);

  return <div ref={boxRef} dir="ltr" className="absolute inset-0" />;
}
