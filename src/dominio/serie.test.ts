import { describe, expect, it } from 'vitest'
import { intervaloEntre } from './periodo'
import { aplicarFiltro, marcasDoEixo, serieDiaria } from './serie'
import type { Lancamento } from './tipos'

function l(parcial: Partial<Lancamento>): Lancamento {
  return {
    id: 'x',
    tipo: 'ganho',
    categoria: 'Corte',
    valor: 3500,
    pagamento: 'dinheiro',
    ts: new Date(2026, 7, 1, 10).getTime(),
    ...parcial,
  }
}

describe('serieDiaria', () => {
  const intervalo = intervaloEntre(new Date(2026, 7, 1), new Date(2026, 7, 5))

  it('devolve um ponto por dia, inclusive os sem movimento', () => {
    const serie = serieDiaria([l({})], intervalo)
    expect(serie).toHaveLength(5)
    // Sem esses zeros a linha ligaria dias distantes como se fossem vizinhos.
    expect(serie.map((p) => p.entradas)).toEqual([3500, 0, 0, 0, 0])
  })

  it('soma vários lançamentos do mesmo dia', () => {
    const serie = serieDiaria(
      [l({}), l({ valor: 2500, ts: new Date(2026, 7, 1, 18).getTime() })],
      intervalo,
    )
    expect(serie[0].entradas).toBe(6000)
  })

  it('ignora gastos', () => {
    const serie = serieDiaria([l({ tipo: 'gasto', valor: 9900 })], intervalo)
    expect(serie.every((p) => p.entradas === 0)).toBe(true)
  })
})

describe('aplicarFiltro', () => {
  const lista = [
    l({ id: 'a', categoria: 'Corte', pagamento: 'pix' }),
    l({ id: 'b', categoria: 'Corte', pagamento: 'dinheiro' }),
    l({ id: 'c', categoria: 'Barba', pagamento: 'pix' }),
  ]

  it('sem filtro devolve tudo', () => {
    expect(aplicarFiltro(lista, { categoria: null, pagamento: null })).toHaveLength(3)
  })

  it('filtra por categoria', () => {
    expect(aplicarFiltro(lista, { categoria: 'Corte', pagamento: null }).map((x) => x.id))
      .toEqual(['a', 'b'])
  })

  it('filtra por pagamento', () => {
    expect(aplicarFiltro(lista, { categoria: null, pagamento: 'pix' }).map((x) => x.id))
      .toEqual(['a', 'c'])
  })

  it('acumula os dois filtros', () => {
    expect(aplicarFiltro(lista, { categoria: 'Corte', pagamento: 'pix' }).map((x) => x.id))
      .toEqual(['a'])
  })
})

describe('marcasDoEixo', () => {
  const mes = serieDiaria([], intervaloEntre(new Date(2026, 7, 1), new Date(2026, 7, 31)))

  it('inclui sempre o primeiro e o último dia', () => {
    const marcas = marcasDoEixo(mes)
    expect(marcas[0]).toEqual({ indice: 0, rotulo: '01/08' })
    expect(marcas.at(-1)).toEqual({ indice: 30, rotulo: '31/08' })
  })

  it('não passa do máximo pedido', () => {
    expect(marcasDoEixo(mes, 4)).toHaveLength(4)
    expect(marcasDoEixo(mes, 3)).toHaveLength(3)
  })

  it('espaça por igual', () => {
    expect(marcasDoEixo(mes, 4).map((m) => m.indice)).toEqual([0, 10, 20, 30])
  })

  it('num período curto rotula cada dia, sem repetir', () => {
    const curto = serieDiaria([], intervaloEntre(new Date(2026, 7, 1), new Date(2026, 7, 3)))
    expect(marcasDoEixo(curto).map((m) => m.rotulo)).toEqual(['01/08', '02/08', '03/08'])
  })

  it('devolve vazio sem série', () => {
    expect(marcasDoEixo([])).toEqual([])
  })
})
