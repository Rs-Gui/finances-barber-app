import { describe, expect, it } from 'vitest'
import type { Lancamento } from './tipos'
import {
  contarDias,
  deCampoData,
  deslocar,
  filtrar,
  intervaloDe,
  intervaloEntre,
  paraCampoData,
  resumir,
  rotularPeriodo,
} from './periodo'

// 12/08/2026 é uma quarta-feira.
const QUARTA = new Date(2026, 7, 12, 14, 30)

function lancamento(parcial: Partial<Lancamento>): Lancamento {
  return {
    id: 'x',
    tipo: 'ganho',
    categoria: 'Corte',
    valor: 3500,
    pagamento: 'dinheiro',
    ts: QUARTA.getTime(),
    ...parcial,
  }
}

describe('intervaloDe', () => {
  it('dia vai da meia-noite à meia-noite seguinte', () => {
    const { inicio, fim } = intervaloDe('dia', QUARTA)
    expect(new Date(inicio)).toEqual(new Date(2026, 7, 12, 0, 0, 0, 0))
    expect(new Date(fim)).toEqual(new Date(2026, 7, 13, 0, 0, 0, 0))
  })

  it('semana começa na segunda e termina na segunda seguinte', () => {
    const { inicio, fim } = intervaloDe('semana', QUARTA)
    expect(new Date(inicio)).toEqual(new Date(2026, 7, 10, 0, 0, 0, 0))
    expect(new Date(fim)).toEqual(new Date(2026, 7, 17, 0, 0, 0, 0))
  })

  it('domingo pertence à semana que começou na segunda anterior', () => {
    const domingo = new Date(2026, 7, 16, 23, 0)
    const { inicio } = intervaloDe('semana', domingo)
    expect(new Date(inicio)).toEqual(new Date(2026, 7, 10, 0, 0, 0, 0))
  })

  it('semana pode atravessar a virada de mês', () => {
    const quartaDeJulho = new Date(2026, 6, 29)
    const { inicio, fim } = intervaloDe('semana', quartaDeJulho)
    expect(new Date(inicio)).toEqual(new Date(2026, 6, 27, 0, 0, 0, 0))
    expect(new Date(fim)).toEqual(new Date(2026, 7, 3, 0, 0, 0, 0))
  })

  it('mês vai do dia 1 ao dia 1 do mês seguinte', () => {
    const { inicio, fim } = intervaloDe('mes', QUARTA)
    expect(new Date(inicio)).toEqual(new Date(2026, 7, 1, 0, 0, 0, 0))
    expect(new Date(fim)).toEqual(new Date(2026, 8, 1, 0, 0, 0, 0))
  })

  it('mês de dezembro vira para janeiro do ano seguinte', () => {
    const { fim } = intervaloDe('mes', new Date(2026, 11, 20))
    expect(new Date(fim)).toEqual(new Date(2027, 0, 1, 0, 0, 0, 0))
  })
})

describe('deslocar', () => {
  it('anda dias', () => {
    expect(deslocar('dia', QUARTA, -1).getDate()).toBe(11)
  })

  it('anda semanas de sete em sete dias', () => {
    const anterior = deslocar('semana', QUARTA, -1)
    expect(intervaloDe('semana', anterior).inicio).toBe(
      new Date(2026, 7, 3, 0, 0, 0, 0).getTime(),
    )
  })

  it('anda meses sem estourar o dia', () => {
    // 31 de março menos um mês não pode virar 3 de março.
    const trintaEUm = new Date(2026, 2, 31)
    const anterior = deslocar('mes', trintaEUm, -1)
    expect(intervaloDe('mes', anterior).inicio).toBe(
      new Date(2026, 1, 1, 0, 0, 0, 0).getTime(),
    )
  })
})

describe('rotularPeriodo', () => {
  it('nomeia o dia de hoje e o de ontem', () => {
    expect(rotularPeriodo('dia', QUARTA, QUARTA)).toBe('Hoje')
    expect(rotularPeriodo('dia', new Date(2026, 7, 11), QUARTA)).toBe('Ontem')
  })

  it('mostra a data para outros dias', () => {
    expect(rotularPeriodo('dia', new Date(2026, 7, 3), QUARTA)).toBe('03/08')
  })

  it('mostra o intervalo da semana', () => {
    expect(rotularPeriodo('semana', QUARTA, QUARTA)).toBe('10/08 a 16/08')
  })

  it('mostra o mês por extenso', () => {
    expect(rotularPeriodo('mes', QUARTA, QUARTA)).toBe('Agosto 2026')
  })
})

describe('filtrar', () => {
  it('inclui o início e exclui o fim do intervalo', () => {
    const intervalo = intervaloDe('dia', QUARTA)
    const dentro = lancamento({ id: 'dentro', ts: intervalo.inicio })
    const fora = lancamento({ id: 'fora', ts: intervalo.fim })
    expect(filtrar([dentro, fora], intervalo).map((l) => l.id)).toEqual(['dentro'])
  })
})

