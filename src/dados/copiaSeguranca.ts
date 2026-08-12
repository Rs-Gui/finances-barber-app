import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { MARCA } from '../marca'
import { montarBackup } from './backup'
import type { DadosPersistidos } from './repositorio'

const PASTA = MARCA.pastaBackup
const ARQUIVO = `${PASTA}/backup.json`

/**
 * Grava uma cópia na pasta pública de Documentos. Fica fora do sandbox do app,
 * então sobrevive a desinstalar e a limpar os dados.
 *
 * Silenciosa de propósito: é uma cópia secundária, e anunciar a falha dela
 * junto ao lançamento faria o dono achar que perdeu o lançamento.
 */
export async function copiar(dados: DadosPersistidos): Promise<void> {
  try {
    await Filesystem.writeFile({
      path: ARQUIVO,
      data: montarBackup(dados, new Date()),
      directory: Directory.Documents,
      encoding: Encoding.UTF8,
      recursive: true,
    })
  } catch {
    // Sem cópia desta vez — sem permissão, sem espaço, ou rodando no navegador.
    // A próxima gravação tenta de novo.
  }
}
