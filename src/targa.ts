import type * as core from 'zod/v4/core';
import { createCheck, type CheckOptions } from './core/check.js';

/** Letters used on current Italian plates: I, O, Q and U are excluded. */
const LETTER = '[A-HJ-NPR-TV-Z]';

export type Vehicle = 'car' | 'motorcycle';

const PATTERNS: Readonly<Record<Vehicle, RegExp>> = {
  /** Cars, since 1994: `AB123CD`. */
  car: new RegExp(`^${LETTER}{2}\\d{3}${LETTER}{2}$`),
  /** Motorcycles, since 1999: `AB12345`. */
  motorcycle: new RegExp(`^${LETTER}{2}\\d{5}$`),
};

export interface TargaOptions {
  /** Plate format(s) to accept. Defaults to `['car']`. */
  vehicles?: readonly Vehicle[];
}

/**
 * Returns `true` if `value` is a current-format Italian plate.
 *
 * Expects uppercase without spaces. Older provincial plates (e.g. `MI 123456`)
 * are not supported.
 */
export function isTarga(value: string, options: TargaOptions = {}): boolean {
  const vehicles = options.vehicles ?? ['car'];
  return vehicles.some((vehicle) => PATTERNS[vehicle].test(value));
}

/** Zod check for an Italian plate. See {@link isTarga}. */
export function targa(
  options: TargaOptions & CheckOptions = {},
): core.$ZodCheck<string> {
  return createCheck(
    {
      format: 'targa',
      validate: (value) => isTarga(value, options),
      messages: {
        en: 'Invalid license plate',
        it: 'Targa non valida',
      },
    },
    options,
  );
}
