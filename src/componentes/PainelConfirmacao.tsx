import { useEffect, useMemo, useRef, useState } from 'react'
import { ehFutura, ontem } from '../dominio/dataLancamento'
import { formatarSemSimbolo, paraCentavos } from '../dominio/dinheiro'
import { deCampoData, paraCampoData } from '../dominio/periodo'
import type { Atalho, Pagamento } from '../dominio/tipos'

const FORMAS: { valor: Pagamento; rotulo: string }[] = [
  { valor: 'dinheiro', rotulo: 'Dinheiro' },
  { valor: 'pix', rotulo: 'Pix' },
  { valor: 'cartao', rotulo: 'Cartão' },
]

const LIMITE_DESCRICAO = 60

export function PainelConfirmacao({
  atalho,
  onConfirmar,
  onCancelar,
}: {
  atalho: Atalho
  onConfirmar: (dados: {
    categoria: string
    valor: number
    pagamento: Pagamento
    descricao?: string
    data?: Date
  }) => void
  onCancelar: () => void
}) {
  const valorLivre = atalho.valorPadrao === 0
  const [texto, setTexto] = useState(
    valorLivre ? '' : formatarSemSimbolo(atalho.valorPadrao),
  )
  const [descricao, setDescricao] = useState('')
  const [outraData, setOutraData] = useState(false)
  const [data, setData] = useState(() => ontem(new Date()))
  const campoValor = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (valorLivre) campoValor.current?.focus()
  }, [valorLivre])

  // Sem valor válido não há o que confirmar: as formas de pagamento ficam apagadas.
  const valor = useMemo(() => paraCentavos(texto), [texto])
  const pronto = valor !== null && valor > 0

  function confirmar(pagamento: Pagamento) {
    if (!pronto) return
    const anotacao = descricao.trim()
    onConfirmar({
      categoria: atalho.rotulo,
      valor,
      pagamento,
      ...(anotacao ? { descricao: anotacao } : {}),
      ...(outraData ? { data } : {}),
    })
  }

  return (
    <div className="fundo-painel" onClick={onCancelar}>
      <div
        className={`painel ${atalho.tipo}`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={`${atalho.tipo === 'ganho' ? 'Ganho' : 'Gasto'}: ${atalho.rotulo}`}
      >
        <div className="eyebrow">
          {atalho.tipo === 'ganho' ? 'Ganho' : 'Gasto'} · {atalho.rotulo}
        </div>

        <input
          ref={campoValor}
          className="painel-campo painel-valor"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          inputMode="decimal"
          placeholder="0,00"
          aria-label="Valor"
        />

        <div className="painel-dica">
          {pronto ? 'Toque no valor para mudar' : 'Digite o valor'}
        </div>

        <input
          className="painel-campo descricao"
          value={descricao}
          onChange={(e) => setDescricao(e.target.value.slice(0, LIMITE_DESCRICAO))}
          placeholder="Descrição (opcional)"
          aria-label="Descrição"
        />

        <label className={`retroativo ${outraData ? 'marcada' : ''}`}>
          <input
            type="checkbox"
            checked={outraData}
            onChange={(e) => {
              setOutraData(e.target.checked)
              // Quem marca está dizendo que não é hoje: oferecer hoje seria inútil.
              if (e.target.checked) setData(ontem(new Date()))
            }}
          />
          <span>Lançar em outra data</span>
        </label>

        {outraData && (
          <input
            className="painel-campo"
            type="date"
            value={paraCampoData(data)}
            max={paraCampoData(new Date())}
            onChange={(e) => {
              if (!e.target.value) return
              const escolhida = deCampoData(e.target.value)
              // O seletor respeita o max, mas digitação manual não.
              setData(ehFutura(escolhida, new Date()) ? new Date() : escolhida)
            }}
            aria-label="Data do lançamento"
          />
        )}

        <div className="pagamentos">
          {FORMAS.map((f) => (
            <button key={f.valor} disabled={!pronto} onClick={() => confirmar(f.valor)}>
              {f.rotulo}
            </button>
          ))}
        </div>

        <button className="cancelar" onClick={onCancelar}>
          Cancelar
        </button>
      </div>
    </div>
  )
}
