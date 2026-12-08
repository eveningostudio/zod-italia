import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import * as z from 'zod';
import { isPartitaIva, partitaIva } from './partita-iva.js';
import { validator } from './test-utils.js';

describe('isPartitaIva', () => {
  it.each(['01114601006', '00000000018', '12345678903'])(
    'accepts %s',
    (value) => {
      expect(isPartitaIva(value)).toBe(true);
    },
  );

  it.each([
    ['empty string', ''],
    ['wrong check digit', '01114601007'],
    ['all zeros', '00000000000'],
    ['10 digits', '0111460100'],
    ['12 digits', '011146010060'],
    ['IT prefix', 'IT01114601006'],
    ['letters', '0111460100A'],
    ['spaces', '011 1460 1006'],
  ])('rejects %s', (_case, value) => {
    expect(isPartitaIva(value)).toBe(false);
  });

  it('agrees with the Luhn implementation of validator.js (property)', () => {
    fc.assert(
      fc.property(fc.stringMatching(/^\d{11}$/), (value) => {
        const expected = validator.isLuhnNumber(value) && !/^0+$/.test(value);
        expect(isPartitaIva(value)).toBe(expected);
      }),
      { numRuns: 5000 },
    );
  });

  it('detects every single-digit error (property)', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 10 }),
        fc.integer({ min: 1, max: 9 }),
        (position, delta) => {
          const digits = '01114601006'.split('');
          digits[position] = String((Number(digits[position]) + delta) % 10);
          expect(isPartitaIva(digits.join(''))).toBe(false);
        },
      ),
    );
  });
});

describe('partitaIva check', () => {
  it('validates with Zod, in Italian', () => {
    const schema = z.string().check(partitaIva({ locale: 'it' }));
    expect(schema.parse('01114601006')).toBe('01114601006');
    expect(schema.safeParse('01114601007').error?.issues[0]).toMatchObject({
      message: 'Partita IVA non valida',
      params: { format: 'partita_iva' },
    });
  });
});
