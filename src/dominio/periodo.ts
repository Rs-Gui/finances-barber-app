import type { Lancamento, Pagamento, Tipo } from './tipos'

export type Granularidade = 'dia' | 'semana' | 'mes'

/** `fim` é exclusivo: um lançamento exatamente em `fim` pertence ao próximo período. */
export interface Intervalo {
  inicio: number
  fim: number
}

export interface LinhaCategoria {
  categoria: string
  tipo: Tipo
  total: number
  quantidade: number
}

export interface LinhaPagamento {
  pagamento: Pagamento
  entradas: number
  saidas: number
  quantidade: number
}

export interface Resumo {
  entradas: number
  saidas: number
  lucro: number
  /** Quantos atendimentos — só ganhos. Gasto não é serviço prestado. */
  quantidade: number
  /** Centavos por atendimento. Zero quando não houve ganho. */
  ticketMedio: number
  porCategoria: LinhaCategoria[]
  porPagamento: LinhaPagamento[]
}

const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
]

const ORDEM_PAGAMENTO: Pagamento[] = ['dinheiro', 'pix', 'cartao']

function meiaNoite(data: Date): Date {
  return new Date(data.getFullYear(), data.getMonth(), data.getDate())
}

/** Segunda-feira da semana que contém `data`. */
function segundaFeira(data: Date): Date {
  const dia = meiaNoite(data)
  // getDay(): 0 = domingo. Domingo recua 6 dias, segunda recua 0.
  const recuo = (dia.getDay() + 6) % 7
  dia.setDate(dia.getDate() - recuo)
  return dia
}

export function intervaloDe(granularidade: Granularidade, referencia: Date): Intervalo {
  if (granularidade === 'dia') {
    const inicio = meiaNoite(referencia)
    const fim = new Date(inicio)
    fim.setDate(fim.getDate() + 1)
    return { inicio: inicio.getTime(), fim: fim.getTime() }
  }

  if (granularidade === 'semana') {
    const inicio = segundaFeira(referencia)
    const fim = new Date(inicio)
    fim.setDate(fim.getDate() + 7)
    return { inicio: inicio.getTime(), fim: fim.getTime() }
  }

  const inicio = new Date(referencia.getFullYear(), referencia.getMonth(), 1)
  const fim = new Date(referencia.getFullYear(), referencia.getMonth() + 1, 1)
  return { inicio: inicio.getTime(), fim: fim.getTime() }
}

export function deslocar(granularidade: Granularidade, referencia: Date, passos: number): Date {
  if (granularidade === 'mes') {
    // Ancorar no dia 1 evita que 31/03 - 1 mês vire 03/03.
    return new Date(referencia.getFullYear(), referencia.getMonth() + passos, 1)
  }
  const dias = granularidade === 'semana' ? 7 * passos : passos
  const nova = meiaNoite(referencia)
  nova.setDate(nova.getDate() + dias)
  return nova
}

function ddmm(data: Date): string {
  const dia = String(data.getDate()).padStart(2, '0')
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  return `${dia}/${mes}`
}

export function rotularPeriodo(
  granularidade: Granularidade,
  referencia: Date,
  hoje: Date,
): string {
  if (granularidade === 'dia') {
    const alvo = meiaNoite(referencia).getTime()
    if (alvo === meiaNoite(hoje).getTime()) return 'Hoje'
    if (alvo === intervaloDe('dia', deslocar('dia', hoje, -1)).inicio) return 'Ontem'
    return ddmm(referencia)
  }

  if (granularidade === 'semana') {
    const { inicio, fim } = intervaloDe('semana', referencia)
    const domingo = new Date(fim)
    domingo.setDate(domingo.getDate() - 1)
    return `${ddmm(new Date(inicio))} a ${ddmm(domingo)}`
  }

  return `${MESES[referencia.getMonth()]} ${referencia.getFullYear()}`
}

/** Intervalo entre dois dias, com o dia final incluído por inteiro. */
export function intervaloEntre(inicio: Date, fim: Date): Intervalo {
  const primeiro = meiaNoite(inicio)
  const seguinte = meiaNoite(fim)
  seguinte.setDate(seguinte.getDate() + 1)
  return { inicio: primeiro.getTime(), fim: seguinte.getTime() }
}

/**
 * Quantos dias o intervalo cobre. Avança data a data em vez de dividir
 * milissegundos, porque com horário de verão um dia pode ter 23 ou 25 horas.
 */
export function contarDias(intervalo: Intervalo): number {
  const cursor = new Date(intervalo.inicio)
  let dias = 0
  while (cursor.getTime() < intervalo.fim) {
    dias += 1
    cursor.setDate(cursor.getDate() + 1)
  }
  return dias
}

/** Formato que o `input type="date"` espera. */
export function paraCampoData(data: Date): string {
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')
  return `${data.getFullYear()}-${mes}-${dia}`
}

/**
 * Lê o valor do `input type="date"` como data local. `new Date('2026-08-03')`
 * seria interpretado como UTC e cairia no dia anterior em fusos negativos.
 */
export function deCampoData(texto: string): Date {
  const [ano, mes, dia] = texto.split('-').map(Number)
  return new Date(ano, mes - 1, dia)
}

export function filtrar(lancamentos: Lancamento[], intervalo: Intervalo): Lancamento[] {
  return lancamentos.filter((l) => l.ts >= intervalo.inicio && l.ts < intervalo.fim)
}

export function resumir(lancamentos: Lancamento[]): Resumo {
  let entradas = 0
  let saidas = 0
  let atendimentos = 0
  const categorias = new Map<string, LinhaCategoria>()
  const pagamentos = new Map<Pagamento, LinhaPagamento>()

  for (const l of lancamentos) {
    if (l.tipo === 'ganho') {
      entradas += l.valor
      atendimentos += 1
    } else {
      saidas += l.valor
    }

    const chave = `${l.tipo}|${l.categoria}`
    const linha = categorias.get(chave)
    if (linha) {
      linha.total += l.valor
      linha.quantidade += 1
    } else {
      categorias.set(chave, {
        categoria: l.categoria,
        tipo: l.tipo,
        total: l.valor,
        quantidade: 1,
      })
    }

    const pag = pagamentos.get(l.pagamento) ?? {
      pagamento: l.pagamento,
      entradas: 0,
      saidas: 0,
      quantidade: 0,
    }
    if (l.tipo === 'ganho') pag.entradas += l.valor
    else pag.saidas += l.valor
    pag.quantidade += 1
    pagamentos.set(l.pagamento, pag)
  }

  const porCategoria = [...categorias.values()].sort((a, b) => {
    if (a.tipo !== b.tipo) return a.tipo === 'ganho' ? -1 : 1
    return b.total - a.total
  })

  const porPagamento = ORDEM_PAGAMENTO.map((p) => pagamentos.get(p)).filter(
    (p): p is LinhaPagamento => p !== undefined,
  )

  return {
    entradas,
    saidas,
    lucro: entradas - saidas,
    quantidade: atendimentos,
    ticketMedio: atendimentos > 0 ? Math.round(entradas / atendimentos) : 0,
    porCategoria,
    porPagamento,
  }
}
