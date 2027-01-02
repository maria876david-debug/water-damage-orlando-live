import { execSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync, statSync, existsSync, mkdirSync } from 'node:fs';
import sharp from 'sharp';
mkdirSync('assets', { recursive: true });
if (!existsSync('assets/input.css')) writeFileSync('assets/input.css', '@import "tailwindcss";\n');
execSync('npx tailwindcss -i assets/input.css -o assets/tailwind.css --minify', { stdio: 'inherit' });
const widths = [360, 480, 768, 1200];
const quality = { 360: 38, 480: 40, 768: 44, 1200: 50 };
async function variants(src) {
  const file = '.' + src;
  if (!existsSync(file)) return null;
  const base = src.replace(/\.(webp|jpe?g|png)$/i, '');
  for (const w of widths) {
    try { await sharp(file).resize({ width: w, withoutEnlargement: true }).webp({ quality: quality[w] }).toFile('.' + base + '-' + w + '.webp'); } catch {}
  }
  return base;
}
const indexHtml = existsSync('index.html') ? readFileSync('index.html', 'utf8') : '';
const slideTags = [...indexHtml.matchAll(/<img[^>]*class="[^"]*hero-slide[^"]*"[^>]*>/g)].map(m => m[0]);
const slideSrcs = [...new Set(slideTags.map(t => (t.match(/src="([^"]+)"/) || [])[1]).filter(s => s && s.startsWith('/')))];
const slideBase = {};
for (const s of slideSrcs) { const b = await variants(s); if (b) slideBase[s] = b; }
const firstSlide = slideSrcs[0];
for (const logo of ['logo-dark.png', 'logo-white.png']) {
  if (existsSync(logo)) { try { await sharp(logo).resize({ width: 640, withoutEnlargement: true }).webp({ quality: 82 }).toFile(logo.replace('.png', '-640.webp')); } catch {} }
}
const skip = new Set(['node_modules', '.git', '.vercel', 'scripts']);
function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (skip.has(e.name)) continue;
    const p = dir + '/' + e.name;
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.html')) {
      const before = readFileSync(p, 'utf8');
      let html = before.replace(/#FF6B35/gi, '#C2410C').replace(/#00A8E8/gi, '#0369A1').replace(/text-slate-400/g, 'text-slate-600').replace(/text-gray-400/g, 'text-gray-600').replace(/text-slate-500/g, 'text-slate-600').replace(/text-gray-500/g, 'text-gray-600');
      html = html.replace(/<script[^>]*@tailwindcss\/browser[^>]*><\/script>/g, '<link rel="stylesheet" href="/assets/tailwind.css">');
      html = html.replace(/background-image:\s*url\('[^']*hero[^']*'\)\s*;?/gi, '');
      html = html.replace(/<link href="(https:\/\/fonts\.googleapis\.com\/css2\?[^"]+)" rel="stylesheet">/g, (m, href) => { const h = href.replace('IBM+Plex+Mono:wght@500;600;700', 'IBM+Plex+Mono:wght@500;600').replace(/Inter:ital,wght@[^&]+/, 'Inter:ital,wght@0,400;0,600;0,700;0,800;1,400'); return '<link rel="preload" as="style" href="' + h + '" onload="this.onload=null;this.rel=\'stylesheet\'"><noscript><link href="' + h + '" rel="stylesheet"></noscript>'; });
      html = html.replace(/src="\/logo-(dark|white)\.png"/g, 'src="/logo-$1-640.webp"');
      if (p.endsWith('/index.html') && firstSlide && slideBase[firstSlide]) {
        html = html.replace(/<img [^>]*>/g, tag => {
          if (!tag.includes('hero-slide') || tag.includes('srcset=')) return tag;
          const src = (tag.match(/src="([^"]+)"/) || [])[1];
          const base = slideBase[src];
          if (!base) return tag;
          const srcset = widths.map(w => base + '-' + w + '.webp ' + w + 'w').join(', ');
          const prio = src === firstSlide ? ' fetchpriority="high"' : ' loading="lazy" fetchpriority="low"';
          return tag.replace(/\s*\/?>$/, ' srcset="' + srcset + '" sizes="(max-width:768px) 60vw, 100vw"' + prio + '>');
        });
        if (!html.includes('rel="preload" as="image"')) {
          const base = slideBase[firstSlide];
          const srcset = widths.map(w => base + '-' + w + '.webp ' + w + 'w').join(', ');
          html = html.replace('</head>', '<link rel="preload" as="image" href="' + base + '-768.webp" imagesrcset="' + srcset + '" imagesizes="(max-width:768px) 60vw, 100vw" fetchpriority="high"></head>');
        }
      }
      if (!html.includes('data-a11y-targets')) {
        html = html.replace('</head>', '<style data-a11y-targets>a,button{position:relative}footer a{display:inline-block;padding:6px 4px}button[aria-label^="slide "],button[aria-label^="Go to slide"]{width:32px!important;height:32px!important;background:transparent!important}button[aria-label^="slide "]::after,button[aria-label^="Go to slide"]::after{content:"";position:absolute;left:50%;top:50%;width:10px;height:10px;border-radius:9999px;background:rgba(255,255,255,.7);transform:translate(-50%,-50%)}.text-slate-400,.text-gray-400{color:#475569!important}.text-slate-500,.text-gray-500{color:#475569!important}</style></head>');
      }
      html = html.replace(/<script [^>]*>/g, tag => {
        if (!tag.includes('src=') || /\b(defer|async)\b/.test(tag)) return tag;
        const type = (tag.match(/type="([^"]+)"/) || [])[1];
        if (type && type !== 'text/javascript') return tag;
        return tag.replace('<script ', '<script defer ');
      });
      html = html.replace(/<iframe [^>]*>/g, tag => tag.includes('title=') ? tag : tag.replace('<iframe ', '<iframe title="Embedded content" loading="lazy" '));
      html = html.replace(/<img (?![^>]*(loading=|fetchpriority=|hero-slide))/g, '<img loading="lazy" decoding="async" ');
      const embed = (html.match(/leads\.leadsmartinc\.com\/js\/embed\/embed\.js\?[^"' ]+/) || [])[0]; if (embed) { html = html.replace(/<script[^>]*>var po_host[\s\S]*?<\/script>/, ''); html = html.replace(/<iframe ([^>]*?)src="https?:\/\/(leads\.leadsmartinc\.com[^"]+)"/g, '<iframe $1data-src="https://$2"'); html = html.replace('</body>', '<script>(()=>{const f=document.querySelector(\'iframe[data-src*=leadsmartinc]\');if(!f)return;let d=false;const load=()=>{if(d)return;d=true;f.src=f.dataset.src;const s=document.createElement(\'script\');s.src=\'https://' + embed + '\';document.body.appendChild(s)};if(\'IntersectionObserver\' in window){const o=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){o.disconnect();load()}});o.observe(f)}setTimeout(load,4000);addEventListener(\'pointerdown\',load,{once:true})})()<\/script></body>'); } if (p.endsWith('/index.html')) { const css = readFileSync('assets/tailwind.css', 'utf8'); html = html.replace('<link rel="stylesheet" href="/assets/tailwind.css">', '<style>' + css + '</style>'); } if (html !== before) writeFileSync(p, html);
    }
  }
}
walk('.');
console.log('html transforms applied');
const imgFiles = readdirSync('.', { recursive: true }).map(String).filter(f => /\.(webp|jpe?g|png)$/i.test(f) && !f.includes('node_modules') && !/-\d+\.webp$/i.test(f) && !/logo-(dark|white)/i.test(f));
for (const f of imgFiles) {
  try {
    const size = statSync(f).size;
    if (size < 30000) continue;
    let pipe = sharp(f).resize({ width: 1200, withoutEnlargement: true });
    if (/\.webp$/i.test(f)) pipe = pipe.webp({ quality: 50 });
    else if (/\.png$/i.test(f)) pipe = pipe.png({ compressionLevel: 9, palette: true });
    else pipe = pipe.jpeg({ quality: 55, mozjpeg: true });
    const b = await pipe.toBuffer();
    if (b.length < size) writeFileSync(f, b);
  } catch {}
}
console.log('images compressed');
