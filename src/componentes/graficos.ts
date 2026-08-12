/**
 * Rampa de latão para os gráficos.
 *
 * Validada com `validate_palette.js --ordinal --mode dark`: matiz única,
 * luminosidade monótona, degraus visíveis, extremo escuro separado do fundo.
 * Não trocar estes valores sem revalidar.
 *
 * Cinco matizes distintas foram testadas antes e reprovaram: em fundo escuro
 * elas brigam entre si ou somem sob daltonismo.
 */
export const RAMPA = ['#f9c87b', '#e1a948', '#c78b09', '#a77100', '#855a00']

/**
 * A cor vem da ordem do atalho, nunca do ranking. Se viesse do ranking,
 * filtrar repintaria os sobreviventes e a referência visual se perderia.
 */
export function corDoServico(ordem: number): string {
  return RAMPA[Math.abs(ordem) % RAMPA.length]
}

/** Tamanho do rótulo dentro da fatia, em unidades do viewBox da rosca. */
export const FONTE_ROTULO = 10
/** Largura média de um caractere da Archivo, como fração do tamanho da fonte. */
const LARGURA_CARACTERE = 0.55
/** Respiro nas pontas, para o texto não encostar na borda da fatia. */
const FOLGA = 10

export function larguraEstimada(rotulo: string): number {
  return rotulo.length * FONTE_ROTULO * LARGURA_CARACTERE
}

/**
 * O rótulo só entra quando cabe inteiro no arco da fatia. Cortar o nome pela
 * metade ou deixá-lo vazar é pior que omitir: a legenda abaixo do gráfico já
 * diz o nome de todas as fatias.
 */
export function cabeRotulo(rotulo: string, comprimentoArco: number): boolean {
  return comprimentoArco >= larguraEstimada(rotulo) + FOLGA
}

/**
 * Preto ou creme sobre a fatia, conforme o brilho dela. A rampa vai do claro
 * ao escuro, então uma cor de texto fixa ficaria ilegível numa das pontas.
 */
export function corDoTexto(fundo: string): string {
  const canal = (i: number) => {
    const v = parseInt(fundo.slice(1 + i * 2, 3 + i * 2), 16) / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }
  const luminancia = 0.2126 * canal(0) + 0.7152 * canal(1) + 0.0722 * canal(2)
  return luminancia > 0.35 ? '#131211' : '#f2ead9'
}

/** Largura útil do buraco da rosca, em unidades do viewBox. */
const BURACO = 140

/**
 * Tamanho do total no centro da rosca.
 *
 * Fixo em 26 o texto estoura o buraco assim que o faturamento passa de mil
 * reais — "R$ 5.340,00" tem 11 caracteres. Encolher é preferível a abreviar:
 * num app de dinheiro, um número redondo demais gera dúvida.
 */
export function tamanhoDoTotal(texto: string): number {
  const cabivel = (BURACO * 0.94) / (texto.length * 0.58)
  return Math.max(12, Math.min(26, Math.round(cabivel)))
}
