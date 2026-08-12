import { useMemo, useState } from 'react'
import { Aviso } from '../componentes/Aviso'
import { BotaoAtalho } from '../componentes/BotaoAtalho'
import { PainelConfirmacao } from '../componentes/PainelConfirmacao'
import { formatar } from '../dominio/dinheiro'
import { filtrar, intervaloDe, resumir } from '../dominio/periodo'
import type { Atalho, Pagamento, Tipo } from '../dominio/tipos'
import type { Store } from '../estado/store'
import { useEstado } from '../estado/useEstado'

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

function hojePorExtenso(agora: Date): string {
  const dia = String(agora.getDate()).padStart(2, '0')
  const mes = String(agora.getMonth() + 1).padStart(2, '0')
  return `Hoje · ${DIAS[agora.getDay()]} ${dia}/${mes}`
}

const DIA = 24 * 60 * 60 * 1000
/** Dias sem enviar backup até o aviso aparecer. */
const TOLERANCIA_BACKUP = 7

export function Inicio({
  store,
  onAbrirRelatorios,
  onAbrirAjustes,
}: {
  store: Store
  onAbrirRelatorios: () => void
  onAbrirAjustes: () => void
}) {
  const estado = useEstado(store)
  const [tipo, setTipo] = useState<Tipo>('ganho')
  const [selecionado, setSelecionado] = useState<Atalho | null>(null)
  const [ultimoId, setUltimoId] = useState<string | null>(null)
  const [mensagem, setMensagem] = useState<string | null>(null)

  const hoje = useMemo(
    () => resumir(filtrar(estado.lancamentos, intervaloDe('dia', new Date()))),
    [estado.lancamentos],
  )

  const visiveis = useMemo(
    () =>
      estado.atalhos.filter((a) => a.tipo === tipo).sort((a, b) => a.ordem - b.ordem),
    [estado.atalhos, tipo],
  )

  // A barra-poste mostra a proporção do dia. Sem movimento, fica vazia.
  const movimento = hoje.entradas + hoje.saidas

  // O lembrete conta o envio para fora, não a cópia automática: é a perda do
  // aparelho que ele protege.
  const diasSemEnvio =
    estado.ultimoEnvio === null
      ? null
      : Math.floor((Date.now() - estado.ultimoEnvio) / DIA)
  const precisaBackup =
    estado.lancamentos.length > 0 &&
    (diasSemEnvio === null || diasSemEnvio >= TOLERANCIA_BACKUP)

  async function confirmar(dados: {
    categoria: string
    valor: number
    pagamento: Pagamento
    descricao?: string
    data?: Date
  }) {
    const alvo = selecionado
    setSelecionado(null)
    if (!alvo) return

    const { ok, lancamento } = await store.adicionar({ tipo: alvo.tipo, ...dados })
    if (ok) {
      setUltimoId(lancamento.id)
      const quando = dados.data
        ? ` em ${String(dados.data.getDate()).padStart(2, '0')}/${String(
            dados.data.getMonth() + 1,
          ).padStart(2, '0')}`
        : ''
      setMensagem(
        `${alvo.tipo === 'ganho' ? 'Ganho' : 'Gasto'} de ${formatar(lancamento.valor)} lançado${quando}`,
      )
    }
  }

  async function desfazer() {
    if (ultimoId) await store.excluir(ultimoId)
    setUltimoId(null)
    setMensagem(null)
  }

  return (
    <div className="tela">
      <div className="cabecalho">
        <div style={{ minWidth: 0 }}>
          <div className="eyebrow">{hojePorExtenso(new Date())}</div>
          <div className={`saldo ${hoje.lucro < 0 ? 'negativo' : ''}`}>
            {formatar(hoje.lucro)}
          </div>
          <div className="poste">
            {movimento > 0 && (
              <>
                <div className="poste-entrada" style={{ flex: hoje.entradas }} />
                <div className="poste-saida" style={{ flex: hoje.saidas }} />
              </>
            )}
          </div>
          <div className="legenda">
            <span className="legenda-entrada">Entrou {formatar(hoje.entradas)}</span>
            <span className="legenda-saida">Saiu {formatar(hoje.saidas)}</span>
          </div>
        </div>
        <button className="icone" onClick={onAbrirAjustes} aria-label="Ajustes">
          ⚙
        </button>
      </div>

      <div className="rolagem">
        <div className="grade">
          {visiveis.map((a) => (
            <BotaoAtalho key={a.id} atalho={a} onSelecionar={setSelecionado} />
          ))}
        </div>
        {visiveis.length === 0 && (
          <div className="vazio">
            Nenhum atalho de {tipo}.<br />
            Crie um em Ajustes.
          </div>
        )}
      </div>

      {precisaBackup && (
        <button className="lembrete" onClick={onAbrirAjustes}>
          <span>
            {diasSemEnvio === null
              ? 'Nenhum backup enviado ainda'
              : `${diasSemEnvio} dias sem backup`}
          </span>
          <span className="lembrete-acao">Enviar</span>
        </button>
      )}

      <div className="rodape">
        <div className="chave">
          <button aria-pressed={tipo === 'ganho'} onClick={() => setTipo('ganho')}>
            Ganho
          </button>
          <button aria-pressed={tipo === 'gasto'} onClick={() => setTipo('gasto')}>
            Gasto
          </button>
        </div>
        <button className="secundario" onClick={onAbrirRelatorios}>
          Relatórios
        </button>
      </div>

      {selecionado && (
        <PainelConfirmacao
          atalho={selecionado}
          onConfirmar={confirmar}
          onCancelar={() => setSelecionado(null)}
        />
      )}

      {estado.erro && (
        <Aviso mensagem={estado.erro} tom="erro" onFechar={() => store.limparErro()} />
      )}

      {!estado.erro && mensagem && (
        <Aviso
          mensagem={mensagem}
          acao="Desfazer"
          onAcao={desfazer}
          onFechar={() => setMensagem(null)}
          tom="sucesso"
        />
      )}
    </div>
  )
}
