import { openFresh } from './new-release';

describe('openFresh()', () => {
  const gone = new TypeError('Failed to fetch dynamically imported module: https://x/chunk-A.js');
  const go = vi.fn();

  beforeEach(() => { sessionStorage.clear(); go.mockClear(); });
  afterEach(() => vi.restoreAllMocks());

  it('should open the page from the server when a release has taken its code away, in every browser’s words', () => {
    for (const words of [gone.message, 'Importing a module script failed.', 'error loading dynamically imported module: https://x/a.js']) {
      sessionStorage.clear();
      expect(openFresh(new TypeError(words), '/resume', go), words).toBe(true);
    }
    expect(go).toHaveBeenCalledTimes(3);
    expect(go).toHaveBeenCalledWith('/resume');
  });

  it('should never reload in a loop', () => {
    expect(openFresh(gone, '/resume', go)).toBe(true);
    expect(openFresh(gone, '/resume', go)).toBe(false);
    expect(go).toHaveBeenCalledTimes(1);
  });

  it('should leave other errors, and a visitor who is offline, where they are', () => {
    expect(openFresh(new Error('Cannot match any routes'), '/x', go)).toBe(false);
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    expect(openFresh(gone, '/resume', go)).toBe(false);
    expect(go).not.toHaveBeenCalled();
  });
});
