import type * as core from 'zod/v4/core';
import { computeCheckCharacter } from './core/check-character.js';
import { createCheck, type CheckOptions } from './core/check.js';
import { isPartitaIva } from './partita-iva.js';

export interface CodiceFiscaleOptions {
  /**
   * Also accept the 11-digit numeric codice fiscale assigned to companies and
   * other legal entities (same format and check digit as a partita IVA).
   * Defaults to `false`.
   */
  allowNumeric?: boolean;
}

/** Letters that replace digits in an "omocode" codice fiscale, for 0 to 9. */
const OMOCODE_LETTERS = 'LMNPQRSTUV';

/** 0-based positions that hold digits and may be replaced by omocode letters. */
const DIGIT_POSITIONS: readonly number[] = [6, 7, 9, 10, 12, 13, 14];

/** Month letters, January to December. */
const MONTH_LETTERS = 'ABCDEHLMPRST';

const DIGIT = '[0-9LMNPQRSTUV]';

const PERSONAL_PATTERN = new RegExp(
  `^[A-Z]{6}${DIGIT}{2}[${MONTH_LETTERS}]${DIGIT}{2}[A-IL-MZ]${DIGIT}{3}[A-Z]$`,
);

const VOWELS = 'AEIOU';

/**
 * Surname and name are encoded as consonants first, then vowels, then `X`
 * padding: a vowel can only be followed by vowels or `X`, an `X` that
 * follows a vowel only by `X`.
 */
function isValidNamePart(part: string): boolean {
  let seenVowel = false;
  let seenPadding = false;
  for (const char of part) {
    if (seenPadding) {
      if (char !== 'X') return false;
    } else if (seenVowel) {
      if (char === 'X') seenPadding = true;
      else if (!VOWELS.includes(char)) return false;
    } else if (VOWELS.includes(char)) {
      seenVowel = true;
    }
  }
  return true;
}

/** Replaces omocode letters with the digits they stand for. */
function restoreDigits(value: string): string {
  const chars = value.split('');
  for (const position of DIGIT_POSITIONS) {
    const index = OMOCODE_LETTERS.indexOf(chars[position] ?? '');
    if (index !== -1) chars[position] = String(index);
  }
  return chars.join('');
}

function daysInMonth(month: number, twoDigitYear: number): number {
  if (month === 2) {
    // The century is unknown: allow 29 February in any year divisible by 4.
    return twoDigitYear % 4 === 0 ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

interface RawBirthData {
  twoDigitYear: number;
  month: number;
  day: number;
  sex: 'M' | 'F';
}

function parseBirthData(normalized: string): RawBirthData | null {
  const twoDigitYear = Number(normalized.slice(6, 8));
  const month = MONTH_LETTERS.indexOf(normalized.charAt(8)) + 1;
  const encodedDay = Number(normalized.slice(9, 11));
  const sex = encodedDay > 40 ? 'F' : 'M';
  const day = sex === 'F' ? encodedDay - 40 : encodedDay;

  if (day < 1 || day > daysInMonth(month, twoDigitYear)) return null;
  return { twoDigitYear, month, day, sex };
}

function isValidPersonalCodiceFiscale(value: string): boolean {
  if (!PERSONAL_PATTERN.test(value)) return false;
  if (
    !isValidNamePart(value.slice(0, 3)) ||
    !isValidNamePart(value.slice(3, 6))
  )
    return false;
  if (parseBirthData(restoreDigits(value)) === null) return false;
  return computeCheckCharacter(value.slice(0, 15)) === value.charAt(15);
}

/**
 * Returns `true` if `value` is a valid codice fiscale.
 *
 * Expects the canonical form: uppercase, no spaces. Checks the format, the
 * encoding of surname and name, the birth date, the place code letter and
 * the check character. Omocode variants are accepted.
 */
export function isCodiceFiscale(
  value: string,
  options: CodiceFiscaleOptions = {},
): boolean {
  if (options.allowNumeric === true && isPartitaIva(value)) return true;
  return isValidPersonalCodiceFiscale(value);
}

/** Zod check for a codice fiscale. See {@link isCodiceFiscale}. */
export function codiceFiscale(
  options: CodiceFiscaleOptions & CheckOptions = {},
): core.$ZodCheck<string> {
  return createCheck(
    {
      format: 'codice_fiscale',
      validate: (value) => isCodiceFiscale(value, options),
      messages: {
        en: 'Invalid codice fiscale',
        it: 'Codice fiscale non valido',
      },
    },
    options,
  );
}

export interface CodiceFiscaleData {
  sex: 'M' | 'F';
  /**
   * Four-digit birth year. The codice fiscale only stores two digits, so the
   * century is inferred: the most recent year not after `referenceDate`.
   */
  birthYear: number;
  /** 1-12 */
  birthMonth: number;
  /** 1-31 */
  birthDay: number;
  /** Birth date as `YYYY-MM-DD`. */
  birthDate: string;
  /**
   * Codice catastale of the place of birth: an Italian municipality
   * (e.g. `H501` for Rome) or, when it starts with `Z`, a foreign country.
   */
  placeCode: string;
  bornAbroad: boolean;
  /** `true` if some digits were replaced by letters to resolve a duplicate. */
  isOmocode: boolean;
}

export interface DecodeOptions {
  /** Date used to infer the birth century. Defaults to today. */
  referenceDate?: Date;
}

/**
 * Extracts sex, birth date and place of birth from a personal codice fiscale.
 * Returns `null` if the code is not valid.
 */
export function decodeCodiceFiscale(
  value: string,
  options: DecodeOptions = {},
): CodiceFiscaleData | null {
  if (!isValidPersonalCodiceFiscale(value)) return null;

  const normalized = restoreDigits(value);
  const birth = parseBirthData(normalized);
  /* v8 ignore next -- already checked by isValidPersonalCodiceFiscale */
  if (birth === null) return null;

  const referenceYear = (options.referenceDate ?? new Date()).getFullYear();
  let birthYear = Math.floor(referenceYear / 100) * 100 + birth.twoDigitYear;
  if (birthYear > referenceYear) birthYear -= 100;

  const placeCode = normalized.slice(11, 15);
  const pad = (n: number): string => String(n).padStart(2, '0');

  return {
    sex: birth.sex,
    birthYear,
    birthMonth: birth.month,
    birthDay: birth.day,
    birthDate: `${birthYear}-${pad(birth.month)}-${pad(birth.day)}`,
    placeCode,
    bornAbroad: placeCode.startsWith('Z'),
    isOmocode: normalized !== value,
  };
}
