import { vi } from 'vitest';

/** jsdom no tiene portapapeles. Quitarlo después con `vi.unstubAllGlobals()`. */
export function installClipboard() {
  const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue();
  vi.stubGlobal('navigator', Object.create(navigator, { clipboard: { value: { writeText } } }));
  return writeText;
}