describe('resumir', () => {
  const lancamentos = [
    lancamento({ tipo: 'ganho', categoria: 'Corte', valor: 3500, pagamento: 'dinheiro' }),
    lancamento({ tipo: 'ganho', categoria: 'Corte', valor: 3500, pagamento: 'pix' }),
    lancamento({ tipo: 'ganho', categoria: 'Barba', valor: 2500, pagamento: 'cartao' }),
    lancamento({ tipo: 'gasto', categoria: 'Produtos', valor: 4000, pagamento: 'dinheiro' }),
  ]

  it('soma entradas, saídas e lucro', () => {
    const r = resumir(lancamentos)
    expect(r.entradas).toBe(9500)
    expect(r.saidas).toBe(4000)
    expect(r.lucro).toBe(5500)
  })

  it('agrupa por categoria, do maior para o menor', () => {
    expect(resumir(lancamentos).porCategoria).toEqual([
      { categoria: 'Corte', tipo: 'ganho', total: 7000, quantidade: 2 },
      { categoria: 'Barba', tipo: 'ganho', total: 2500, quantidade: 1 },
      { categoria: 'Produtos', tipo: 'gasto', total: 4000, quantidade: 1 },
    ])
  })

  it('agrupa por forma de pagamento separando entradas de saídas', () => {
    expect(resumir(lancamentos).porPagamento).toEqual([
      { pagamento: 'dinheiro', entradas: 3500, saidas: 4000, quantidade: 2 },
      { pagamento: 'pix', entradas: 3500, saidas: 0, quantidade: 1 },
      { pagamento: 'cartao', entradas: 2500, saidas: 0, quantidade: 1 },
    ])
  })

  it('devolve tudo zerado sem lançamentos', () => {
    const r = resumir([])
    expect(r).toEqual({
      entradas: 0,
      saidas: 0,
      lucro: 0,
      quantidade: 0,
      ticketMedio: 0,
      porCategoria: [],
      porPagamento: [],
    })
  })
})

describe('intervaloEntre', () => {
  it('inclui o dia final inteiro', () => {
    const { inicio, fim } = intervaloEntre(new Date(2026, 7, 1), new Date(2026, 7, 15))
    expect(new Date(inicio)).toEqual(new Date(2026, 7, 1, 0, 0, 0, 0))
    // Fim exclusivo na meia-noite do dia 16: o dia 15 conta inteiro.
    expect(new Date(fim)).toEqual(new Date(2026, 7, 16, 0, 0, 0, 0))
  })

  it('aceita um único dia', () => {
    const { inicio, fim } = intervaloEntre(new Date(2026, 7, 12), new Date(2026, 7, 12))
    expect(fim - inicio).toBe(24 * 60 * 60 * 1000)
  })

  it('ignora a hora das datas recebidas', () => {
    const comHora = intervaloEntre(new Date(2026, 7, 1, 23, 59), new Date(2026, 7, 15, 8, 0))
    const semHora = intervaloEntre(new Date(2026, 7, 1), new Date(2026, 7, 15))
    expect(comHora).toEqual(semHora)
  })
})

describe('contarDias', () => {
  it('conta o dia final', () => {
    expect(contarDias(intervaloEntre(new Date(2026, 7, 1), new Date(2026, 7, 15)))).toBe(15)
    expect(contarDias(intervaloEntre(new Date(2026, 7, 12), new Date(2026, 7, 12)))).toBe(1)
  })

  it('conta dois meses seguidos', () => {
    expect(contarDias(intervaloEntre(new Date(2026, 6, 1), new Date(2026, 7, 31)))).toBe(62)
  })
})

describe('campos de data', () => {
  it('converte para o formato do input sem escorregar de dia', () => {
    expect(paraCampoData(new Date(2026, 7, 3))).toBe('2026-08-03')
  })

  it('lê o formato do input como data local', () => {
    // new Date('2026-08-03') seria UTC e voltaria para o dia 2 no Brasil.
    expect(deCampoData('2026-08-03')).toEqual(new Date(2026, 7, 3))
  })

  it('vai e volta sem perder o dia', () => {
    const dia = new Date(2026, 0, 1)
    expect(deCampoData(paraCampoData(dia))).toEqual(dia)
  })
})

describe('resumir — contagem e ticket', () => {
  const tres = [
    lancamento({ tipo: 'ganho', categoria: 'Corte', valor: 3500 }),
    lancamento({ tipo: 'ganho', categoria: 'Corte', valor: 3000 }),
    lancamento({ tipo: 'ganho', categoria: 'Barba', valor: 2500 }),
    lancamento({ tipo: 'gasto', categoria: 'Produtos', valor: 4000 }),
  ]

  it('conta atendimentos por categoria', () => {
    const porCat = resumir(tres).porCategoria
    expect(porCat.find((c) => c.categoria === 'Corte')?.quantidade).toBe(2)
    expect(porCat.find((c) => c.categoria === 'Barba')?.quantidade).toBe(1)
  })

  it('conta atendimentos por forma de pagamento', () => {
    expect(resumir(tres).porPagamento[0].quantidade).toBe(4)
  })

  it('conta só os ganhos no total de serviços', () => {
    expect(resumir(tres).quantidade).toBe(3)
  })

  it('calcula o ticket médio dos ganhos', () => {
    // (3500 + 3000 + 2500) / 3 = 3000
    expect(resumir(tres).ticketMedio).toBe(3000)
  })

  it('não divide por zero sem ganhos', () => {
    expect(resumir([lancamento({ tipo: 'gasto', valor: 1000 })]).ticketMedio).toBe(0)
    expect(resumir([]).ticketMedio).toBe(0)
  })
})
