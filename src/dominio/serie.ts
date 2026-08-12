import type { Intervalo } from './periodo'
import type { Lancamento, Pagamento } from './tipos'

export interface PontoDiario {
  /** Meia-noite do dia, em epoch ms. */
  dia: number
  entradas: number
}

export interface Filtro {
  categoria: string | null
  pagamento: Pagamento | null
}

/**
 * Um ponto por dia do intervalo, **inclusive os dias sem movimento**. Sem os
 * zeros a linha ligaria dois dias distantes como se fossem vizinhos, sugerindo
 * um movimento que não houve.
 */
export function serieDiaria(lancamentos: Lancamento[], intervalo: Intervalo): PontoDiario[] {
  const pontos: PontoDiario[] = []
  const cursor = new Date(intervalo.inicio)

  while (cursor.getTime() < intervalo.fim) {
    pontos.push({ dia: cursor.getTime(), entradas: 0 })
    cursor.setDate(cursor.getDate() + 1)
  }

  for (const l of lancamentos) {
    if (l.tipo !== 'ganho') continue
    const d = new Date(l.ts)
    const chave = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
    const ponto = pontos.find((p) => p.dia === chave)
    if (ponto) ponto.entradas += l.valor
  }

  return pontos
}

/** Os dois filtros se acumulam: "Corte" e "Pix" devolve só cortes pagos no Pix. */
export function aplicarFiltro(lancamentos: Lancamento[], filtro: Filtro): Lancamento[] {
  return lancamentos.filter(
    (l) =>
      (filtro.categoria === null || l.categoria === filtro.categoria) &&
      (filtro.pagamento === null || l.pagamento === filtro.pagamento),
  )
}

export interface MarcaEixo {
  indice: number
  rotulo: string
}

function ddmm(ts: number): string {
  const d = new Date(ts)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`
}

/**
 * Datas para o eixo horizontal, espaçadas por igual e sempre incluindo o
 * primeiro e o último dia.
 *
 * Rotular todos os dias é impossível na largura de um celular: num mês seriam
 * 31 datas sobrepostas. Poucas marcas dão a referência, e o toque no gráfico
 * responde o dia exato.
 */
export function marcasDoEixo(serie: PontoDiario[], maximo = 4): MarcaEixo[] {
  if (serie.length === 0) return []
  if (serie.length <= maximo) {
    return serie.map((p, indice) => ({ indice, rotulo: ddmm(p.dia) }))
  }

  const passo = (serie.length - 1) / (maximo - 1)
  const indices = new Set<number>()
  for (let i = 0; i < maximo; i += 1) indices.add(Math.round(i * passo))

  return [...indices]
    .sort((a, b) => a - b)
    .map((indice) => ({ indice, rotulo: ddmm(serie[indice].dia) }))
}
