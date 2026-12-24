import { act } from '@testing-library/react';
import { vi } from 'vitest';

/** Reconocimiento de voz de mentira: el test decide qué se oye. */
export class FakeRecognition {
  static last: FakeRecognition;

  lang = '';
  interimResults = false;
  onresult: ((event: unknown) => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
  onend: (() => void) | null = null;
  start = vi.fn();
  abort = vi.fn();
  stop = vi.fn(() => this.end());

  constructor() {
    FakeRecognition.last = this;
  }

  hear(...parts: string[]) {
    act(() => this.onresult?.({ results: parts.map((transcript) => [{ transcript }]) }));
  }
  fail(error: string) {
    act(() => this.onerror?.({ error }));
  }
  end() {
    act(() => this.onend?.());
  }
}

/** Instala el reconocimiento de mentira. Sin llamarla, el navegador no tiene ninguno. */
export function installSpeech() {
  vi.stubGlobal('webkitSpeechRecognition', FakeRecognition);
}
