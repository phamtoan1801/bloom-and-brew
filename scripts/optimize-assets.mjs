/**
 * Asset Optimization Pipeline for Bloom & Brew 3D
 * Converts raw .glb files from assets-raw/models into compressed Draco + WebP/resized .glb files in public/models.
 *
 * Usage:
 *   npx @gltf-transform/cli optimize assets-raw/models/<name>.glb public/models/<name>.glb \
 *     --compress draco --texture-compress webp --texture-size 1024
 *
 * Run via: npm run optimize:assets
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const RAW_DIR = path.resolve('assets-raw/models');
const OUT_DIR = path.resolve('public/models');

if (!fs.existsSync(RAW_DIR)) {
  console.log('[optimize-assets] Thư mục assets-raw/models chưa có file .glb nào. Bỏ qua.');
  console.log('[optimize-assets] Đặt file .glb xuất từ Blender vào assets-raw/models/ rồi chạy lại lệnh này.');
  process.exit(0);
}

fs.mkdirSync(OUT_DIR, { recursive: true });

const files = fs.readdirSync(RAW_DIR).filter((f) => f.toLowerCase().endsWith('.glb'));
if (files.length === 0) {
  console.log('[optimize-assets] Không tìm thấy file .glb nào trong assets-raw/models/.');
  process.exit(0);
}

for (const file of files) {
  const input = path.join(RAW_DIR, file);
  const output = path.join(OUT_DIR, file);
  const beforeKb = (fs.statSync(input).size / 1024).toFixed(1);
  console.log(`[optimize-assets] Đang nén ${file} (${beforeKb} KB)...`);

  execFileSync(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    [
      '-y',
      '@gltf-transform/cli',
      'optimize',
      input,
      output,
      '--compress',
      'draco',
      '--texture-compress',
      'webp',
      '--texture-size',
      '1024',
    ],
    { stdio: 'inherit' },
  );

  const afterKb = (fs.statSync(output).size / 1024).toFixed(1);
  console.log(`[optimize-assets] Xong ${file}: ${beforeKb} KB -> ${afterKb} KB`);
}
