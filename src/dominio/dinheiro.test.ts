import { describe, expect, it } from 'vitest'
import { formatar, formatarSemSimbolo, paraCentavos } from './dinheiro'

describe('paraCentavos', () => {
  it('lê inteiros como reais', () => {
    expect(paraCentavos('35')).toBe(3500)
  })

  it('aceita vírgula e ponto como separador decimal', () => {
    expect(paraCentavos('35,50')).toBe(3550)
    expect(paraCentavos('35.50')).toBe(3550)
  })

  it('completa uma casa decimal solta', () => {
    expect(paraCentavos('35,5')).toBe(3550)
  })

  it('ignora espaços e o prefixo R$', () => {
    expect(paraCentavos(' R$ 35,00 ')).toBe(3500)
  })

  it('ignora separador de milhar', () => {
    expect(paraCentavos('1.234,56')).toBe(123456)
  })

  it('rejeita entrada vazia, texto, negativo e mais de duas casas', () => {
    expect(paraCentavos('')).toBeNull()
    expect(paraCentavos('abc')).toBeNull()
    expect(paraCentavos('-5')).toBeNull()
    expect(paraCentavos('35,555')).toBeNull()
  })

  it('aceita zero', () => {
    expect(paraCentavos('0')).toBe(0)
  })
})

describe('formatar', () => {
  it('formata no padrão brasileiro', () => {
    expect(formatar(3500)).toBe('R$ 35,00')
    expect(formatar(0)).toBe('R$ 0,00')
    expect(formatar(5)).toBe('R$ 0,05')
    expect(formatar(123456)).toBe('R$ 1.234,56')
    expect(formatar(100000000)).toBe('R$ 1.000.000,00')
  })

  it('preserva o sinal negativo', () => {
    expect(formatar(-3500)).toBe('-R$ 35,00')
  })

  it('formatarSemSimbolo omite o R$', () => {
    expect(formatarSemSimbolo(123456)).toBe('1.234,56')
  })
})
