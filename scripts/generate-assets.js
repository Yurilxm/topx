/**
 * Script para gerar assets PNG a partir do SVG.
 * Requer: npx @expo/cli install expo-asset sharp
 * Ou use: npx expo install expo-asset sharp
 */

const fs = require('fs');
const path = require('path');
const { createCanvas } = require('canvas');
const { DOMParser } = require('xmldom');

// SVG source
const svgPath = path.join(__dirname, '..', 'assets', 'icon.svg');
const svgContent = fs.readFileSync(svgPath, 'utf-8');

// Parse SVG to get dimensions
const parser = new DOMParser();
const doc = parser.parseFromString(svgContent, 'image/svg+xml');
const svgElement = doc.documentElement;
const viewBox = svgElement.getAttribute('viewBox') || '0 0 1024 1024';
const [, , width, height] = viewBox.split(' ').map(Number);

const sizes = {
  icon: 1024,
  'adaptive-icon': 1024,
  'splash-icon': 512,
  favicon: 32,
  'icon-72': 72,
  'icon-96': 96,
  'icon-128': 128,
  'icon-144': 144,
  'icon-152': 152,
  'icon-192': 192,
  'icon-384': 384,
  'icon-512': 512,
};

async function generateAssets() {
  const outputDir = path.join(__dirname, '..', 'assets');

  // Create canvas
  const canvas = createCanvas(1024, 1024);
  const ctx = canvas.getContext('2d');

  // We'll use a simple approach: render the SVG via canvas
  // For production, use sharp or expo-asset CLI

  console.log('Gerando assets...');
  console.log('Nota: Para produção, use `npx expo install expo-asset` e `expo-asset` CLI');
  console.log('Ou converta manualmente o SVG em: https://svg2png.com/');

  // Create placeholder PNGs using canvas (simple colored rectangles)
  for (const [name, size] of Object.entries(sizes)) {
    const canvas = createCanvas(size, size);
    const ctx = canvas.getContext('2d');

    // Background gradient
    const gradient = ctx.createLinearGradient(0, 0, size, size);
    gradient.addColorStop(0, '#1a1a2e');
    gradient.addColorStop(1, '#16213e');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);

    // Rounded rect for icon
    const radius = size * 0.215;
    ctx.beginPath();
    ctx.roundRect(0, 0, size, size, radius);
    ctx.fill();

    // Accent ring
    const center = size / 2;
    const ringRadius = size * 0.41;
    ctx.strokeStyle = '#00d4aa';
    ctx.lineWidth = size * 0.023;
    ctx.beginPath();
    ctx.arc(center, center, ringRadius, 0, Math.PI * 2);
    ctx.stroke();

    // X in center
    ctx.fillStyle = '#00d4aa';
    ctx.font = `bold ${size * 0.27}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('X', center, center + size * 0.03);

    // TOP text
    ctx.fillStyle = '#ffffff';
    ctx.font = `${size * 0.08}px system-ui, sans-serif`;
    ctx.fillText('TOP', center, center * 0.62);

    // Dots
    const dotY = center * 1.4;
    ctx.fillStyle = '#00d4aa';
    [0, 35, 70].forEach((offset, i) => {
      ctx.beginPath();
      ctx.arc(center, dotY + offset * (size / 1024), size * 0.012, 0, Math.PI * 2);
      ctx.fill();
    });

    const buffer = canvas.toBuffer('image/png');
    const outputPath = path.join(outputDir, `${name}.png`);
    fs.writeFileSync(outputPath, buffer);
    console.log(`✓ ${name}.png (${size}x${size})`);
  }

  console.log('\nAssets gerados em assets/');
  console.log('Para ícones de produção, substitua por versões profissionais.');
}

generateAssets().catch(console.error);