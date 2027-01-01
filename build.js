import fs from 'node:fs';
import { marked } from 'marked';
const site = JSON.parse(fs.readFileSync('site.json', 'utf8'));
const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const flagCols = ['#2456c8','#fffdf5','#c8102e','#1e8c4f','#f2b705'];
const flags = Array.from({length: 22}, (_, i) => {
  const t = (i + .5) / 22, x = t * 1200;
  const y = (1 - t) ** 2 * 10 + 2 * (1 - t) * t * 62 + t ** 2 * 10;
  const ang = Math.atan((62 - 10) * (1 - 2 * t) * 2 / 1200) * 180 / Math.PI;
  return `<rect x="${x - 19}" y="${y}" width="38" height="42" fill="${flagCols[i % 5]}" stroke="#3a2c1c" stroke-width="1.5" transform="rotate(${ang} ${x} ${y})"/>`;
}).join('');
const page = (title, desc, body, path = '/', type = 'website', image = '', jsonld = '') => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="author" content="${esc(site.author)}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${site.url}${path}">
<meta property="og:type" content="${type}">
<meta property="og:url" content="${site.url}${path}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:site_name" content="${esc(site.title)}">
${image ? `<meta property="og:image" content="${esc(image)}">\n` : ''}<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
${image ? `<meta name="twitter:image" content="${esc(image)}">\n` : ''}${jsonld ? `<script type="application/ld+json">${jsonld}</script>\n` : ''}<link rel="sitemap" type="application/xml" href="/sitemap.xml">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Literata:wght@400;800&family=Kalam:wght@400;700&display=swap">
<link rel="stylesheet" href="/style.css">
<link rel="icon" href="/media/favicon.svg" type="image/svg+xml">
<link rel="alternate" type="application/rss+xml" href="/feed.xml"></head><body>
<header><svg class="flags" viewBox="0 0 1200 92" preserveAspectRatio="none" aria-hidden="true"><path d="M0,10 Q600,62 1200,10" fill="none" stroke="#3a2c1c" stroke-width="2.5"/>${flags}</svg><div class="wrap bar"><div><a href="/">${esc(site.title)}</a><p>${esc(site.tagline)}</p></div><span class="namaste">नमस्ते</span></div><svg class="dhaka" aria-hidden="true"><defs><pattern id="dhaka" width="48" height="28" patternUnits="userSpaceOnUse"><rect width="48" height="28" fill="#9d0d2a"/><polygon points="24,4 42,14 24,24 6,14" fill="#f3e9cf" stroke="#171717" stroke-width="2"/><polygon points="24,9 34,14 24,19 14,14" fill="#171717"/><polygon points="24,11.5 31,14 24,16.5 17,14" fill="#c8102e"/></pattern></defs><rect width="100%" height="100%" fill="url(#dhaka)"/></svg></header>
<main class="wrap">${body}</main><footer class="wrap">© ${new Date().getFullYear()} <a href="https://kushal-kc.com.np/">${esc(site.author)}</a></footer><script>document.querySelectorAll('pre').forEach(p=>{const b=document.createElement('button');b.type='button';b.className='copy';b.textContent='⧉';b.title='Copy code';b.setAttribute('aria-label','Copy code');b.onclick=async()=>{try{await navigator.clipboard.writeText(p.querySelector('code')?.innerText??p.innerText);b.textContent='✓';}catch{b.textContent='✕';}setTimeout(()=>b.textContent='⧉',2000);};p.appendChild(b);});</script></body></html>`;
const date = d => new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});

fs.rmSync('dist', { recursive: true, force: true });
fs.mkdirSync('dist/posts', { recursive: true });
fs.copyFileSync('style.css', 'dist/style.css');
if (fs.existsSync('media')) fs.cpSync('media', 'dist/media', { recursive: true });
const posts = fs.readdirSync('posts').filter(f => f.endsWith('.md')).sort().reverse().map(file => {
  const raw = fs.readFileSync(`posts/${file}`, 'utf8').replace(/\r\n/g, '\n');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error(`${file}: add a --- title --- block at the top`);
  const meta = Object.fromEntries(m[1].split('\n').filter(l => l.includes(':'))
    .map(l => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim().replace(/^"(.*)"$/, '$1')]));
  return { ...meta, body: m[2].replace(/^\s*#\s+[^\n]*\n+/, ''), date: file.slice(0, 10), slug: file.slice(11, -3) };
});
const mins = p => Math.max(1, Math.ceil(p.body.split(/\s+/).length / 200));
const link = (p, label) => p ? `<a href="/posts/${p.slug}/">${label}: ${esc(p.title)}</a>` : '<span></span>';
for (const [i, p] of posts.entries()) {
  fs.mkdirSync(`dist/posts/${p.slug}`);
  const img = p.body.match(/\((\/media\/[^)\s]+)\)/)?.[1];
  const imgUrl = img ? `${site.url}${img}` : '';
  const ld = JSON.stringify({ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.summary ?? '', datePublished: p.date, author: { '@type': 'Person', name: site.author, url: 'https://kushal-kc.com.np/' }, mainEntityOfPage: `${site.url}/posts/${p.slug}/`, ...(imgUrl ? { image: imgUrl } : {}) });
  fs.writeFileSync(`dist/posts/${p.slug}/index.html`, page(`${p.title} | ${site.title}`, p.summary ?? '',
    `<article><h1>${esc(p.title)}</h1><time datetime="${p.date}">${date(p.date)}</time> <time>, ${mins(p)} min read</time>${marked.parse(p.body)}</article><nav class="pager">${link(posts[i + 1], 'Previous')}${link(posts[i - 1], 'Next')}</nav><p><a href="/">All posts</a></p>`, `/posts/${p.slug}/`, 'article', imgUrl, ld));
}
const homeLd = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Person', name: site.author, alternateName: 'Kushal KC', url: 'https://kushal-kc.com.np/', jobTitle: 'Computer Engineering Student', affiliation: { '@type': 'CollegeOrUniversity', name: 'Pulchowk Campus, Institute of Engineering, Tribhuvan University' }, sameAs: ['https://kushal-kc.com.np/', 'https://github.com/sakul7-stack', 'https://x.com/sakulkc', 'https://plane.kushal-kc.com.np/', 'https://sonde.kushal-kc.com.np/'] });
fs.writeFileSync('dist/index.html', page(site.title, site.tagline, `<p>Notes by <a href="https://kushal-kc.com.np/">Kushal K.C.</a> (Kushal KC), a Computer Engineering student at Pulchowk Campus, Nepal — on ADS-B and radiosonde tracking (<a href="https://plane.kushal-kc.com.np/">plane.kushal-kc.com.np</a>), SDR radio, homelab and embedded Linux. More: <a href="https://github.com/sakul7-stack">GitHub</a>.</p><input id="q" type="search" placeholder="Search posts" aria-label="Search posts">` + posts.map(p =>
  `<div class="item"><h2><a href="/posts/${p.slug}/">${esc(p.title)}</a></h2><p>${esc(p.summary ?? '')}</p><time datetime="${p.date}">${date(p.date)}</time></div>`).join('') + `<p id="none" hidden>No posts match. Try another word.</p><script>
q.oninput = () => { let n = 0; document.querySelectorAll('.item').forEach(el => { el.hidden = !el.textContent.toLowerCase().includes(q.value.toLowerCase()); if (!el.hidden) n++; }); none.hidden = n > 0; };
</script>`, '/', 'website', '', homeLd));
fs.writeFileSync('dist/404.html', page('Page not found', '', '<h1>Page not found</h1><p><a href="/">See all posts</a></p>'));
const full = p => `${site.url}/posts/${p.slug}/`;
fs.writeFileSync('dist/feed.xml', `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(site.title)}</title><link>${site.url}/</link><description>${esc(site.tagline)}</description>${posts.map(p => `<item><title>${esc(p.title)}</title><link>${full(p)}</link><guid>${full(p)}</guid><pubDate>${new Date(p.date).toUTCString()}</pubDate><description>${esc(p.summary ?? '')}</description></item>`).join('')}</channel></rss>`);
fs.writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[site.url + '/', ...posts.map(full)].map(u => `<url><loc>${u}</loc></url>`).join('')}</urlset>`);
