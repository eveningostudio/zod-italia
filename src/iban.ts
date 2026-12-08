import type * as core from 'zod/v4/core';
import { computeCheckCharacter } from './core/check-character.js';
import { createCheck, type CheckOptions } from './core/check.js';

/**
 * IT + 2 check digits + CIN (letter) + ABI (5 digits) + CAB (5 digits)
 * + account number (12 alphanumeric characters) = 27 characters.
 */
const PATTERN = /^IT\d{2}[A-Z]\d{10}[0-9A-Z]{12}$/;

/** ISO 13616 check: move the first 4 characters to the end, letters become 10-35, mod 97 must be 1. */
function mod97(iban: string): number {
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  let remainder = 0;
  for (const char of rearranged) {
    const value = Number.parseInt(char, 36);
    remainder = (remainder * (value > 9 ? 100 : 10) + value) % 97;
  }
  return remainder;
}

/**
 * Returns `true` if `value` is a valid Italian IBAN.
 *
 * Expects the electronic format: uppercase, no spaces. Checks the length,
 * the structure, the IBAN check digits (mod 97) and the Italian CIN check
 * character.
 */
export function isIban(value: string): boolean {
  if (!PATTERN.test(value)) return false;
  if (mod97(value) !== 1) return false;
  return computeCheckCharacter(value.slice(5)) === value.charAt(4);
}

/** Zod check for an Italian IBAN. See {@link isIban}. */
export function iban(options: CheckOptions = {}): core.$ZodCheck<string> {
  return createCheck(
    {
      format: 'iban_it',
      validate: isIban,
      messages: { en: 'Invalid Italian IBAN', it: 'IBAN italiano non valido' },
    },
    options,
  );
}
