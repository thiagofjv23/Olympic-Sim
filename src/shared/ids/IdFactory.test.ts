import { describe, expect, it } from 'vitest';
import { IdFactory } from './IdFactory';

describe('IdFactory', () => {
  it('gera ids sequenciais por prefixo', () => {
    const factory = new IdFactory();
    expect(factory.next('athlete')).toBe('athlete-1');
    expect(factory.next('athlete')).toBe('athlete-2');
    expect(factory.next('club')).toBe('club-1');
  });

  it('duas fábricas seguem a mesma ordem de forma determinística', () => {
    const a = new IdFactory();
    const b = new IdFactory();
    const seqA = [a.next('x'), a.next('x'), a.next('y')];
    const seqB = [b.next('x'), b.next('x'), b.next('y')];
    expect(seqA).toEqual(seqB);
  });
});
