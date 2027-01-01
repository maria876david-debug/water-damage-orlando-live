import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
execFileSync('./node_modules/.bin/tailwindcss', ['-i', 'src/tailwind.css', '-o', 'assets/tailwind.css', '--minify'], { stdio: 'inherit' });
const hero = 'images/hero-optimized.webp';
if (existsSync(hero)) {
  for (const w of [360, 480, 768, 1200]) {
    await sharp(hero).resize({ width: w, withoutEnlargement: true }).webp({ quality: 30, effort: 6 }).toFile(`images/hero-optimized-${w}.webp`);
  }
}
for (const d of ['images','assets/images','public/images']) { if (existsSync(d)) { for (const f of readdirSync(d)) { const p = join(d, f); if (/\.(webp|jpe?g|png)$/i.test(f) && !f.includes('hero-optimized-')) { try { const tmp = p + '.tmp'; const s = sharp(p).resize({ width: 900, withoutEnlargement: true }); if (/\.webp$/i.test(f)) await s.webp({ quality: 35, effort: 6 }).toFile(tmp); else if (/\.png$/i.test(f)) await s.png({ quality: 60, compressionLevel: 9, palette: true }).toFile(tmp); else await s.jpeg({ quality: 45, mozjpeg: true }).toFile(tmp); const { renameSync } = await import('node:fs'); renameSync(tmp, p); } catch {} } } } } const skip = new Set(['node_modules', '.git']);
const skip = new Set(['node_modules', '.git']); function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (skip.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name.endsWith('.html')) {
      let html = readFileSync(p, 'utf8');
      const before = html;
      html = html.replace(/<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/@tailwindcss\/browser@4"><\/script>/g, '<link rel="stylesheet" href="/assets/tailwind.css">');
      html = html.replace(/family=Inter:wght@400;500;600;700;800/g, 'family=Inter:wght@400;600;700;800');
      html = html.replace(/family=Oswald:wght@400;500;600;700/g, 'family=Oswald:wght@500;600;700');
      html = html.replace(/family=Barlow\+Condensed:wght@400;500;600;700/g, 'family=Barlow+Condensed:wght@500;600;700');
      html = html.replace(/#FF6B35/gi, '#C2410C').replace(/#00A8E8/gi, '#0369A1').replace(/text-slate-400/g, 'text-slate-600').replace(/text-gray-400/g, 'text-gray-600').replace(/text-white\/60/g, 'text-white/85').replace(/text-white\/70/g, 'text-white/90').replace(/text-slate-500/g, 'text-slate-600');
      html = html.replace(/<iframe(?![^>]*\stitle=)/gi, '<iframe title="Embedded content"');
      html = html.replace(/src="\/images\/hero-optimized\.webp"/g, 'src="/images/hero-optimized-768.webp" srcset="/images/hero-optimized-360.webp 360w, /images/hero-optimized-480.webp 480w, /images/hero-optimized-768.webp 768w, /images/hero-optimized-1200.webp 1200w" sizes="(max-width:768px) 60vw, 100vw" fetchpriority="high"');
      if (!html.includes('data-a11y-targets')) {
        html = html.replace('</head>', '<style data-a11y-targets>a,button{position:relative}footer a{display:inline-block;padding:6px 4px}button[aria-label*="slide" i],button[aria-label*="dot" i]{min-width:24px;min-height:24px}.text-secondary,.text-accent{color:#9A3412!important}.bg-secondary{background-color:#9A3412!important}.text-slate-400,.text-gray-400,.text-slate-500,.text-gray-500{color:#475569!important}footer,.text-white\/60,.text-white\/70{color:#E2E8F0!important}</style></head>');
      }
      if (p.endsWith('index.html') && html.includes('hero-optimized') && !html.includes('rel="preload" as="image"')) {
        html = html.replace('</head>', '<link rel="preload" as="image" href="/images/hero-optimized-768.webp" imagesrcset="/images/hero-optimized-360.webp 360w, /images/hero-optimized-480.webp 480w, /images/hero-optimized-768.webp 768w, /images/hero-optimized-1200.webp 1200w" imagesizes="(max-width:768px) 60vw, 100vw" fetchpriority="high">\n</head>');
      }
      html = html.replace(/<script (?![^>]*\b(defer|async|type=))/gi, '<script defer ').replace(/<img (?![^>]*(loading=|hero-optimized))/gi, '<img loading="lazy" decoding="async" '); if (html !== before) writeFileSync(p, html);
    }
  }
}
walk('.');
console.log('Tailwind compiled; a11y and hero transforms applied');
