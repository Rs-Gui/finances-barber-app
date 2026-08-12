/**
 * Instante gravado para um lançamento retroativo: meio-dia da data escolhida.
 *
 * Meia-noite não serve. Em virada de horário de verão aquele instante pode não
 * existir, e o lançamento escorregaria para fora do próprio dia no relatório.
 */
export function instanteDe(data: Date): number {
  return new Date(data.getFullYear(), data.getMonth(), data.getDate(), 12).getTime()
}

/** Compara por dia: 23:00 de hoje ainda é hoje. */
export function ehFutura(data: Date, hoje: Date): boolean {
  const dia = new Date(data.getFullYear(), data.getMonth(), data.getDate())
  const referencia = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())
  return dia.getTime() > referencia.getTime()
}

export function ontem(hoje: Date): Date {
  const d = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate())
  d.setDate(d.getDate() - 1)
  return d
}
