/**
 * JavaScript's \b treats only ASCII letters as word characters, also with the `u` flag.
 * A pattern such as /\bbadania pokazują\b/ therefore never matches "Badania pokazują, że".
 * This returns the same pattern with a word boundary that knows Polish letters.
 */
const WORD = '[\\p{L}\\p{N}_]';
const BOUNDARY = `(?:(?<=${WORD})(?!${WORD})|(?<!${WORD})(?=${WORD}))`;

export function unicodeWords(pattern: RegExp): RegExp {
  const flags = pattern.flags.includes('u') ? pattern.flags : `${pattern.flags}u`;
  return new RegExp(pattern.source.replace(/\\b/g, BOUNDARY), flags);
}
