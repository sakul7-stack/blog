import fs from 'node:fs';
import { marked } from 'marked';
const site = JSON.parse(fs.readFileSync('site.json', 'utf8'));
const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const page = (title, desc, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Literata:wght@400;800&display=swap">
<link rel="stylesheet" href="/style.css">
<link rel="icon" href="/media/favicon.svg" type="image/svg+xml">
<link rel="alternate" type="application/rss+xml" href="/feed.xml"></head><body>
<header><div class="wrap"><a href="/">${esc(site.title)}</a><p>${esc(site.tagline)}</p></div></header>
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
  fs.writeFileSync(`dist/posts/${p.slug}/index.html`, page(`${p.title} | ${site.title}`, p.summary ?? '',
    `<article><h1>${esc(p.title)}</h1><time datetime="${p.date}">${date(p.date)}</time> <time>, ${mins(p)} min read</time>${marked.parse(p.body)}</article><nav class="pager">${link(posts[i + 1], 'Previous')}${link(posts[i - 1], 'Next')}</nav><p><a href="/">All posts</a></p>`));
}
fs.writeFileSync('dist/index.html', page(site.title, site.tagline, `<input id="q" type="search" placeholder="Search posts" aria-label="Search posts">` + posts.map(p =>
  `<div class="item"><h2><a href="/posts/${p.slug}/">${esc(p.title)}</a></h2><p>${esc(p.summary ?? '')}</p><time datetime="${p.date}">${date(p.date)}</time></div>`).join('') + `<p id="none" hidden>No posts match. Try another word.</p><script>
q.oninput = () => { let n = 0; document.querySelectorAll('.item').forEach(el => { el.hidden = !el.textContent.toLowerCase().includes(q.value.toLowerCase()); if (!el.hidden) n++; }); none.hidden = n > 0; };
</script>`));
fs.writeFileSync('dist/404.html', page('Page not found', '', '<h1>Page not found</h1><p><a href="/">See all posts</a></p>'));
const full = p => `${site.url}/posts/${p.slug}/`;
fs.writeFileSync('dist/feed.xml', `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(site.title)}</title><link>${site.url}/</link><description>${esc(site.tagline)}</description>${posts.map(p => `<item><title>${esc(p.title)}</title><link>${full(p)}</link><guid>${full(p)}</guid><pubDate>${new Date(p.date).toUTCString()}</pubDate><description>${esc(p.summary ?? '')}</description></item>`).join('')}</channel></rss>`);
fs.writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[site.url + '/', ...posts.map(full)].map(u => `<url><loc>${u}</loc></url>`).join('')}</urlset>`);
