// Library levels: the channels whose videos the library holds, with the CEFR levels their videos suit (an estimate
// per channel; a learner's level picks the channels that fit it). Channels not listed have no level.
export const CHANNEL_LEVELS = {
  'Easy Dutch': ['a1', 'a2', 'b1'],
  'Dutchies to be': ['a1', 'a2'],
  'Learn Dutch with Bart de Pau': ['a1', 'a2', 'b1'],
  'KETNET JUNIOR': ['a1', 'a2'],
  'Slow Dutch Podcast': ['a2', 'b1'],
  'NOS Jeugdjournaal': ['a2', 'b1'],
  'Schooltv': ['a2', 'b1'],
  'Het Klokhuis': ['b1', 'b2'],
  'NOS': ['b2', 'c1'],
  'Easy English': ['a1', 'a2', 'b1'],
  'BBC Learning English': ['a2', 'b1'],
  'VOA Learning English': ['a2', 'b1'],
  'English with Lucy': ['b1', 'b2'],
  'Speak English With Vanessa': ['b1', 'b2'],
  'TED-Ed': ['b2', 'c1'],
  'Kurzgesagt – In a Nutshell': ['b2', 'c1'],
};
export const LEVELS = ['a1', 'a2', 'b1', 'b2', 'c1'];
export const LENGTHS = { short: [0, 300], mid: [301, 900], long: [901, 0] };

/** "A2–B1" for a channel, or null. */
export const levelOf = (channel) => { const l = CHANNEL_LEVELS[channel]; return l ? `${l[0].toUpperCase()}${l.length > 1 ? `–${l.at(-1).toUpperCase()}` : ''}` : null; };

/** The library query for the API's filters: { lang, level, len } -> options for db.translatedVideos. */
export function libraryFilter({ lang = '', level = '', len = '' } = {}) {
  const o = {};
  if (/^[a-z]{2,3}$/.test(lang)) o.lang = lang;
  if (LEVELS.includes(level)) o.channels = Object.entries(CHANNEL_LEVELS).filter(([, l]) => l.includes(level)).map(([c]) => c);
  if (LENGTHS[len]) { const [a, b] = LENGTHS[len]; if (a) o.minSec = a; if (b) o.maxSec = b; }
  return o;
}
