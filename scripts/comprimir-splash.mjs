/**
 * Comprime os splashes gerados pelo @capacitor/assets.
 *
 * A ferramenta emite PNG de 32 bits para todas as densidades e orientações, o
 * que somava 7,3 MB num APK de 12 MB. A marca é branca sobre carvão — duas
 * cores e as meias-tintas do spray — então paleta indexada dá o mesmo resultado
 * visual por uma fração do tamanho.
 *
 * Roda depois de `npx @capacitor/assets generate` e antes do build do Gradle.
 */
import { readdir, rename, stat } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'

const RES = 'android/app/src/main/res'

const pastas = (await readdir(RES, { withFileTypes: true }))
  .filter((d) => d.isDirectory() && d.name.startsWith('drawable'))
  .map((d) => d.name)

let antes = 0
let depois = 0

for (const pasta of pastas) {
  const caminho = join(RES, pasta, 'splash.png')
  let original
  try {
    original = await stat(caminho)
  } catch {
    continue
  }

  const temporario = `${caminho}.tmp`
  await sharp(caminho).png({ palette: true, quality: 90, effort: 9 }).toFile(temporario)
  const novo = await stat(temporario)

  // Só troca se realmente encolheu.
  if (novo.size < original.size) {
    await rename(temporario, caminho)
    antes += original.size
    depois += novo.size
  } else {
    antes += original.size
    depois += original.size
  }
}

const mb = (n) => (n / 1024 / 1024).toFixed(1)
console.log(`Splashes: ${mb(antes)} MB → ${mb(depois)} MB`)
