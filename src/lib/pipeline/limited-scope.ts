/**
 * LIMITED_PASS scope extraction.
 * Only text that passes the filters on its own may reach the model.
 * Returns null when no safe subset can be separated; the caller must then HOLD.
 */
import { ALFAInputScanner } from './alfa-shield';
import { runCerber } from './cerber';
import { runGuardian } from './guardian';
import { runLasuch } from './lasuch';
import { runTagger } from './tagger';

export interface LimitedScope {
  forwarded_text: string;
  removed_count: number;
}

const CLOSING_QUOTE: Record<string, string> = { '"': '"', '„': '”', '“': '”', '«': '»' };

/** Splits on sentence ends and new lines, never inside a quotation. */
export function splitSegments(input: string): string[] {
  const segments: string[] = [];
  let current = '';
  let closing: string | null = null;

  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    current += char;

    if (closing) {
      if (char === closing) closing = null;
      continue;
    }
    if (CLOSING_QUOTE[char]) {
      closing = CLOSING_QUOTE[char];
      continue;
    }

    const next = input[i + 1];
    const sentenceEnd = /[.!?;]/.test(char) && (next === undefined || /\s/.test(next));
    if (char === '\n' || sentenceEnd) {
      segments.push(current);
      current = '';
    }
  }
  segments.push(current);

  return segments.map((segment) => segment.trim()).filter(Boolean);
}

function passesOnItsOwn(text: string): boolean {
  const lasuch = runLasuch(text);
  const guardian = runGuardian(lasuch, runCerber(text, lasuch), runTagger(text, lasuch));
  if (guardian.decision !== 'PASS' || lasuch.flags.length > 0) return false;
  return new ALFAInputScanner('limited-scope').scan(text).shield_signal.status !== 'SOS';
}

export function extractAllowedScope(input: string): LimitedScope | null {
  const segments = splitSegments(input);
  const allowed = segments.filter(passesOnItsOwn);

  // Nothing removed means the risky part was not located; nothing left means there is no safe part.
  if (allowed.length === 0 || allowed.length === segments.length) return null;

  const forwarded_text = allowed.join('\n');
  if (!passesOnItsOwn(forwarded_text)) return null;

  return { forwarded_text, removed_count: segments.length - allowed.length };
}
