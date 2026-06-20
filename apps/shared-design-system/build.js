const fs = require('fs');
if (!fs.existsSync('dist')) {
  fs.mkdirSync('dist');
}
fs.writeFileSync('dist/index.js', 'console.log("design system");');
console.log('Design system built successfully.');
