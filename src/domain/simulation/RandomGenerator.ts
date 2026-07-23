/**
 * Interface de aleatoriedade do domínio.
 *
 * Toda aleatoriedade relevante do jogo deve passar por este contrato, para que os
 * resultados sejam reproduzíveis a partir de uma Seed (ver glossário: PRNG / Seed).
 */
export interface RandomGenerator {
  /** Número em [0, 1). */
  next(): number;
  /** Inteiro em [min, max], ambos inclusivos. */
  nextInt(min: number, max: number): number;
  /** Número em [min, max). */
  nextFloat(min: number, max: number): number;
  /** Amostra de uma distribuição normal com a média e o desvio padrão informados. */
  normal(mean?: number, stdDev?: number): number;
}

/**
 * Estado serializável de um PRNG. Inclui o `state` de 32 bits e a amostra normal
 * em cache do Box-Muller (`spareNormal`), sem a qual a sequência não é restaurada
 * fielmente após uma chamada a `normal()`.
 */
export interface RngSnapshot {
  state: number;
  spareNormal: number | null;
}

/**
 * Gerador de números pseudoaleatórios determinístico baseado em Seed.
 *
 * Usa o algoritmo mulberry32: rápido, com estado de 32 bits e reprodutível entre
 * plataformas. A mesma Seed, no mesmo estado, produz sempre a mesma sequência.
 */
export class SeededRandomGenerator implements RandomGenerator {
  private state: number;
  /** Cache da segunda amostra do par gerado por Box-Muller. */
  private spareNormal: number | null = null;

  constructor(seed: number) {
    // Normaliza a seed para um inteiro de 32 bits sem sinal.
    this.state = seed >>> 0;
  }

  /** Reconstrói um gerador a partir de um estado previamente capturado. */
  static fromSnapshot(snapshot: RngSnapshot): SeededRandomGenerator {
    const generator = new SeededRandomGenerator(0);
    generator.state = snapshot.state >>> 0;
    generator.spareNormal = snapshot.spareNormal;
    return generator;
  }

  /** Captura o estado atual do gerador para persistência/restauração. */
  snapshot(): RngSnapshot {
    return { state: this.state, spareNormal: this.spareNormal };
  }

  next(): number {
    // mulberry32
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(min: number, max: number): number {
    if (max < min) {
      throw new RangeError(`nextInt: max (${max}) menor que min (${min}).`);
    }
    return min + Math.floor(this.next() * (max - min + 1));
  }

  nextFloat(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  /**
   * Amostra de uma distribuição normal via transformação de Box-Muller.
   *
   * A visão pede que a variação de desempenho use distribuição aproximadamente
   * normal — resultados próximos da média comuns, extremos raros — em vez de
   * distribuição uniforme.
   */
  normal(mean = 0, stdDev = 1): number {
    if (this.spareNormal !== null) {
      const value = this.spareNormal;
      this.spareNormal = null;
      return mean + stdDev * value;
    }

    // Evita log(0) garantindo u1 em (0, 1].
    let u1 = 0;
    let u2 = 0;
    do {
      u1 = this.next();
      u2 = this.next();
    } while (u1 === 0);

    const magnitude = Math.sqrt(-2 * Math.log(u1));
    const z0 = magnitude * Math.cos(2 * Math.PI * u2);
    const z1 = magnitude * Math.sin(2 * Math.PI * u2);

    this.spareNormal = z1;
    return mean + stdDev * z0;
  }
}
