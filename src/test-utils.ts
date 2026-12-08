import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

/**
 * Independent implementations used as test oracles (dev dependencies only).
 * They are CommonJS, so they are loaded with `require`.
 */
export const validator: typeof import('validator') = require('validator');

interface CodiceFiscaleJs {
  getCheckCode(partialCode: string): string;
}

export const codiceFiscaleJs: CodiceFiscaleJs = (
  require('codice-fiscale-js') as { CodiceFiscale: CodiceFiscaleJs }
).CodiceFiscale;

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
