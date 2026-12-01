import { expect, it } from 'vitest';
import fr from './fr.json';
import en from './en.json';
import { cardIds, cards } from '@laporte/content';

function flatten(object: Record<string, unknown>, prefix = ''): Record<string, string> {
  return Object.assign({}, ...Object.entries(object).map(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === 'string' ? { [path]: value } : flatten(value as Record<string, unknown>, path);
  }));
}
it('provides the same translation keys and interpolation variables in French and English', () => {
  const french = flatten(fr);
  const english = flatten(en);
  expect(Object.keys(french).sort()).toEqual(Object.keys(english).sort());
  for (const key of Object.keys(french)) {
    const vars = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map(m => m[1]).sort();
    expect(vars(french[key]), key).toEqual(vars(english[key]));
    expect(english[key].length, key).toBeGreaterThan(0);
  }
});
it('has three translated options for each shared card id', () => {
  for (const language of ['fr', 'en'] as const) {
    expect(Object.keys(cards[language]).sort()).toEqual([...cardIds].sort());
    for (const card of Object.values(cards[language])) expect(card.answers).toHaveLength(3);
  }
});
