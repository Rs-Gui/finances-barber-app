import { useEffect, useRef, useState } from 'react'
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { lerBackup, montarBackup, nomeDoArquivo } from '../dados/backup'
import { gerarCsv } from '../dados/csv'
import { MARCA } from '../marca'
import { formatarSemSimbolo, paraCentavos } from '../dominio/dinheiro'
import type { Atalho, Tipo } from '../dominio/tipos'
import type { Store } from '../estado/store'
import { useEstado } from '../estado/useEstado'

interface Rascunho {
  id: string
  tipo: Tipo
  rotulo: string
  valor: string
}

function paraRascunho(a: Atalho): Rascunho {
  return {
    id: a.id,
    tipo: a.tipo,
    rotulo: a.rotulo,
    valor: a.valorPadrao > 0 ? formatarSemSimbolo(a.valorPadrao) : '',
  }
}

const GRUPOS: { tipo: Tipo; titulo: string }[] = [
  { tipo: 'ganho', titulo: 'Ganhos' },
  { tipo: 'gasto', titulo: 'Gastos' },
]

/** Tempo que a confirmação fica na tela antes de voltar para o início. */
const ESPERA_CONFIRMACAO = 700

const DIA = 24 * 60 * 60 * 1000

function descreverEnvio(ultimoEnvio: number | null): string {
  if (ultimoEnvio === null) return 'Nenhum ainda'
  const dias = Math.floor((Date.now() - ultimoEnvio) / DIA)
  if (dias <= 0) return 'Hoje'
  if (dias === 1) return 'Ontem'
  return `Há ${dias} dias`
}

