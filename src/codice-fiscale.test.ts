import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import * as z from 'zod';
import * as zm from 'zod/mini';
import {
  codiceFiscale,
  decodeCodiceFiscale,
  isCodiceFiscale,
} from './codice-fiscale.js';
import { ALPHABET, codiceFiscaleJs, validator } from './test-utils.js';

// Check characters generated with codice-fiscale-js, an independent implementation.
const VALID = [
  'RSSMRA85T10A562S', // male, 10 Dec 1985
  'BNCLRA92E62H501W', // female (day + 40), 22 May 1992, Rome
  'MLLHNS70A01Z112X', // born abroad (Z112 = Germany)
  'VRDGPP00B29F205B', // 29 February 2000
  'XXXXXX00A01H501K', // surname and name made only of padding
  'RSSMRAU5T10A562P', // omocode variants of the first code
  'RSSMRA8RT10A562E',
  'RSSMRAURT10A562B',
];

const DIGIT = '[0-9LMNPQRSTUV]';
const BODY_PATTERN = new RegExp(
  `^[A-Z]{6}${DIGIT}{2}[ABCDEHLMPRST]${DIGIT}{2}[A-IL-MZ]${DIGIT}{3}$`,
);
const PLAIN_DIGITS_BODY_PATTERN =
  /^[A-Z]{6}\d{2}[ABCDEHLMPRST]\d{2}[A-IL-MZ]\d{3}$/;

/** True if exactly one of the 26 possible check characters is accepted. */
function acceptedCheckCharacters(body: string): string[] {
  return ALPHABET.split('').filter((char) => isCodiceFiscale(body + char));
}

describe('isCodiceFiscale', () => {
  it.each(VALID)('accepts %s', (value) => {
    expect(isCodiceFiscale(value)).toBe(true);
  });

  it.each([
    ['empty string', ''],
    ['too short', 'RSSMRA85T10A562'],
    ['too long', 'RSSMRA85T10A562SX'],
    ['lowercase', 'rssmra85t10a562s'],
    ['with spaces', 'RSS MRA 85T10 A562S'],
    ['wrong check character', 'RSSMRA85T10A562T'],
    ['invalid month letter', 'RSSMRA85F10A562S'],
    ['day 00', 'RSSMRA85T00A562S'],
    ['day 32', 'RSSMRA85T32A562S'],
    ['place code starting with J', 'RSSMRA85T10J562S'],
    ['letter where a digit is expected', 'RSSMRA8AT10A562S'],
  ])('rejects %s', (_case, value) => {
    expect(isCodiceFiscale(value)).toBe(false);
  });

  it('rejects impossible dates whatever the check character', () => {
    expect(acceptedCheckCharacters('VRDGPP01B29F205')).toEqual([]); // 29 Feb 2001
    expect(acceptedCheckCharacters('VRDGPP00D31F205')).toEqual([]); // 31 April
    expect(acceptedCheckCharacters('VRDGPP00A72F205')).toEqual([]); // female, day 32
  });

  it('rejects a surname that is not encoded as consonants, vowels, X', () => {
    expect(acceptedCheckCharacters('RASMRA85T10A562')).toEqual([]);
    expect(acceptedCheckCharacters('AXBMRA85T10A562')).toEqual([]); // consonant after padding
    expect(acceptedCheckCharacters('RAXMRA85T10A562')).toHaveLength(1); // 'RAX' is valid: two-letter surname + padding
  });

  it('agrees with codice-fiscale-js on the check character (property)', () => {
    fc.assert(
      fc.property(fc.stringMatching(BODY_PATTERN), (body) => {
        const accepted = acceptedCheckCharacters(body);
        // Structurally invalid bodies (name encoding, date) accept nothing;
        // valid ones accept exactly the official check character.
        if (accepted.length > 0) {
          expect(accepted).toEqual([codiceFiscaleJs.getCheckCode(body)]);
        }
      }),
      { numRuns: 2000 },
    );
  });

  it('agrees with validator.js on codes without omocode letters (property)', () => {
    // validator.js computes the check character after converting omocode
    // letters back to digits, so it rejects valid omocode codes. Compare
    // only on plain codes.
    fc.assert(
      fc.property(
        fc.stringMatching(PLAIN_DIGITS_BODY_PATTERN),
        fc.constantFrom(...ALPHABET.split('')),
        (body, checkCharacter) => {
          const value = body + checkCharacter;
          expect(isCodiceFiscale(value)).toBe(
            validator.isTaxID(value, 'it-IT'),
          );
        },
      ),
      { numRuns: 5000 },
    );
  });

  describe('allowNumeric', () => {
    it('rejects an 11-digit code by default', () => {
      expect(isCodiceFiscale('01114601006')).toBe(false);
    });

    it('accepts a valid 11-digit code when enabled', () => {
      expect(isCodiceFiscale('01114601006', { allowNumeric: true })).toBe(true);
      expect(isCodiceFiscale('01114601007', { allowNumeric: true })).toBe(
        false,
      );
    });

    it('still accepts personal codes when enabled', () => {
      expect(isCodiceFiscale(VALID[0] ?? '', { allowNumeric: true })).toBe(
        true,
      );
    });
  });
});

