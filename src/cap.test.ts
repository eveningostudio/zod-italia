import { describe, expect, it } from 'vitest';
import * as zm from 'zod/mini';
import { cap, isCap } from './cap.js';

describe('isCap', () => {
  it.each(['00118', '20121', '98168'])('accepts %s', (value) => {
    expect(isCap(value)).toBe(true);
  });

  it.each(['', '2012', '201211', '2O121', ' 20121', '20 121'])(
    'rejects "%s"',
    (value) => {
      expect(isCap(value)).toBe(false);
    },
  );
});

describe('cap check', () => {
  it('validates with Zod Mini', () => {
    const schema = zm.string().check(cap({ locale: 'it' }));
    expect(schema.parse('20121')).toBe('20121');
    expect(schema.safeParse('2012').error?.issues[0]).toMatchObject({
      message: 'CAP non valido',
      params: { format: 'cap' },
    });
  });
});