export function Ajustes({ store, onVoltar }: { store: Store; onVoltar: () => void }) {
  const estado = useEstado(store)
  const [rascunhos, setRascunhos] = useState<Rascunho[]>(() =>
    [...estado.atalhos]
      .sort((a, b) => (a.tipo === b.tipo ? a.ordem - b.ordem : a.tipo === 'ganho' ? -1 : 1))
      .map(paraRascunho),
  )
  const [aviso, setAviso] = useState<string | null>(null)
  const [salvo, setSalvo] = useState(false)
  const volta = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Sem isto, sair da tela antes do prazo dispararia a volta sobre um
  // componente já desmontado.
  useEffect(() => () => {
    if (volta.current) clearTimeout(volta.current)
  }, [])

  function atualizar(id: string, mudanca: Partial<Rascunho>) {
    setRascunhos((atuais) => atuais.map((r) => (r.id === id ? { ...r, ...mudanca } : r)))
    setAviso(null)
  }

  /** Troca de posição dentro do próprio grupo, preservando a ordem do outro. */
  function mover(id: string, direcao: -1 | 1) {
    setRascunhos((atuais) => {
      const alvo = atuais.find((r) => r.id === id)
      if (!alvo) return atuais
      const grupo = atuais.filter((r) => r.tipo === alvo.tipo)
      const i = grupo.indexOf(alvo)
      const j = i + direcao
      if (j < 0 || j >= grupo.length) return atuais

      const reordenado = [...grupo]
      reordenado[i] = grupo[j]
      reordenado[j] = grupo[i]

      const outros = atuais.filter((r) => r.tipo !== alvo.tipo)
      return alvo.tipo === 'ganho' ? [...reordenado, ...outros] : [...outros, ...reordenado]
    })
    setAviso(null)
  }

  function remover(id: string) {
    const alvo = rascunhos.find((r) => r.id === id)
    if (!alvo) return
    const texto = `Remover o atalho "${alvo.rotulo || 'sem nome'}"? Os lançamentos já feitos continuam no histórico.`
    if (!window.confirm(texto)) return
    setRascunhos((atuais) => atuais.filter((r) => r.id !== id))
    setAviso(null)
  }

  function adicionar(tipo: Tipo) {
    const novo: Rascunho = { id: `n-${Date.now()}`, tipo, rotulo: '', valor: '' }
    setRascunhos((atuais) => {
      const doTipo = atuais.filter((r) => r.tipo === tipo)
      const outros = atuais.filter((r) => r.tipo !== tipo)
      const juntos = [...doTipo, novo]
      return tipo === 'ganho' ? [...juntos, ...outros] : [...outros, ...juntos]
    })
    setAviso(null)
  }

  async function salvar() {
    if (salvo) return

    if (rascunhos.some((r) => r.rotulo.trim() === '')) {
      setAviso('Todo atalho precisa de um nome.')
      return
    }
    if (rascunhos.some((r) => r.valor.trim() !== '' && paraCentavos(r.valor) === null)) {
      setAviso('Há um valor inválido.')
      return
    }

    const contador: Record<Tipo, number> = { ganho: 0, gasto: 0 }
    const atalhos: Atalho[] = rascunhos.map((r) => ({
      id: r.id,
      tipo: r.tipo,
      rotulo: r.rotulo.trim(),
      valorPadrao: r.valor.trim() === '' ? 0 : (paraCentavos(r.valor) ?? 0),
      ordem: contador[r.tipo]++,
    }))

    const ok = await store.salvarAtalhos(atalhos)
    if (!ok) {
      // Falhou: fica na tela, com a mensagem, para não dar a impressão de
      // sucesso ao sair.
      setAviso('Não foi possível salvar no aparelho.')
      return
    }

    setAviso(null)
    setSalvo(true)
    volta.current = setTimeout(onVoltar, ESPERA_CONFIRMACAO)
  }

  async function compartilhar(nome: string, conteudo: string, tipo: string) {
    try {
      const arquivo = await Filesystem.writeFile({
        path: nome,
        data: conteudo,
        directory: Directory.Cache,
        encoding: Encoding.UTF8,
      })
      await Share.share({ title: nome, url: arquivo.uri })
      return true
    } catch {
      // No navegador não há Filesystem nativo: baixa o arquivo.
      const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }))
      const link = document.createElement('a')
      link.href = url
      link.download = nome
      link.click()
      URL.revokeObjectURL(url)
      return true
    }
  }

  async function enviarBackup() {
    const agora = new Date()
    const conteudo = montarBackup(
      { lancamentos: estado.lancamentos, atalhos: estado.atalhos },
      agora,
    )
    await compartilhar(nomeDoArquivo(agora), conteudo, 'application/json')
    await store.registrarEnvio()
    setAviso('Backup enviado. Guarde o arquivo fora do celular.')
  }

  async function escolherArquivo(evento: React.ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0]
    // Permite escolher o mesmo arquivo de novo depois de cancelar.
    evento.target.value = ''
    if (!arquivo) return

    const leitura = lerBackup(await arquivo.text())
    if (!leitura.ok) {
      setAviso(leitura.erro)
      return
    }

    const { lancamentos, atalhos, gerado } = leitura.backup
    const quando = gerado ? new Date(gerado).toLocaleDateString('pt-BR') : 'data desconhecida'
    const texto =
      `Restaurar ${lancamentos.length} lançamentos e ${atalhos.length} atalhos ` +
      `de ${quando}? Os dados atuais serão substituídos.`
    if (!window.confirm(texto)) return

    const ok = await store.restaurar(leitura.backup)
    setAviso(ok ? 'Backup restaurado.' : 'Não foi possível gravar o backup restaurado.')
    if (ok) {
      setRascunhos(
        [...atalhos]
          .sort((a, b) => (a.tipo === b.tipo ? a.ordem - b.ordem : a.tipo === 'ganho' ? -1 : 1))
          .map(paraRascunho),
      )
    }
  }

  async function exportar() {
    await compartilhar(
      `${MARCA.assinaturaBackup}.csv`,
      gerarCsv(estado.lancamentos),
      'text/csv;charset=utf-8',
    )
  }

  return (
    <div className="tela">
      <div className="barra">
        <button className="icone" onClick={onVoltar} aria-label="Voltar">
          ←
        </button>
        <span className="barra-titulo">Ajustes</span>
        <span className="icone" />
      </div>

      <div className="rolagem">
        <div className="secao">Backup</div>
        <div className="backup-linha">
          <span>Cópia no aparelho</span>
          <b>Automática</b>
        </div>
        <div className="backup-linha">
          <span>Última cópia enviada</span>
          <b>{descreverEnvio(estado.ultimoEnvio)}</b>
        </div>
        <button className="botao-largo destaque" onClick={enviarBackup}>
          Enviar backup
        </button>
        <label className="botao-largo">
          Restaurar backup
          <input
            type="file"
            accept="application/json,.json"
            onChange={escolherArquivo}
            style={{ display: 'none' }}
          />
        </label>
        <button className="botao-largo" onClick={exportar}>
          Exportar CSV
        </button>

        {GRUPOS.map((g) => (
          <div key={g.tipo}>
            <div className="secao">{g.titulo}</div>
            {rascunhos
              .filter((r) => r.tipo === g.tipo)
              .map((r) => (
                <div className="ajuste" key={r.id}>
                  <input
                    value={r.rotulo}
                    placeholder="Nome"
                    aria-label="Nome do atalho"
                    onChange={(e) => atualizar(r.id, { rotulo: e.target.value })}
                  />
                  <input
                    value={r.valor}
                    placeholder="livre"
                    inputMode="decimal"
                    aria-label="Valor padrão"
                    onChange={(e) => atualizar(r.id, { valor: e.target.value })}
                  />
                  <button onClick={() => mover(r.id, -1)} aria-label="Subir">
                    ↑
                  </button>
                  <button onClick={() => mover(r.id, 1)} aria-label="Descer">
                    ↓
                  </button>
                  <button onClick={() => remover(r.id)} aria-label="Remover">
                    ✕
                  </button>
                </div>
              ))}
            <button className="adicionar" onClick={() => adicionar(g.tipo)}>
              + Adicionar
            </button>
          </div>
        ))}

        {aviso && <div className="secao">{aviso}</div>}
      </div>

      <div className="acoes">
        <button className={`primario ${salvo ? 'salvo' : ''}`} onClick={salvar}>
          {salvo ? 'Salvo' : 'Salvar'}
        </button>
      </div>
    </div>
  )
}
