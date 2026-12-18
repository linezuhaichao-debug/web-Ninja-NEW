// Build an offline HTML file with no external requests. Run with node bundle.cjs.
const fs = require('node:fs');
const path = require('node:path');
const read = (name) => fs.readFileSync(path.join(__dirname, name), 'utf8');
const css = read('style.css').replace(/url\(['"]?(assets\/\w+\.png)['"]?\)/g, (_, file) => {
  const data = fs.readFileSync(path.join(__dirname, file)).toString('base64');
  return 'url(data:image/png;base64,' + data + ')';
});
const sheet = read('assets/font.css') + '\n' + css;
const html = read('index.html')
  .replace(/<link[^>]*>/g, '')
  .replace(
    '</head>',
    () => '<style>' + sheet + '</style>\n<!--\n' + read('assets/OFL.txt') + '\n-->\n</head>',
  )
  .replace(/<script src="(\w+\.js)"><\/script>/g, (_, file) => {
    let code = read(file);
    if (file === 'motion.js' || file === 'battleView.js')
      code = code.replace(
        /assets\/\w+\.png/g,
        (image) => 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, image)).toString('base64'),
      );
    return '<script>\n' + code + '\n</script>';
  });
fs.writeFileSync(path.join(__dirname, 'NinjaWars.html'), html);
