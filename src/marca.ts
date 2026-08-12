import configuracao from '../marca.json'

export interface Cores {
  fundo: string
  superficie: string
  superficieAlta: string
  risco: string
  texto: string
  textoFraco: string
  entrada: string
  saida: string
  saidaTexto: string
}

export interface Marca {
  /** Nome exibido no aparelho e no título da tela. */
  nome: string
  /** Identificador do pacote Android. Muda o app de lugar: veja docs/personalizacao.md. */
  appId: string
  /**
   * Assinatura gravada dentro do arquivo de backup. Um app só aceita restaurar
   * backups da própria assinatura — é isso que impede restaurar o caixa de um
   * salão por cima do de outro.
   */
  assinaturaBackup: string
  /** Pasta pública onde fica a cópia automática. */
  pastaBackup: string
  /** Caminho do logo para gerar ícone e splash. Vazio usa a marca padrão. */
  logo: string
  cores: Cores
}

export const MARCA: Marca = configuracao

/**
 * Aplica as cores da marca como variáveis CSS.
 *
 * O CSS declara os mesmos nomes com os valores padrão, então a folha de estilo
 * funciona sozinha; isto aqui só sobrescreve quando `marca.json` traz outra cor.
 */
export function aplicarCores(cores: Cores = MARCA.cores): void {
  const raiz = document.documentElement.style
  const mapa: Record<string, keyof Cores> = {
    '--carvao': 'fundo',
    '--grafite': 'superficie',
    '--grafite-alto': 'superficieAlta',
    '--risco': 'risco',
    '--creme': 'texto',
    '--creme-fraco': 'textoFraco',
    '--latao': 'entrada',
    '--poste': 'saida',
    '--poste-texto': 'saidaTexto',
  }

  for (const [variavel, chave] of Object.entries(mapa)) {
    const valor = cores[chave]
    if (valor) raiz.setProperty(variavel, valor)
  }
}
