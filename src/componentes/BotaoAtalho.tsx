import { formatar } from '../dominio/dinheiro'
import type { Atalho } from '../dominio/tipos'

export function BotaoAtalho({
  atalho,
  onSelecionar,
}: {
  atalho: Atalho
  onSelecionar: (atalho: Atalho) => void
}) {
  return (
    <button className={`atalho ${atalho.tipo}`} onClick={() => onSelecionar(atalho)}>
      <span className="atalho-rotulo">{atalho.rotulo}</span>
      {atalho.valorPadrao > 0 ? (
        <span className="atalho-valor">{formatar(atalho.valorPadrao)}</span>
      ) : (
        <span className="atalho-livre">Valor livre</span>
      )}
    </button>
  )
}
