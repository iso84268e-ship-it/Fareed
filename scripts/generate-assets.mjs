import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const masterIconPath = path.join(root, 'resources/icon-master.png');
const outImagesDir = path.join(root, 'public/assets/images');
const resourcesDir = path.join(root, 'resources');

fs.mkdirSync(outImagesDir, { recursive: true });
fs.mkdirSync(resourcesDir, { recursive: true });

function run(cmd, args) {
  execFileSync(cmd, args, { stdio: 'inherit' });
}

if (!fs.existsSync(masterIconPath)) {
  throw new Error('resources/icon-master.png not found. Render public/icon.svg to resources/icon-master.png first.');
}

// 1. Derive all exact-dimension PNG / ICO icons from 1024x1024 master PNG
run('convert', [masterIconPath, '-strip', '-resize', '512x512', path.join(root, 'public/pwa-512x512.png')]);
run('convert', [masterIconPath, '-strip', '-resize', '192x192', path.join(root, 'public/pwa-192x192.png')]);
run('convert', [masterIconPath, '-strip', '-resize', '410x410', '-background', '#8D3C23', '-gravity', 'center', '-extent', '512x512', path.join(root, 'public/pwa-maskable-512x512.png')]);
run('convert', [masterIconPath, '-strip', '-resize', '180x180', '-background', '#8D3C23', '-alpha', 'remove', path.join(root, 'public/apple-touch-icon.png')]);
run('convert', [masterIconPath, '-strip', '-resize', '1024x1024', path.join(resourcesDir, 'icon.png')]);
run('convert', [masterIconPath, '-strip', '-define', 'icon:auto-resize=48,32,16', path.join(root, 'public/favicon.ico')]);

// 2. Optimize Fareed Hussein portrait into responsive WebP / AVIF / JPG crops
const portraitSource = path.join(root, 'public/reciter_avatar.jpg');
if (fs.existsSync(portraitSource)) {
  for (const size of [256, 512, 1024]) {
    const base = path.join(outImagesDir, `reciter-portrait-${size}`);
    run('convert', [portraitSource, '-auto-orient', '-strip', '-resize', `${size}x${size}^`, '-gravity', 'north', '-extent', `${size}x${size}`, '-quality', '84', `${base}.webp`]);
    run('convert', [portraitSource, '-auto-orient', '-strip', '-resize', `${size}x${size}^`, '-gravity', 'north', '-extent', `${size}x${size}`, '-quality', '66', `${base}.avif`]);
    if (size === 512) {
      run('convert', [portraitSource, '-auto-orient', '-strip', '-resize', `${size}x${size}^`, '-gravity', 'north', '-extent', `${size}x${size}`, '-quality', '84', `${base}.jpg`]);
    }
  }
}

// 3. Optimize manuscript sketch background into WebP / AVIF
const sketchSource = path.join(root, 'public/reciter_sketch_bg.jpg');
if (fs.existsSync(sketchSource)) {
  run('convert', [sketchSource, '-auto-orient', '-strip', '-resize', '768x1376>', '-quality', '76', path.join(outImagesDir, 'reciter-sketch.webp')]);
  run('convert', [sketchSource, '-auto-orient', '-strip', '-resize', '768x1376>', '-quality', '58', path.join(outImagesDir, 'reciter-sketch.avif')]);
}

console.log('Generated crisp PNG/ICO icons and multi-format reciter portraits.');
