const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const ARTICLES_DIR = path.join(ROOT, 'articles');

let changed = 0, skipped = 0;
const files = fs.readdirSync(ARTICLES_DIR).filter(f => f.endsWith('.html') && f !== 'manifest.html');

for (const f of files) {
  const fp = path.join(ARTICLES_DIR, f);
  const c = fs.readFileSync(fp, 'utf8');
  if (c.includes('data.js')) { skipped++; continue; }
  const c2 = c.replace(
    '  <script src="../assets/js/common.js"></script>',
    '  <script src="../assets/js/data.js"></script>\n  <script src="../assets/js/common.js"></script>'
  );
  if (c2 === c) { console.log(`  ⚠ ${f} 没匹配 common.js 模式,跳过`); skipped++; continue; }
  fs.writeFileSync(fp, c2, 'utf8');
  changed++;
}

console.log(`✓ 改完 ${changed} 个文件,跳过 ${skipped}`);
