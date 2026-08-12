import { describe, expect, it } from 'vitest'
import { ehFutura, instanteDe, ontem } from './dataLancamento'

describe('instanteDe', () => {
  it('grava ao meio-dia da data escolhida', () => {
    expect(new Date(instanteDe(new Date(2026, 7, 11)))).toEqual(
      new Date(2026, 7, 11, 12, 0, 0, 0),
    )
  })

  it('ignora a hora que vier junto', () => {
    expect(instanteDe(new Date(2026, 7, 11, 23, 40))).toBe(instanteDe(new Date(2026, 7, 11)))
  })
})

describe('ehFutura', () => {
  const hoje = new Date(2026, 7, 12, 14, 30)

  it('aceita hoje e ontem', () => {
    expect(ehFutura(new Date(2026, 7, 12), hoje)).toBe(false)
    expect(ehFutura(new Date(2026, 7, 11), hoje)).toBe(false)
  })

  it('recusa amanhã', () => {
    expect(ehFutura(new Date(2026, 7, 13), hoje)).toBe(true)
  })

  it('compara por dia, não por instante', () => {
    // 23:00 de hoje ainda é hoje, mesmo sendo depois de "agora".
    expect(ehFutura(new Date(2026, 7, 12, 23, 0), hoje)).toBe(false)
  })
})

describe('ontem', () => {
  it('volta um dia, atravessando o mês', () => {
    expect(ontem(new Date(2026, 8, 1, 10, 0))).toEqual(new Date(2026, 7, 31))
  })
})
