import { describe, expect, it } from 'vitest'
import type { Lancamento } from '../dominio/tipos'
import { gerarCsv } from './csv'

const base: Lancamento = {
  id: '1',
  tipo: 'ganho',
  categoria: 'Corte',
  valor: 3500,
  pagamento: 'dinheiro',
  ts: new Date(2026, 7, 12, 14, 5).getTime(),
}

describe('gerarCsv', () => {
  it('escreve o cabeçalho mesmo sem lançamentos', () => {
    expect(gerarCsv([])).toBe('data;hora;tipo;categoria;valor;pagamento;descricao;data_manual')
  })

  it('escreve uma linha por lançamento no formato brasileiro', () => {
    expect(gerarCsv([base]).split('\r\n')[1]).toBe(
      '12/08/2026;14:05;ganho;Corte;35,00;dinheiro;;',
    )
  })

  it('escreve a descrição quando existe e protege o separador', () => {
    const anotado = { ...base, descricao: 'filho do seu João; o de sempre' }
    expect(gerarCsv([anotado]).split('\r\n')[1]).toBe(
      '12/08/2026;14:05;ganho;Corte;35,00;dinheiro;"filho do seu João; o de sempre";',
    )
  })

  it('ordena do mais antigo para o mais recente', () => {
    const antigo = { ...base, id: '2', categoria: 'Barba', ts: base.ts - 60_000 }
    const linhas = gerarCsv([base, antigo]).split('\r\n')
    expect(linhas[1]).toContain('Barba')
    expect(linhas[2]).toContain('Corte')
  })

  it('marca a coluna de data manual', () => {
    const retroativo = { ...base, dataManual: true as const }
    expect(gerarCsv([retroativo]).split('\r\n')[1]).toMatch(/;sim$/)
    expect(gerarCsv([base]).split('\r\n')[1]).toMatch(/;$/)
  })

  it('protege categorias que contêm o separador ou aspas', () => {
    const estranho = { ...base, categoria: 'Corte; "top"' }
    expect(gerarCsv([estranho]).split('\r\n')[1]).toContain('"Corte; ""top"""')
  })
})
