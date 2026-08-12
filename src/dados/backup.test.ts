import { describe, expect, it } from 'vitest'
import { lerBackup, montarBackup, nomeDoArquivo } from './backup'
import { MARCA } from '../marca'
import type { Lancamento } from '../dominio/tipos'

const lancamento: Lancamento = {
  id: '1', tipo: 'ganho', categoria: 'Corte', valor: 3500,
  pagamento: 'dinheiro', ts: 1_755_000_000_000,
}
const dados = { lancamentos: [lancamento], atalhos: [] }
const GERADO = new Date(2026, 7, 12, 16, 4)

describe('montarBackup', () => {
  it('marca o app e a versão do formato', () => {
    const b = JSON.parse(montarBackup(dados, GERADO))
    expect(b.app).toBe(MARCA.assinaturaBackup)
    expect(b.versao).toBe(1)
    expect(b.lancamentos).toEqual([lancamento])
  })
})

describe('nomeDoArquivo', () => {
  it('usa a data para o arquivo não sobrescrever o anterior', () => {
    expect(nomeDoArquivo(GERADO)).toBe(`${MARCA.assinaturaBackup}-backup-2026-08-12.json`)
  })
})

describe('lerBackup', () => {
  it('lê o que montarBackup escreveu', () => {
    const r = lerBackup(montarBackup(dados, GERADO))
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.backup.lancamentos).toEqual([lancamento])
  })

  it('recusa JSON quebrado', () => {
    const r = lerBackup('{ nao e json')
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.erro).toMatch(/ilegível/i)
  })

  it('recusa arquivo de outro app', () => {
    const r = lerBackup(JSON.stringify({ app: 'outro', versao: 1, lancamentos: [], atalhos: [] }))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.erro).toMatch(/não é um backup/i)
  })

  it('recusa estrutura sem as listas esperadas', () => {
    const r = lerBackup(JSON.stringify({ app: MARCA.assinaturaBackup, versao: 1 }))
    expect(r.ok).toBe(false)
  })

  it('recusa versão futura desconhecida', () => {
    const r = lerBackup(JSON.stringify({
      app: MARCA.assinaturaBackup, versao: 99, lancamentos: [], atalhos: [],
    }))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.erro).toMatch(/versão/i)
  })
})
