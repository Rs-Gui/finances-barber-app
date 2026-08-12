import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import marca from './marca.json'

/**
 * Substitui os marcadores do index.html pelos valores de `marca.json`. Sem
 * isto, o título e a cor da barra do sistema ficariam presos a um nome fixo.
 */
function aplicarMarcaNoHtml() {
  return {
    name: 'aplicar-marca-no-html',
    transformIndexHtml(html: string) {
      return html
        .replace(/%NOME%/g, marca.nome)
        .replace(/%COR_FUNDO%/g, marca.cores.fundo)
    },
  }
}

export default defineConfig({
  plugins: [react(), aplicarMarcaNoHtml()],
  build: { outDir: 'dist' },
  test: {
    globals: true,
    // Domínio e estado rodam sem DOM; só os testes de fumaça das telas (.tsx)
    // precisam de jsdom.
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    environmentMatchGlobs: [['src/**/*.test.tsx', 'jsdom']],
  },
})