describe('codiceFiscale check', () => {
  it('validates with Zod', () => {
    const schema = z.string().check(codiceFiscale());
    expect(schema.parse('RSSMRA85T10A562S')).toBe('RSSMRA85T10A562S');
    expect(schema.safeParse('RSSMRA85T10A562T').error?.issues[0]).toMatchObject(
      {
        message: 'Invalid codice fiscale',
        params: { format: 'codice_fiscale' },
      },
    );
  });

  it('validates with Zod Mini, in Italian', () => {
    const schema = zm.string().check(codiceFiscale({ locale: 'it' }));
    expect(schema.safeParse('nope').error?.issues[0]?.message).toBe(
      'Codice fiscale non valido',
    );
  });

  it('accepts lowercase input once normalized by the schema', () => {
    const schema = z.string().trim().toUpperCase().check(codiceFiscale());
    expect(schema.parse('  rssmra85t10a562s ')).toBe('RSSMRA85T10A562S');
  });

  it('passes options through', () => {
    const schema = z.string().check(codiceFiscale({ allowNumeric: true }));
    expect(schema.safeParse('01114601006').success).toBe(true);
  });
});

describe('decodeCodiceFiscale', () => {
  const referenceDate = new Date('2026-12-08');

  it('decodes a male code', () => {
    expect(decodeCodiceFiscale('RSSMRA85T10A562S', { referenceDate })).toEqual({
      sex: 'M',
      birthYear: 1985,
      birthMonth: 12,
      birthDay: 10,
      birthDate: '1985-12-10',
      placeCode: 'A562',
      bornAbroad: false,
      isOmocode: false,
    });
  });

  it('decodes a female code', () => {
    expect(
      decodeCodiceFiscale('BNCLRA92E62H501W', { referenceDate }),
    ).toMatchObject({ sex: 'F', birthDate: '1992-05-22', placeCode: 'H501' });
  });

  it('decodes an omocode code to the same data', () => {
    expect(
      decodeCodiceFiscale('RSSMRAURT10A562B', { referenceDate }),
    ).toMatchObject({
      birthDate: '1985-12-10',
      placeCode: 'A562',
      isOmocode: true,
    });
  });

  it('flags people born abroad', () => {
    expect(
      decodeCodiceFiscale('MLLHNS70A01Z112X', { referenceDate }),
    ).toMatchObject({ bornAbroad: true, placeCode: 'Z112' });
  });

  it('infers the century from the reference date', () => {
    expect(
      decodeCodiceFiscale('VRDGPP00B29F205B', { referenceDate })?.birthYear,
    ).toBe(2000);
    expect(
      decodeCodiceFiscale('VRDGPP00B29F205B', {
        referenceDate: new Date('1999-06-01'),
      })?.birthYear,
    ).toBe(1900);
  });

  it('defaults the reference date to today', () => {
    const year = decodeCodiceFiscale('RSSMRA85T10A562S')?.birthYear ?? 0;
    expect(year % 100).toBe(85);
    expect(year).toBeLessThanOrEqual(new Date().getFullYear());
  });

  it('returns null for an invalid code', () => {
    expect(decodeCodiceFiscale('RSSMRA85T10A562T')).toBeNull();
    expect(decodeCodiceFiscale('01114601006')).toBeNull();
  });
});
