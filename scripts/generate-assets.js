/**
 * Gera todos os PNGs de assets/ a partir de assets/icon.svg.
 * Uso: npm run generate-assets (depois, refazer o build nativo).
 */

const fs = require('fs');
const path = require('path');
const { createCanvas, loadImage } = require('canvas');

const ASSETS = path.join(__dirname, '..', 'assets');
const BACKGROUND = '#000000'; // igual a Colors.background e ao app.json

// scale: largura do desenho em relação à imagem.
// O Android só garante o círculo central (66/108) do ícone adaptativo; a splash
// do Android 12+ recorta em círculo a imagem inteira.
const OUTPUTS = [
  { file: 'icon.png', size: 1024, scale: 0.66, background: BACKGROUND },
  { file: 'adaptive-icon.png', size: 1024, scale: 0.5 },
  { file: 'monochrome-icon.png', size: 1024, scale: 0.5, tint: '#ffffff' },
  { file: 'splash-logo.png', size: 1024, scale: 0.8 },
  { file: 'favicon.png', size: 48, scale: 0.84, background: BACKGROUND },
];

function render(mark, { size, scale, background, tint }) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const side = size * scale;
  const offset = (size - side) / 2;
  ctx.drawImage(mark, offset, offset, side, side);
  if (tint) {
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, size, size);
  }
  if (background) {
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, size, size);
  }
  return canvas.toBuffer('image/png');
}

async function main() {
  const mark = await loadImage(path.join(ASSETS, 'icon.svg'));
  for (const output of OUTPUTS) {
    fs.writeFileSync(path.join(ASSETS, output.file), render(mark, output));
    console.log(`${output.file} (${output.size}x${output.size})`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
