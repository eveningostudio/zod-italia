import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import * as z from 'zod';
import { computeCheckCharacter } from './core/check-character.js';
import { iban, isIban } from './iban.js';
import { validator } from './test-utils.js';

// Example IBAN used in the Italian and European banking documentation.
const EXAMPLE = 'IT60X0542811101000000123456';

/** Builds a valid IBAN from a BBAN without CIN, using BigInt for mod 97. */
function buildIban(abiCabAccount: string): string {
  const bban = computeCheckCharacter(abiCabAccount) + abiCabAccount;
  const numeric = `${bban}IT00`
    .split('')
    .map((char) => Number.parseInt(char, 36).toString())
    .join('');
  const checkDigits = 98n - (BigInt(numeric) % 97n);
  return `IT${checkDigits.toString().padStart(2, '0')}${bban}`;
}

const abiCabAccount = fc.stringMatching(/^\d{10}[0-9A-Z]{12}$/);

describe('isIban', () => {
  it('accepts the reference example', () => {
    expect(isIban(EXAMPLE)).toBe(true);
  });

  it.each([
    ['empty string', ''],
    ['lowercase', EXAMPLE.toLowerCase()],
    ['spaces', 'IT60 X054 2811 1010 0000 0123 456'],
    ['wrong check digits', 'IT61X0542811101000000123456'],
    ['wrong CIN', 'IT60Y0542811101000000123456'],
    ['too short', EXAMPLE.slice(0, -1)],
    ['too long', `${EXAMPLE}7`],
    ['other country', 'DE89370400440532013000'],
    ['digit as CIN', 'IT6010542811101000000123456'],
    ['letter in ABI', 'IT60X05428A1101000000123456'],
  ])('rejects %s', (_case, value) => {
    expect(isIban(value)).toBe(false);
  });

  it('accepts generated IBANs that validator.js also accepts (property)', () => {
    fc.assert(
      fc.property(abiCabAccount, (rest) => {
        const value = buildIban(rest);
        expect(isIban(value)).toBe(true);
        expect(validator.isIBAN(value)).toBe(true);
      }),
      { numRuns: 2000 },
    );
  });

  it('detects every single-digit substitution (property)', () => {
    // MOD 97-10 (ISO 7064) guarantees this for digit-to-digit errors only:
    // replacing a digit with a letter changes the length of the numeric form,
    // so a few such errors can go undetected by design.
    fc.assert(
      fc.property(
        abiCabAccount,
        fc.integer({ min: 2, max: 26 }),
        fc.integer({ min: 1, max: 9 }),
        (rest, position, delta) => {
          const value = buildIban(rest);
          const digit = Number(value[position]);
          fc.pre(!Number.isNaN(digit));
          const mutated =
            value.slice(0, position) +
            String((digit + delta) % 10) +
            value.slice(position + 1);
          expect(isIban(mutated)).toBe(false);
        },
      ),
      { numRuns: 2000 },
    );
  });

  it('never accepts what validator.js rejects (property)', () => {
    fc.assert(
      fc.property(
        fc.stringMatching(/^IT\d{2}[A-Z]\d{10}[0-9A-Z]{12}$/),
        (value) => {
          if (isIban(value)) expect(validator.isIBAN(value)).toBe(true);
        },
      ),
      { numRuns: 2000 },
    );
  });
});

describe('iban check', () => {
  it('validates with Zod after removing spaces', () => {
    const schema = z
      .string()
      .transform((value) => value.replaceAll(' ', '').toUpperCase())
      .pipe(z.string().check(iban()));

    expect(schema.parse('it60 x054 2811 1010 0000 0123 456')).toBe(EXAMPLE);
    expect(
      schema.safeParse('IT61X0542811101000000123456').error?.issues[0],
    ).toMatchObject({
      message: 'Invalid Italian IBAN',
      params: { format: 'iban_it' },
    });
  });
});
