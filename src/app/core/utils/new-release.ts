const KEY = 'iru-reloaded-at';
const ONCE_IN = 60_000;

/** A page's code could not be fetched. On an open tab that usually means a new release has replaced the files it knows. */
const fileGone = (error: unknown): boolean =>
  /dynamically imported module|importing a module script failed|module script/i.test(String((error as Error | null)?.message ?? error));

/**
 * Opens `url` from the server when its code is gone, so the press still leads somewhere. Once a minute at most: if the
 * fresh copy fails as well, the trouble is the network and another reload would only loop.
 */
export function openFresh(error: unknown, url: string, go: (url: string) => void = to => location.assign(to)): boolean {
  if (!fileGone(error) || !navigator.onLine) return false;
  try {
    if (Date.now() - Number(sessionStorage.getItem(KEY)) < ONCE_IN) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    return false; // without a note of the last reload there is nothing to stop a loop
  }
  go(url);
  return true;
}
