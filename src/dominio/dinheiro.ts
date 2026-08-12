/**
 * Converte texto digitado em centavos. Retorna null quando a entrada não é
 * um valor monetário válido, para que a interface possa recusar o lançamento.
 */
/** "1.234,56" — pontos como milhar, vírgula como decimal. */
const COM_MILHAR = /^(\d{1,3}(?:\.\d{3})+)(?:,(\d{1,2}))?$/
/** "35", "35,50", "35.50" — sem separador de milhar. */
const SIMPLES = /^(\d+)(?:[.,](\d{1,2}))?$/

export function paraCentavos(texto: string): number | null {
  const limpo = texto.trim().replace(/^R\$\s*/i, '').replace(/\s/g, '')
  if (limpo === '') return null

  const casado = COM_MILHAR.exec(limpo) ?? SIMPLES.exec(limpo)
  if (!casado) return null

  const inteiro = casado[1].replace(/\./g, '')
  const decimal = (casado[2] ?? '').padEnd(2, '0')
  return Number(inteiro) * 100 + Number(decimal)
}

export function formatarSemSimbolo(centavos: number): string {
  const absoluto = Math.abs(Math.trunc(centavos))
  const reais = Math.floor(absoluto / 100)
  const resto = String(absoluto % 100).padStart(2, '0')
  const comMilhar = String(reais).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${comMilhar},${resto}`
}

export function formatar(centavos: number): string {
  const sinal = centavos < 0 ? '-' : ''
  return `${sinal}R$ ${formatarSemSimbolo(centavos)}`
}
