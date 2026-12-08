export {
  codiceFiscale,
  decodeCodiceFiscale,
  isCodiceFiscale,
  type CodiceFiscaleData,
  type CodiceFiscaleOptions,
  type DecodeOptions,
} from './codice-fiscale.js';
export { isPartitaIva, partitaIva } from './partita-iva.js';
export { iban, isIban } from './iban.js';
export { cap, isCap } from './cap.js';
export { isTarga, targa, type TargaOptions, type Vehicle } from './targa.js';
export {
  codiceDestinatario,
  isCodiceDestinatario,
  type CodiceDestinatarioOptions,
} from './codice-destinatario.js';
export {
  createCheck,
  type CheckDefinition,
  type CheckOptions,
  type Locale,
  type Messages,
} from './core/check.js';
