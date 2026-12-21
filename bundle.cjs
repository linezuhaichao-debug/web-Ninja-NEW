// Build an offline HTML file with no external requests. Run with node bundle.cjs.
const fs = require('node:fs');
const path = require('node:path');
const read = (name) => fs.readFileSync(path.join(__dirname, name), 'utf8').replace(/\r\n/g, '\n');
const encode = (file) => fs.readFileSync(path.join(__dirname, file)).toString('base64');
// Large data URLs can invalidate CSS custom properties. Give shared images
// a short, document-local URL while keeping the HTML fully offline.
const shared = {};
const index = require('./tools/embed-icons.cjs')(read('index.html'));
const styles = Array.from(index.matchAll(/<link rel="stylesheet" href="([^"]+)"/g), m => m[1]);
const uiDir = 'assets/ui/';
const numberDir = 'design/ui-review/10-match/Fonts/';
// CSS 和动态生成的 img / SVG image 共用同一个 Blob，避免把大图重复写进单文件。
const images = Object.fromEntries(fs.readdirSync(path.join(__dirname, uiDir))
  .filter(file => file.endsWith('.webp')).sort()
  .map(file => [path.basename(file, '.webp'), encode(uiDir + file)]));
const css = styles.map(read).join('\n')
  .replace(/url\(\.\.\/assets\/ui\/([\w.]+)\.webp\)/g, (_, id) => {
    if (!images[id]) throw Error('缺少界面切图 ' + id);
    return 'var(--ui-' + id.replaceAll('.', '-') + ')';
  })
  .replace(/url\(\.\.\/(design\/[^)]+\.ttf)\)/g, (_, file) => 'url(data:font/ttf;base64,' + encode(file) + ')')
  .replace(/(--[\w-]+):\s*url\(['"]?(assets\/\w+\.png)['"]?\);/g, (_, name, file) => {
    shared[name] = encode(file);
    return '';
  })
  .replace(/url\(['"]?(assets\/\w+\.png)['"]?\)/g, (_, file) => 'url(data:image/png;base64,' + encode(file) + ')');
function installImages(atlases, pieces) {
  function register(name, data, type) {
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([bytes], { type }));
    document.documentElement.style.setProperty(name, 'url(' + url + ')');
    return url;
  }
  for (const [name, data] of Object.entries(atlases)) register(name, data, 'image/png');
  window.moonriseImages = {};
  for (const [id, data] of Object.entries(pieces)) {
    window.moonriseImages[id] = register('--ui-' + id.replaceAll('.', '-'), data, 'image/webp');
  }
}
const setup = '<script>(' + installImages.toString() + ')(' + JSON.stringify(shared) + ',' + JSON.stringify(images) + ')</script>';
const sheet = css.replace(/^[ \t]+$/gm, '');
const html = index
  .replace(/^[ \t]*<link rel="stylesheet"[^>]*>[ \t]*\n/gm, '')
  .replace(
    '</head>',
    () => setup + '<style>' + sheet + '</style>\n<!--\n' + read('assets/OFL.txt') + '\n' + read(numberDir + 'OFL.txt') + '\n-->\n</head>',
  )
  .replace(/<script src="([\w/-]+\.js)"><\/script>/g, (_, file) => {
    let code = read(file);
    if (file === 'motion.js' || file === 'battleView.js' || file === 'spiritBattle.js')
      code = code.replace(/assets\/[\w-]+\.png/g, (image) => 'data:image/png;base64,' + encode(image));
    if (['sakuraArt.js', 'clanScene.js', 'lotusArt.js', 'emberRain.js', 'spirits/inariShow.js', 'spirits/inariFire.js', 'spirits/elements.js', 'battleView.js'].includes(file))
      code = code.replace(/assets\/(?:lotus|ember|clan|sakura|inari|contract)-[a-z]+\.webp/g, (image) => 'data:image/webp;base64,' + encode(image));
    return '<script>\n' + code + '\n</script>';
  });
// 保留旧路径，避免在按文件隔离存储的浏览器中丢失原有进度。
for (const name of ['转个忍者.html', 'NinjaWars.html']) {
  fs.writeFileSync(path.join(__dirname, name), html);
}
