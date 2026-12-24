/**
 * Ícone e splash: uma arte só e o mesmo fundo em todos os lugares.
 */

import fs from 'fs';
import path from 'path';
import { createCanvas, loadImage } from 'canvas';
import appJson from '../app.json';
import { Colors } from '../src/constants/theme';

const { expo } = appJson;
const splash = expo.plugins.find((p) => Array.isArray(p) && p[0] === 'expo-splash-screen')![1] as { image: string; backgroundColor: string };
const adaptive = expo.android.adaptiveIcon;
const file = (relative: string) => path.join(__dirname, '..', relative);

async function alphaAt(relative: string, x: number, y: number) {
  const image = await loadImage(file(relative));
  const ctx = createCanvas(image.width, image.height).getContext('2d');
  ctx.drawImage(image, 0, 0);
  return ctx.getImageData(Math.floor(x * image.width), Math.floor(y * image.height), 1, 1).data[3];
}

describe('identidade visual', () => {
  it('todas as imagens citadas no app.json existem', () => {
    for (const image of [expo.icon, expo.web.favicon, splash.image, adaptive.foregroundImage, adaptive.monochromeImage]) {
      expect(fs.existsSync(file(image))).toBe(true);
    }
  });

  it('splash, ícone e app usam o mesmo fundo', () => {
    expect(splash.backgroundColor).toBe(Colors.background);
    expect(adaptive.backgroundColor).toBe(Colors.background);
  });

  it('as camadas têm fundo transparente (sem quadrado na splash)', async () => {
    for (const image of [splash.image, adaptive.foregroundImage, adaptive.monochromeImage]) {
      expect(await alphaAt(image, 0.02, 0.02)).toBe(0);
      expect(await alphaAt(image, 0.5, 0.15)).toBe(0);
    }
  });
});
