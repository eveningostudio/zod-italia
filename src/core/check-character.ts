/**
 * Check-character algorithm shared by the codice fiscale and the CIN of an
 * Italian IBAN: characters in odd positions (1-based) are mapped through a
 * conversion table, characters in even positions through their plain value,
 * and the sum modulo 26 gives a letter from A to Z.
 */

const ODD_VALUES: readonly number[] = [
  1, 0, 5, 7, 9, 13, 15, 17, 19, 21, 2, 4, 18, 20, 11, 3, 6, 8, 12, 14, 16, 10,
  22, 25, 24, 23,
];

const CODE_0 = 48;
const CODE_9 = 57;
const CODE_A = 65;

/** Index 0-9 for a digit, 0-25 for an uppercase letter. */
function charIndex(char: string): number {
  const code = char.charCodeAt(0);
  return code >= CODE_0 && code <= CODE_9 ? code - CODE_0 : code - CODE_A;
}

/**
 * Computes the check character of `input`, which must contain only digits
 * and uppercase letters.
 */
export function computeCheckCharacter(input: string): string {
  let sum = 0;
  for (let i = 0; i < input.length; i++) {
    const index = charIndex(input.charAt(i));
    // i is 0-based, so even i means an odd 1-based position
    sum += i % 2 === 0 ? (ODD_VALUES[index] ?? 0) : index;
  }
  return String.fromCharCode(CODE_A + (sum % 26));
}
