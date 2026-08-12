export type Tipo = 'ganho' | 'gasto'

export type Pagamento = 'dinheiro' | 'pix' | 'cartao'

export interface Lancamento {
  id: string
  tipo: Tipo
  /** Cópia do rótulo do atalho no momento do lançamento, não uma referência. */
  categoria: string
  /** Centavos, inteiro positivo. */
  valor: number
  pagamento: Pagamento
  /** Epoch em milissegundos. */
  ts: number
  /** Anotação livre do lançamento. Ausente quando não preenchida. */
  descricao?: string
  /** Lançado em data passada: a hora do `ts` é convenção, não o horário real. */
  dataManual?: true
}

export interface Atalho {
  id: string
  tipo: Tipo
  rotulo: string
  /** Centavos. Zero significa "sempre perguntar o valor". */
  valorPadrao: number
  ordem: number
}
