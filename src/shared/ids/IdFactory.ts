/** Estado serializável dos contadores de uma `IdFactory`. */
export type IdFactoryState = Record<string, number>;

/**
 * Fábrica de identificadores sequenciais por prefixo.
 *
 * Como os ids são gerados na ordem das chamadas, um Mundo criado a partir da mesma
 * seed e das mesmas configurações produz sempre os mesmos identificadores. O estado
 * dos contadores é serializável, para que os ids continuem coerentes após um save.
 */
export class IdFactory {
  private readonly counters: Map<string, number>;

  constructor(state: IdFactoryState = {}) {
    this.counters = new Map(Object.entries(state));
  }

  next(prefix: string): string {
    const value = (this.counters.get(prefix) ?? 0) + 1;
    this.counters.set(prefix, value);
    return `${prefix}-${value}`;
  }

  /** Captura os contadores atuais para persistência. */
  snapshot(): IdFactoryState {
    return Object.fromEntries(this.counters);
  }
}
