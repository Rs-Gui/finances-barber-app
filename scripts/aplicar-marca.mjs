/**
 * Gera a marca do app a partir de `marca.json`.
 *
 * Com `logo` preenchido, usa a sua imagem: a luminância vira canal alfa, o que
 * remove o fundo e preserva bordas macias (spray, sombra, textura). É pensado
 * para logo claro sobre fundo escuro, que é o caso mais comum de placa e
 * fachada. Sem `logo`, desenha a marca padrão — a barra listrada que também é
 * a assinatura visual do app.
 *
 * Uso:  npm run marca
 */
import { mkdir, readFile } from 'node:fs/promises'
import sharp from 'sharp'

const marca = JSON.parse(await readFile(new URL('../marca.json', import.meta.url), 'utf8'))
const FUNDO = marca.cores.fundo
const ENTRADA = marca.cores.entrada
const SAIDA = marca.cores.saida

/** Abaixo disso é fundo, acima é tinta; entre os dois, a borda macia. */
const PISO = 42
const TETO = 165

function paraRgb(hex) {
  return {
    r: parseInt(hex.slice(1, 3), 16),
    g: parseInt(hex.slice(3, 5), 16),
    b: parseInt(hex.slice(5, 7), 16),
    alpha: 1,
  }
}

/** Troca o fundo por transparência, preservando a suavidade das bordas. */
async function recortarFundo(caminho) {
  const imagem = sharp(caminho).ensureAlpha()
  const { width, height } = await imagem.metadata()
  const { data } = await imagem.raw().toBuffer({ resolveWithObject: true })

  for (let i = 0; i < data.length; i += 4) {
    const luz = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]
    data[i + 3] = Math.round(255 * Math.min(1, Math.max(0, (luz - PISO) / (TETO - PISO))))
  }

  return sharp(data, { raw: { width, height, channels: 4 } }).png().toBuffer()
}

/** Recorte na caixa da tinta: `trim` do sharp não remove margem transparente. */
async function aparar(png) {
  const { data, info } = await sharp(png).raw().toBuffer({ resolveWithObject: true })
  let x0 = info.width
  let y0 = info.height
  let x1 = -1
  let y1 = -1

  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      if (data[(y * info.width + x) * 4 + 3] > 12) {
        if (x < x0) x0 = x
        if (y < y0) y0 = y
        if (x > x1) x1 = x
        if (y > y1) y1 = y
      }
    }
  }

  if (x1 < x0 || y1 < y0) return png
  return sharp(png)
    .extract({ left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 })
    .png()
    .toBuffer()
}

/** Marca padrão: a barra listrada do resumo do dia, virada de pé. */
function marcaPadrao() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="720" viewBox="0 0 360 720">
  <defs>
    <pattern id="hachura" width="72" height="72" patternUnits="userSpaceOnUse"
             patternTransform="rotate(-45)">
      <rect width="72" height="36" fill="${ENTRADA}"/>
      <rect y="36" width="72" height="36" fill="${SAIDA}"/>
    </pattern>
  </defs>
  <rect width="360" height="720" rx="180" fill="url(#hachura)"/>
</svg>`
  return sharp(Buffer.from(svg)).png().toBuffer()
}

/** Centra a marca num quadrado da cor de fundo. */
async function sobreFundo(png, lado, ocupacao) {
  const alvo = Math.round(lado * ocupacao)
  // `inside` serve tanto para logo largo quanto para logo alto: escalar só pela
  // largura estouraria a altura de uma marca vertical.
  const escalada = await sharp(png).resize(alvo, alvo, { fit: 'inside' }).toBuffer()

  return sharp({
    create: { width: lado, height: lado, channels: 4, background: paraRgb(FUNDO) },
  })
    .composite([{ input: escalada, gravity: 'center' }])
    .png()
    .toBuffer()
}

await mkdir('public', { recursive: true })
await mkdir('recursos', { recursive: true })

const origem = marca.logo?.trim()
const bruto = origem ? await aparar(await recortarFundo(origem)) : await marcaPadrao()
console.log(origem ? `Logo: ${origem}` : 'Sem logo em marca.json — usando a marca padrão.')

// Marca da tela de abertura. Paleta indexada: uma imagem que aparece por meio
// segundo não justifica centenas de KB no APK.
await sharp(bruto)
  .resize(640, 640, { fit: 'inside', withoutEnlargement: true })
  .png({ palette: true, quality: 88, effort: 9 })
  .toFile('public/marca.png')

// Splash nativo, com folga porque o Android recorta conforme a tela.
await sharp(await sobreFundo(bruto, 2732, 0.48)).toFile('recursos/splash.png')
await sharp(await sobreFundo(bruto, 2732, 0.48)).toFile('recursos/splash-dark.png')

// Ícone. O primeiro plano do ícone adaptativo é mascarado pelo Android, então
// a marca fica dentro dos 60% centrais para não ser cortada.
await sharp(await sobreFundo(bruto, 1024, 0.82)).toFile('recursos/icon.png')
await sharp(await sobreFundo(bruto, 1024, 0.6)).toFile('recursos/icon-foreground.png')
await sharp({
  create: { width: 1024, height: 1024, channels: 4, background: paraRgb(FUNDO) },
})
  .png()
  .toFile('recursos/icon-background.png')

console.log(`\nMarca "${marca.nome}" gerada:`)
for (const arquivo of [
  'public/marca.png',
  'recursos/splash.png',
  'recursos/icon.png',
  'recursos/icon-foreground.png',
  'recursos/icon-background.png',
]) {
  const { width, height } = await sharp(arquivo).metadata()
  console.log(`  ${arquivo} — ${width}x${height}`)
}
console.log('\nAgora rode:  npx @capacitor/assets generate --android --assetPath recursos')
