const fs = require('fs');
const PNG = require('pngjs').PNG;

const srcBuf = fs.readFileSync('public/assets/sprites/xusheng_normal.png');
const src = PNG.sync.read(srcBuf);
const W = src.width, H = src.height;

function createEmpty() {
  const png = new PNG({ width: W, height: H });
  for (let i = 0; i < png.data.length; i++) png.data[i] = 0;
  return png;
}

function getPixel(s, x, y) {
  if (x < 0 || x >= W || y < 0 || y >= H) return { r: 0, g: 0, b: 0, a: 0 };
  const idx = (y * W + x) * 4;
  return { r: s.data[idx], g: s.data[idx+1], b: s.data[idx+2], a: s.data[idx+3] };
}

function setPixel(png, x, y, r, g, b, a) {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const idx = (y * W + x) * 4;
  png.data[idx] = r; png.data[idx+1] = g; png.data[idx+2] = b; png.data[idx+3] = a;
}

// 分析每行非透明像素水平范围
const rowMinX = new Array(H).fill(W);
const rowMaxX = new Array(H).fill(0);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const idx = (y * W + x) * 4;
    if (src.data[idx+3] > 0) {
      if (x < rowMinX[y]) rowMinX[y] = x;
      if (x > rowMaxX[y]) rowMaxX[y] = x;
    }
  }
}

// 找腰部位置：身体宽度变化最大的地方
let waistY = 42; // default
let maxWidthChange = 0;
for (let y = 30; y < 55; y++) {
  const w = rowMaxX[y] - rowMinX[y];
  const wPrev = rowMaxX[y-1] - rowMinX[y-1];
  const change = Math.abs(w - wPrev);
  if (change > maxWidthChange) { maxWidthChange = change; waistY = y; }
}
console.log(`估算腰部 Y: ${waistY}`);

// 找武器区域：右侧且颜色偏亮（金色/红色）
// 其实简单点，所有位于角色右侧外扩区域的像素
// 找身体中心 X（上半身非透明像素的质心）
let bodyCenterX = 40;
{
  let sum = 0, cnt = 0;
  for (let y = 10; y < waistY; y++) {
    if (rowMaxX[y] > rowMinX[y]) { sum += (rowMinX[y] + rowMaxX[y])/2; cnt++; }
  }
  if (cnt > 0) bodyCenterX = Math.floor(sum / cnt);
}
console.log(`身体中心 X: ${bodyCenterX}`);

// ========== Frame 2: 抬升（举刀） ==========
function genFrame2() {
  const f2 = createEmpty();
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < H; y++) {
      const p = getPixel(src, x, y);
      if (p.a === 0) continue;
      let nx = x, ny = y;

      if (y < waistY) {
        // 上半身
        if (x > bodyCenterX + 8) {
          // 右侧武器区域：上移 2px
          ny = y - 2;
        } else if (x >= bodyCenterX - 10) {
          // 躯干：上移 1px
          ny = y - 1;
        } else {
          // 左侧披风/左臂：上移 1px
          ny = y - 1;
        }
      } else if (y < waistY + 8) {
        // 腰部过渡区：轻微上移
        ny = y - 1;
      }
      // else 腿部不动

      setPixel(f2, nx, ny, p.r, p.g, p.b, p.a);
    }
  }
  return f2;
}

// ========== Frame 3: 下沉（收势） ==========
function genFrame3() {
  const f3 = createEmpty();
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < H; y++) {
      const p = getPixel(src, x, y);
      if (p.a === 0) continue;
      let ny = y;

      if (y < waistY) {
        ny = y + 1; // 上半身下移 1px
      } else if (y < waistY + 6) {
        ny = y + 1; // 腰部也下移
      }
      // 腿部不动

      setPixel(f3, x, ny, p.r, p.g, p.b, p.a);
    }
  }
  return f3;
}

// ========== Frame 4: 回归姿态（衣摆微动） ==========
function genFrame4() {
  const f4 = createEmpty();
  for (let x = 0; x < W; x++) {
    for (let y = 0; y < H; y++) {
      const p = getPixel(src, x, y);
      if (p.a === 0) continue;
      let nx = x, ny = y;

      // 左侧衣摆/披风下摆微动
      if (x < bodyCenterX - 5 && y > waistY + 2 && y < waistY + 14) {
        ny = y + (x % 2 === 0 ? 1 : -1);
      }
      // 右侧武器尖端微动
      if (x > bodyCenterX + 12 && y < waistY - 8) {
        nx = x + (y % 2 === 0 ? 1 : -1);
      }

      setPixel(f4, nx, ny, p.r, p.g, p.b, p.a);
    }
  }
  return f4;
}

function savePng(png, name) {
  const buf = PNG.sync.write(png);
  fs.writeFileSync(`public/assets/sprites/${name}`, buf);
  console.log(`已生成: ${name} (${buf.length} bytes)`);
}

console.log('\n生成 Frame 2...');
const f2 = genFrame2(); savePng(f2, 'xusheng_normal_2.png');
console.log('生成 Frame 3...');
const f3 = genFrame3(); savePng(f3, 'xusheng_normal_3.png');
console.log('生成 Frame 4...');
const f4 = genFrame4(); savePng(f4, 'xusheng_normal_4.png');

// 验证差异
const f1PNG = PNG.sync.read(fs.readFileSync('public/assets/sprites/xusheng_normal.png'));
const frames = [
  ['xusheng_normal.png', f1PNG], ['xusheng_normal_2.png', f2],
  ['xusheng_normal_3.png', f3], ['xusheng_normal_4.png', f4],
];
console.log('\n帧间差异像素数:');
for (let i = 0; i < 4; i++) {
  for (let j = i+1; j < 4; j++) {
    let diff = 0;
    const a = frames[i][1], b = frames[j][1];
    for (let k = 0; k < a.data.length; k += 4) {
      if (a.data[k] !== b.data[k] || a.data[k+1] !== b.data[k+1] || a.data[k+2] !== b.data[k+2] || a.data[k+3] !== b.data[k+3]) diff++;
    }
    console.log(`  ${frames[i][0]} vs ${frames[j][0]}: ${diff}`);
  }
}
