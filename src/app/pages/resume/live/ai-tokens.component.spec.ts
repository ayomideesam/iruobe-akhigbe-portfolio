import { cardOf, shapesFor, tokenise } from './ai-tokens.component';

describe('AI tier tokens', () => {
  it('should cover every letter of a line once, in order', () => {
    const text = 'Claude Code · MCP · agent skills', pieces = tokenise(text);
    expect(pieces.map(([a, b]) => text.slice(a, b)).join('')).toBe(text.replace(/\s/g, ''));
    pieces.forEach(([a, b], i) => { expect(b - a).toBeLessThanOrEqual(6); if (i) expect(a).toBeGreaterThanOrEqual(pieces[i - 1][1]); });
  });

  it('should show the versions the line itself names', () => {
    expect(shapesFor('Claude Opus 5.6 & Fable 5.2')).toEqual(['5.6', '5.2']);
  });

  it('should turn into what each of the other lines is about', () => {
    expect(shapesFor('Claude Code · MCP · agent skills')).toEqual(['plug']);
    expect(shapesFor('CLAUDE.md repo constitutions')).toEqual(['#']);
    expect(shapesFor('with tests and audits as the gate')).toEqual(['tick']);
    expect(shapesFor('anything else')).toEqual(['spark']);
  });

  it('should play on the card, not on the boxless wrapper it is loaded through', () => {
    const page = document.createElement('div');
    page.innerHTML = '<div class="skill-tier skill-tier-ai"><ul><li class="skill-chip">Claude</li></ul><app-cv-live><app-ai-tokens></app-ai-tokens></app-cv-live></div>';
    const card = cardOf(page.querySelector('app-ai-tokens')!);
    expect(card).toBe(page.querySelector('.skill-tier-ai'));
    expect(card?.querySelectorAll('.skill-chip').length).toBe(1);
  });
});
