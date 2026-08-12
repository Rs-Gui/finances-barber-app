import { useEffect, useState } from 'react'
import { SplashScreen } from '@capacitor/splash-screen'
import { copiar } from './dados/copiaSeguranca'
import { repositorioNativo } from './dados/repositorioNativo'
import { criarStore } from './estado/store'
import { MARCA } from './marca'
import { useEstado } from './estado/useEstado'
import { Ajustes } from './telas/Ajustes'
import { Inicio } from './telas/Inicio'
import { Relatorios } from './telas/Relatorios'

// A cópia na pasta pública roda em segundo plano: sobrevive a desinstalar e a
// limpar os dados, e falhar nela não pode derrubar o lançamento.
const store = criarStore(repositorioNativo, { aoGravar: (dados) => void copiar(dados) })

type Rota = 'inicio' | 'relatorios' | 'ajustes'

/**
 * Tempo mínimo da abertura. Ler o armazenamento leva poucos milissegundos, e
 * sem esta espera a marca apareceria como um piscar.
 */
const ABERTURA_MINIMA = 1000

export function App() {
  const estado = useEstado(store)
  const [rota, setRota] = useState<Rota>('inicio')
  const [tempoCumprido, setTempoCumprido] = useState(false)

  useEffect(() => {
    void store.iniciar()
  }, [])

  useEffect(() => {
    const t = setTimeout(() => setTempoCumprido(true), ABERTURA_MINIMA)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    // Esconder o splash nativo só depois do primeiro quadro pintado: antes
    // disso a WebView ainda está em branco, e apareceria um lampejo claro.
    const quadro = requestAnimationFrame(() => {
      void SplashScreen.hide().catch(() => {})
    })
    return () => cancelAnimationFrame(quadro)
  }, [])

  // Continuação visual do splash nativo: mesma marca, mesmo fundo, sem piscada.
  if (!estado.pronto || !tempoCumprido) {
    return (
      <div className="abertura">
        <img src="/marca.png" alt={MARCA.nome} />
      </div>
    )
  }

  if (rota === 'inicio') {
    return (
      <Inicio
        store={store}
        onAbrirRelatorios={() => setRota('relatorios')}
        onAbrirAjustes={() => setRota('ajustes')}
      />
    )
  }

  if (rota === 'relatorios') {
    return <Relatorios store={store} onVoltar={() => setRota('inicio')} />
  }

  return <Ajustes store={store} onVoltar={() => setRota('inicio')} />
}
