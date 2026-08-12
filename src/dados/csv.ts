import type { Lancamento } from '../dominio/tipos'

const CABECALHO = 'data;hora;tipo;categoria;valor;pagamento;descricao;data_manual'

function doisDigitos(n: number): string {
  return String(n).padStart(2, '0')
}

function proteger(texto: string): string {
  if (!/[;"\r\n]/.test(texto)) return texto
  return `"${texto.replace(/"/g, '""')}"`
}

export function gerarCsv(lancamentos: Lancamento[]): string {
  const linhas = [...lancamentos]
    .sort((a, b) => a.ts - b.ts)
    .map((l) => {
      const d = new Date(l.ts)
      const data = `${doisDigitos(d.getDate())}/${doisDigitos(d.getMonth() + 1)}/${d.getFullYear()}`
      const hora = `${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`
      const valor = `${Math.floor(l.valor / 100)},${doisDigitos(l.valor % 100)}`
      return [
        data,
        hora,
        l.tipo,
        proteger(l.categoria),
        valor,
        l.pagamento,
        proteger(l.descricao ?? ''),
        l.dataManual ? 'sim' : '',
      ].join(';')
    })

  return [CABECALHO, ...linhas].join('\r\n')
}
