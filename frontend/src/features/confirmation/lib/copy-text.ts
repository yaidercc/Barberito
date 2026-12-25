/** Copia al portapapeles y dice si se pudo. Sin HTTPS, `navigator.clipboard` ni siquiera existe. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
