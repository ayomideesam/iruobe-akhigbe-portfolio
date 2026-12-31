export interface Work { what: string; when: string }

const URL = 'https://api.github.com/repos/ayomideesam/iruobe-akhigbe-portfolio/commits?sha=development&per_page=3';
let asked: Promise<Work[]> | null = null;

/** "3 hours ago", in whole units. */
export function ago(then: number, now = Date.now()): string {
  const minutes = Math.max(0, Math.floor((now - then) / 60000));
  if (minutes < 1) return 'just now';
  const [n, unit] = minutes < 60 ? [minutes, 'minute'] : minutes < 1440 ? [Math.floor(minutes / 60), 'hour'] : [Math.floor(minutes / 1440), 'day'];
  return `${n} ${unit}${n === 1 ? '' : 's'} ago`;
}

/** A commit's first line as a sentence, without the `feat:` in front. */
export function plain(message: string): string {
  const line = message.split('\n')[0].replace(/^\w+(\([^)]*\))?!?:\s*/, '');
  return line.charAt(0).toUpperCase() + line.slice(1);
}

/** The last things pushed to this very site. Asked for once a visit, and empty when GitHub cannot be reached. */
export function latestWork(): Promise<Work[]> {
  return asked ??= fetch(URL, { signal: AbortSignal.timeout(4000) })
    .then(r => r.ok ? r.json() as Promise<{ commit: { message: string; author: { date: string } } }[]> : Promise.reject(new Error(String(r.status))))
    .then(list => list.map(({ commit }) => ({ what: plain(commit.message), when: ago(Date.parse(commit.author.date)) })))
    .catch(() => { asked = null; return []; });
}
