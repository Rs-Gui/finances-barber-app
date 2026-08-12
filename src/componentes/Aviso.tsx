import { useEffect, useRef } from 'react'

export function Aviso({
  mensagem,
  acao,
  onAcao,
  onFechar,
  tom,
}: {
  mensagem: string
  acao?: string
  onAcao?: () => void
  onFechar: () => void
  tom: 'sucesso' | 'erro'
}) {
  // Guardar onFechar numa ref evita que o temporizador reinicie a cada
  // renderização do pai, o que deixaria o aviso preso na tela.
  const fechar = useRef(onFechar)
  fechar.current = onFechar

  useEffect(() => {
    const t = setTimeout(() => fechar.current(), tom === 'erro' ? 8000 : 5000)
    return () => clearTimeout(t)
  }, [mensagem, tom])

  return (
    <div className={`aviso ${tom === 'erro' ? 'erro' : ''}`} role="status">
      <span>{mensagem}</span>
      {acao && onAcao && <button onClick={onAcao}>{acao}</button>}
    </div>
  )
}
