/**
 * Fábrica de identificadores sequenciais por prefixo.
 *
 * Como os ids são gerados na ordem das chamadas, um Mundo criado a partir da mesma
 * seed e das mesmas configurações produz sempre os mesmos identificadores.
 */
export class IdFactory {
  private readonly counters = new Map<string, number>();

  next(prefix: string): string {
    const value = (this.counters.get(prefix) ?? 0) + 1;
    this.counters.set(prefix, value);
    return `${prefix}-${value}`;
  }
}
