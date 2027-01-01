// Compile Tailwind at build time and swap the render-blocking browser CDN
// for a static stylesheet on every page. Design/classes are unchanged.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

execFileSync('./node_modules/.bin/tailwindcss', ['-i', 'src/tailwind.css', '-o', 'assets/tailwind.css', '--minify'], { stdio: 'inherit' });

const skip = new Set(['node_modules', '.git']);
function walk(dir) {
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
      if (p.endsWith('index.html') && html.includes('/images/hero-optimized.webp') && !html.includes('rel="preload" as="image"')) {
        html = html.replace('</head>', '<link rel="preload" as="image" href="/images/hero-optimized.webp" fetchpriority="high">\n</head>');
      }
      if (html !== before) writeFileSync(p, html);
    }
  }
}
walk('.');
console.log('Tailwind compiled to assets/tailwind.css');
