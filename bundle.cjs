// Build an offline HTML file with no external requests. Run with node bundle.cjs.
const fs = require('node:fs');
const path = require('node:path');
const read = (name) => fs.readFileSync(path.join(__dirname, name), 'utf8').replace(/\r\n/g, '\n');
const png = (file) => fs.readFileSync(path.join(__dirname, file)).toString('base64');
// Large data URLs can invalidate CSS custom properties. Give shared images
// a short, document-local URL while keeping the HTML fully offline.
const shared = {};
const css = ['style.css', 'comic.css', 'master.css'].map(read).join('\n')
  .replace(/(--[\w-]+):\s*url\(['"]?(assets\/\w+\.png)['"]?\);/g, (_, name, file) => {
    shared[name] = png(file);
    return '';
  })
  .replace(/url\(['"]?(assets\/\w+\.png)['"]?\)/g, (_, file) => 'url(data:image/png;base64,' + png(file) + ')');
function installImages(images) {
  for (const [name, data] of Object.entries(images)) {
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }));
    document.documentElement.style.setProperty(name, 'url(' + url + ')');
  }
}
const setup = '<script>(' + installImages.toString() + ')(' + JSON.stringify(shared) + ')</script>';
const sheet = read('assets/font.css') + '\n' + css.replace(/^[ \t]+$/gm, '');
const html = read('index.html')
  .replace(/<link[^>]*>/g, '')
  .replace(
    '</head>',
    () => setup + '<style>' + sheet + '</style>\n<!--\n' + read('assets/OFL.txt') + '\n-->\n</head>',
  )
  .replace(/<script src="(\w+\.js)"><\/script>/g, (_, file) => {
    let code = read(file);
    if (file === 'signatureArt.js' || file === 'motion.js' || file === 'battleView.js' || file === 'spiritBattle.js')
      code = code.replace(/assets\/[\w-]+\.png/g, (image) => 'data:image/png;base64,' + png(image));
    return '<script>\n' + code + '\n</script>';
  });
fs.writeFileSync(path.join(__dirname, 'NinjaWars.html'), html);
