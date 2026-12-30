// Adds the home-screen (PWA) bits to the web build and a 404 page for GitHub Pages.
const fs = require('fs'), path = require('path');
const dist = path.join(__dirname, '..', 'dist');
const base = (require('../app.json').expo.experiments || {}).baseUrl || '';
const manifest = {
  name: '2027', short_name: '2027', start_url: base + '/', scope: base + '/', display: 'standalone',
  background_color: '#00463c', theme_color: '#00463c',
  icons: [192, 512].map(s => ({ src: `${base}/icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png' })),
};
fs.writeFileSync(path.join(dist, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2));
const file = path.join(dist, 'index.html');
let html = fs.readFileSync(file, 'utf8');
const head = `<link rel="manifest" href="${base}/manifest.webmanifest"><link rel="apple-touch-icon" href="${base}/icon-192.png">` +
  `<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="theme-color" content="#00463c">`;
if (!html.includes('manifest.webmanifest')) html = html.replace('</head>', head + '</head>');
fs.writeFileSync(file, html);
fs.copyFileSync(file, path.join(dist, '404.html'));
fs.writeFileSync(path.join(dist, '.nojekyll'), '');
console.log('PWA files added');
