import { describe, expect, it } from 'vitest'
import { cabeRotulo, corDoServico, corDoTexto, RAMPA, tamanhoDoTotal } from './graficos'

describe('corDoServico', () => {
  it('segue a ordem do atalho, não o ranking', () => {
    expect(corDoServico(0)).toBe(RAMPA[0])
    expect(corDoServico(3)).toBe(RAMPA[3])
  })

  it('dá a volta quando há mais atalhos que degraus', () => {
    expect(corDoServico(5)).toBe(RAMPA[0])
    expect(corDoServico(7)).toBe(RAMPA[2])
  })
})

describe('cabeRotulo', () => {
  it('aceita nome curto em fatia grande', () => {
    expect(cabeRotulo('Corte', 200)).toBe(true)
  })

  it('recusa nome longo em fatia pequena', () => {
    expect(cabeRotulo('Corte + Barba', 30)).toBe(false)
  })

  it('recusa até nome curto quando a fatia é um fio', () => {
    expect(cabeRotulo('Barba', 12)).toBe(false)
  })

  it('exige mais arco para nome mais longo', () => {
    const arco = 45
    expect(cabeRotulo('Corte', arco)).toBe(true)
    expect(cabeRotulo('Sobrancelha', arco)).toBe(false)
  })
})

describe('corDoTexto', () => {
  it('escurece sobre os degraus claros da rampa', () => {
    expect(corDoTexto(RAMPA[0])).toBe('#131211')
    expect(corDoTexto(RAMPA[1])).toBe('#131211')
  })

  it('clareia sobre os degraus escuros', () => {
    expect(corDoTexto(RAMPA[4])).toBe('#f2ead9')
  })
})

describe('tamanhoDoTotal', () => {
  const LARGURA_BURACO = 140
  const largura = (texto: string) => texto.length * tamanhoDoTotal(texto) * 0.58

  it('mantém o tamanho cheio em valores curtos', () => {
    expect(tamanhoDoTotal('R$ 0,00')).toBe(26)
    // Um dia comum já pede um leve recuo do tamanho máximo.
    expect(tamanhoDoTotal('R$ 340,00')).toBeGreaterThanOrEqual(24)
  })

  it('encolhe quando o valor cresce', () => {
    expect(tamanhoDoTotal('R$ 5.340,00')).toBeLessThan(26)
    expect(tamanhoDoTotal('R$ 105.340,00')).toBeLessThan(tamanhoDoTotal('R$ 5.340,00'))
  })

  it('nunca deixa o texto estourar o buraco', () => {
    for (const valor of ['R$ 0,00', 'R$ 340,00', 'R$ 5.340,00', 'R$ 105.340,00', 'R$ 1.234.567,00']) {
      expect(largura(valor)).toBeLessThanOrEqual(LARGURA_BURACO)
    }
  })

  it('não encolhe abaixo do legível', () => {
    expect(tamanhoDoTotal('R$ 12.345.678,90')).toBeGreaterThanOrEqual(12)
  })
})
