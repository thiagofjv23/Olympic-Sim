/**
 * Checksum determinístico (FNV-1a de 32 bits) sobre a serialização JSON de um valor.
 *
 * Serve para detectar corrupção ou adulteração de um Save exportado. Não é uma
 * função criptográfica — apenas integridade básica.
 */
export function checksumOf(value: unknown): string {
  const json = JSON.stringify(value);
  let hash = 0x811c9dc5;
  for (let i = 0; i < json.length; i++) {
    hash ^= json.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}
