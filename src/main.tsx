import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { MARCA, aplicarCores } from './marca'
import './estilos.css'

// A marca é aplicada antes da primeira pintura: assim não há um instante com
// as cores padrão na tela.
aplicarCores()
document.title = MARCA.nome

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
