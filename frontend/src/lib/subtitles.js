import axios from 'axios';
import { API_BASE } from '../services/api';

const toVtt = (text) => {
  const clean = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
    // Styling codes some files carry; players would print them as text.
    .replace(/\{\\[^}]*\}|<\/?font[^>]*>/gi, '').trim();
  const body = clean.startsWith('WEBVTT') ? clean : `WEBVTT\n\n${clean.replace(/(\d\d:\d\d:\d\d),(\d{3})/g, '$1.$2')}`;
  // Drop the promotional cues subtitle sites insert.
  return body.split(/\n{2,}/).filter((cue) => !/opensubtitles|osdb\.link/i.test(cue)).join('\n\n');
};

const toUrl = (text) => URL.createObjectURL(new Blob([toVtt(text)], { type: 'text/vtt;charset=utf-8' }));

export async function readSubtitleFile(file) {
  const bytes = await file.arrayBuffer();
  let text;
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { text = new TextDecoder('windows-1256').decode(bytes); }
  if (!text.includes('-->')) throw new Error('not a subtitle file');
  return toUrl(text);
}

// The backend answers "nothing found" with a one-cue notice instead of an error status.
const NOTICE = /لم يتم العثور على ملف ترجمة|تعذر الاتصال بخادم الترجمة/;

export async function findSubtitle(item, ep, lang) {
  const params = { imdb: item.imdbCode || '', lang, query: item.title };
  if (ep) Object.assign(params, { season: ep.season, episode: ep.number });
  const { data } = await axios.get(`${API_BASE}/api/subtitles/auto`, { params, timeout: 20000, responseType: 'text' });
  if (typeof data !== 'string' || !data.includes('-->') || NOTICE.test(data)) return null;
  return toUrl(data);
}
