import * as THREE from 'three';

export interface ProceduralTextureSet {
  plasterWall: THREE.CanvasTexture;
  linoleumFloor: THREE.CanvasTexture;
  hydroTile: THREE.CanvasTexture;
  rustedMetal: THREE.CanvasTexture;
  concreteFloor: THREE.CanvasTexture;
  darkWood: THREE.CanvasTexture;
  gravelGround: THREE.CanvasTexture;
  treeBark: THREE.CanvasTexture;
  pineNeedles: THREE.CanvasTexture;
  paperSheet: THREE.CanvasTexture;
  staticScreen: THREE.CanvasTexture;
  ashlarStone: THREE.CanvasTexture;
  slateRoof: THREE.CanvasTexture;
  agedBrick: THREE.CanvasTexture;
  ceilingAcousticTile: THREE.CanvasTexture;
  ceilingConcreteSlab: THREE.CanvasTexture;
  ceilingWoodPlank: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Peeling stained institutional sage-cream plaster wall
  const [plasterC, pCtx] = makeCanvas(256, 256);
  pCtx.fillStyle = '#8e9686';
  pCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4000; i++) {
    const v = 96 + Math.floor(Math.random() * 75);
    pCtx.fillStyle = `rgb(${v + 4},${v + 12},${v - 4})`;
    pCtx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 4, 2 + Math.random() * 4);
  }
  // Dampness & rust-brown water streaks from ceiling/floor
  for (let i = 0; i < 26; i++) {
    const x = Math.random() * 256;
    const g = pCtx.createLinearGradient(x, 0, x, 256);
    g.addColorStop(0, 'rgba(42,36,26,0.45)');
    g.addColorStop(0.5, 'rgba(68,62,44,0.10)');
    g.addColorStop(1, 'rgba(32,26,18,0.65)');
    pCtx.fillStyle = g;
    pCtx.fillRect(x - 6, 0, 12 + Math.random() * 14, 256);
  }
  // Hairline cracks
  pCtx.strokeStyle = 'rgba(30,28,22,0.55)';
  pCtx.lineWidth = 1;
  for (let c = 0; c < 8; c++) {
    let cx = Math.random() * 256;
    let cy = Math.random() * 256;
    pCtx.beginPath();
    pCtx.moveTo(cx, cy);
    for (let s = 0; s < 10; s++) {
      cx += (Math.random() - 0.5) * 28;
      cy += Math.random() * 20;
      pCtx.lineTo(cx, cy);
    }
    pCtx.stroke();
  }
  const plasterWall = finalizeTexture(plasterC, 2, 1, maxAnisotropy);

  // 2. Scuffed 1980s institutional olive-green & warm ivory checkered linoleum floor
  const [linoC, lCtx] = makeCanvas(256, 256);
  const tileSize = 32;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const dark = (x + y) % 2 === 0;
      const jitter = Math.floor((Math.random() - 0.5) * 14);
      if (dark) {
        const r = 42 + jitter;
        const g = 58 + jitter;
        const b = 46 + jitter;
        lCtx.fillStyle = `rgb(${r},${g},${b})`;
      } else {
        const r = 152 + jitter;
        const g = 144 + jitter;
        const b = 122 + jitter;
        lCtx.fillStyle = `rgb(${r},${g},${b})`;
      }
      lCtx.fillRect(x * tileSize, y * tileSize, tileSize, tileSize);
      lCtx.strokeStyle = 'rgba(20,24,18,0.52)';
      lCtx.strokeRect(x * tileSize, y * tileSize, tileSize, tileSize);
    }
  }
  for (let i = 0; i < 1200; i++) {
    const v = 30 + Math.floor(Math.random() * 48);
    lCtx.fillStyle = `rgba(${v + 12},${v + 6},${v},0.34)`;
    lCtx.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 6, 1 + Math.random() * 2);
  }
  const linoleumFloor = finalizeTexture(linoC, 6, 6, maxAnisotropy);

  // 3. Grimy Hydrotherapy seafoam-teal clinical subway tiles
  const [hydroC, hCtx] = makeCanvas(256, 256);
  hCtx.fillStyle = '#6f8784';
  hCtx.fillRect(0, 0, 256, 256);
  const rowH = 32;
  const colW = 64;
  for (let r = 0; r < 8; r++) {
    const offset = (r % 2) * (colW / 2);
    for (let c = -1; c < 5; c++) {
      const shade = 112 + Math.floor(Math.random() * 44);
      hCtx.fillStyle = `rgb(${shade - 14},${shade + 12},${shade + 10})`;
      hCtx.fillRect(c * colW + offset + 2, r * rowH + 2, colW - 4, rowH - 4);
    }
  }
  // Rust & mold grime overlay
  for (let i = 0; i < 2000; i++) {
    const v = 22 + Math.floor(Math.random() * 38);
    hCtx.fillStyle = i % 3 === 0 ? `rgba(${v + 38},${v + 16},${v},0.26)` : `rgba(${v},${v + 10},${v + 6},0.28)`;
    hCtx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const hydroTile = finalizeTexture(hydroC, 3, 2, maxAnisotropy);

  // 4. Rusted riveted oxidized iron & warm patina
  const [metalC, mCtx] = makeCanvas(256, 256);
  mCtx.fillStyle = '#4c3f38';
  mCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3000; i++) {
    const v = 30 + Math.floor(Math.random() * 72);
    const rustBoost = i % 4 === 0 ? 32 : 8;
    mCtx.fillStyle = `rgba(${v + rustBoost},${v + 4},${Math.max(12, v - 8)},0.48)`;
    mCtx.fillRect(Math.random() * 256, Math.random() * 256, 4, 2);
  }
  mCtx.strokeStyle = '#241c18';
  mCtx.lineWidth = 3;
  mCtx.strokeRect(4, 4, 248, 248);
  for (let p = 20; p <= 236; p += 36) {
    for (const edge of [14, 242]) {
      mCtx.fillStyle = '#8b7362';
      mCtx.beginPath();
      mCtx.arc(p, edge, 3.5, 0, Math.PI * 2);
      mCtx.fill();
    }
  }
  const rustedMetal = finalizeTexture(metalC, 2, 2, maxAnisotropy);

  // 5. Wet Slate-Gray Concrete Floor with mineral stains
  const [concC, cCtx] = makeCanvas(256, 256);
  cCtx.fillStyle = '#3b4046';
  cCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) {
    const v = 30 + Math.floor(Math.random() * 60);
    cCtx.fillStyle = `rgb(${v},${v + 3},${v + 7})`;
    cCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const concreteFloor = finalizeTexture(concC, 6, 6, maxAnisotropy);

  // 6. Warm Aged Walnut / Mahogany Wood Planks (Doors & Trim)
  const [woodC, wCtx] = makeCanvas(256, 256);
  wCtx.fillStyle = '#4e3524';
  wCtx.fillRect(0, 0, 256, 256);
  for (let p = 0; p < 8; p++) {
    const y = p * 32;
    const base = 62 + Math.floor(Math.random() * 32);
    wCtx.fillStyle = `rgb(${base + 24},${base + 4},${Math.max(16, base - 16)})`;
    wCtx.fillRect(0, y + 1, 256, 30);
    for (let g = 0; g < 35; g++) {
      const gv = base - 14 + Math.floor(Math.random() * 24);
      wCtx.fillStyle = `rgba(${gv + 18},${gv},${Math.max(10, gv - 16)},0.55)`;
      wCtx.fillRect(0, y + Math.random() * 30, 256, 1.5);
    }
    wCtx.fillStyle = '#21150d';
    wCtx.fillRect(0, y, 256, 2);
  }
  const darkWood = finalizeTexture(woodC, 3, 3, maxAnisotropy);

  // 7. Gravel / Drainage Grit
  const [gravC, gCtx] = makeCanvas(256, 256);
  gCtx.fillStyle = '#2d2d2a';
  gCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) {
    const v = 22 + Math.floor(Math.random() * 72);
    gCtx.fillStyle = `rgb(${v + 4},${v + 2},${v - 2})`;
    gCtx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 2, 2 + Math.random() * 2);
  }
  const gravelGround = finalizeTexture(gravC, 10, 10, maxAnisotropy);

  // 8. Clinical Manila Paper Sheet Prop
  const [paperC, paCtx] = makeCanvas(128, 128);
  paCtx.fillStyle = '#dfd4b8';
  paCtx.fillRect(0, 0, 128, 128);
  paCtx.fillStyle = 'rgba(180, 62, 58, 0.45)';
  paCtx.fillRect(11, 0, 1.5, 128);
  paCtx.fillStyle = '#2c3544';
  for (let y = 18; y < 110; y += 11) {
    paCtx.fillRect(16, y, 56 + Math.random() * 40, 3);
  }
  const paperSheet = finalizeTexture(paperC, 1, 1, maxAnisotropy);

  // 9. Static / Snow Screen
  const [statC, sCtx] = makeCanvas(128, 128);
  for (let y = 0; y < 128; y += 2) {
    for (let x = 0; x < 128; x += 2) {
      const v = Math.floor(Math.random() * 255);
      sCtx.fillStyle = `rgb(${v},${v},${v})`;
      sCtx.fillRect(x, y, 2, 2);
    }
  }
  const staticScreen = finalizeTexture(statC, 1, 1, maxAnisotropy);

  // 10. Deeply Furrowed Woodland Tree Bark
  const [barkC, bCtx] = makeCanvas(256, 256);
  bCtx.fillStyle = '#2d2620';
  bCtx.fillRect(0, 0, 256, 256);
  for (let s = 0; s < 42; s++) {
    const xBase = (s / 42) * 256 + (Math.random() - 0.5) * 4;
    const shade = 22 + Math.floor(Math.random() * 28);
    bCtx.strokeStyle = `rgb(${shade + 4},${shade},${shade - 3})`;
    bCtx.lineWidth = 2.5 + Math.random() * 4.5;
    bCtx.beginPath();
    let x = xBase;
    bCtx.moveTo(x, 0);
    for (let y = 16; y <= 256; y += 16) {
      x += (Math.random() - 0.5) * 6;
      bCtx.lineTo(x, y);
    }
    bCtx.stroke();
  }
  for (let r = 0; r < 65; r++) {
    const rx = Math.random() * 256;
    const ry = Math.random() * 256;
    const v = 54 + Math.floor(Math.random() * 34);
    bCtx.fillStyle = `rgba(${v + 4},${v},${v - 5},0.55)`;
    bCtx.fillRect(rx, ry, 2 + Math.random() * 4, 8 + Math.random() * 22);
  }
  for (let l = 0; l < 180; l++) {
    const lv = 18 + Math.floor(Math.random() * 42);
    bCtx.fillStyle = `rgba(${lv},${lv + 3},${lv - 2},0.45)`;
    bCtx.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 4, 2 + Math.random() * 5);
  }
  const treeBark = finalizeTexture(barkC, 2, 3, maxAnisotropy);

  // 11. Alpha-Cutout Pine Needle Bough Cluster
  const [pineC, pnCtx] = makeCanvas(256, 256);
  pnCtx.clearRect(0, 0, 256, 256);
  // Central twig + side sub-twigs
  pnCtx.strokeStyle = '#2d241c';
  pnCtx.lineCap = 'round';
  pnCtx.lineWidth = 6;
  pnCtx.beginPath();
  pnCtx.moveTo(128, 250);
  pnCtx.quadraticCurveTo(126, 130, 128, 18);
  pnCtx.stroke();

  const twigs: Array<[number, number, number, number]> = [
    [128, 200, 48, 148],
    [128, 194, 208, 142],
    [128, 148, 42, 92],
    [128, 144, 214, 88],
    [128, 96, 62, 42],
    [128, 92, 194, 38],
  ];
  pnCtx.lineWidth = 3.5;
  for (const [x1, y1, x2, y2] of twigs) {
    pnCtx.beginPath();
    pnCtx.moveTo(x1, y1);
    pnCtx.lineTo(x2, y2);
    pnCtx.stroke();

    // Dense needles radiating along each sub-twig
    const steps = 22;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const sx = x1 + (x2 - x1) * t;
      const sy = y1 + (y2 - y1) * t;
      const baseAng = Math.atan2(y2 - y1, x2 - x1);
      for (const side of [-1, 1]) {
        const ang = baseAng + side * (0.45 + Math.random() * 0.55);
        const len = (18 + Math.random() * 20) * (1 - t * 0.35);
        const gShade = 32 + Math.floor(Math.random() * 34);
        pnCtx.strokeStyle = `rgb(${Math.floor(gShade * 0.72)},${gShade + 6},${Math.floor(gShade * 0.68)})`;
        pnCtx.lineWidth = 2.0 + Math.random() * 1.4;
        pnCtx.beginPath();
        pnCtx.moveTo(sx, sy);
        pnCtx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
        pnCtx.stroke();
      }
    }
  }
  // Needles along main central stem
  for (let y = 24; y <= 232; y += 5) {
    for (const side of [-1, 1]) {
      const ang = -Math.PI / 2 + side * (0.55 + Math.random() * 0.5);
      const len = 18 + Math.random() * 22;
      const gShade = 28 + Math.floor(Math.random() * 36);
      pnCtx.strokeStyle = `rgb(${Math.floor(gShade * 0.72)},${gShade + 7},${Math.floor(gShade * 0.68)})`;
      pnCtx.lineWidth = 2.2;
      pnCtx.beginPath();
      pnCtx.moveTo(128, y);
      pnCtx.lineTo(128 + Math.cos(ang) * len, y + Math.sin(ang) * len);
      pnCtx.stroke();
    }
  }
  const pineNeedles = new THREE.CanvasTexture(pineC);
  pineNeedles.colorSpace = THREE.SRGBColorSpace;
  pineNeedles.wrapS = THREE.ClampToEdgeWrapping;
  pineNeedles.wrapT = THREE.ClampToEdgeWrapping;
  pineNeedles.anisotropy = maxAnisotropy;
  pineNeedles.needsUpdate = true;

  // 12. Weathered Coursed Ashlar Stone Masonry (Sanatorium Exterior Facade)
  const [stoneC, stCtx] = makeCanvas(512, 512);
  stCtx.fillStyle = '#333638';
  stCtx.fillRect(0, 0, 512, 512);
  const stoneRows = 16;
  const stoneRowH = 512 / stoneRows;
  for (let r = 0; r < stoneRows; r++) {
    const y = r * stoneRowH;
    const cols = r % 2 === 0 ? 8 : 7;
    const stagger = r % 2 === 0 ? 0 : 28;
    let x = -stagger;
    for (let c = 0; c <= cols + 1; c++) {
      const bw = 512 / cols + ((r * 13 + c * 7) % 14) - 7;
      const base = 66 + ((r * 19 + c * 29) % 34);
      const cool = (c + r) % 3 === 0 ? 4 : -2;
      stCtx.fillStyle = `rgb(${base},${base + 2},${base + 4 + cool})`;
      stCtx.fillRect(x + 2, y + 2, bw - 4, stoneRowH - 4);
      // Subtle top highlight bevel & bottom shadow bevel on each dressed stone block
      stCtx.fillStyle = 'rgba(210, 215, 222, 0.12)';
      stCtx.fillRect(x + 2, y + 2, bw - 4, 3);
      stCtx.fillStyle = 'rgba(8, 10, 12, 0.34)';
      stCtx.fillRect(x + 2, y + stoneRowH - 5, bw - 4, 3);
      x += bw;
    }
    // Deep recessed mortar line
    stCtx.fillStyle = 'rgba(14, 15, 17, 0.72)';
    stCtx.fillRect(0, y, 512, 2.5);
  }
  // Stone grain pitting & vertical rainwater/soot grime streaks
  for (let i = 0; i < 6500; i++) {
    const v = 24 + Math.floor(Math.random() * 88);
    stCtx.fillStyle = `rgba(${v},${v + 1},${v + 2},0.22)`;
    stCtx.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 3, 2 + Math.random() * 2);
  }
  for (let s = 0; s < 34; s++) {
    const sx = Math.random() * 512;
    const sw = 8 + Math.random() * 22;
    const grad = stCtx.createLinearGradient(sx, 0, sx, 512);
    grad.addColorStop(0, 'rgba(10,12,14,0.42)');
    grad.addColorStop(0.45, 'rgba(14,16,18,0.12)');
    grad.addColorStop(1, 'rgba(8,14,10,0.46)');
    stCtx.fillStyle = grad;
    stCtx.fillRect(sx, 0, sw, 512);
  }
  const ashlarStone = finalizeTexture(stoneC, 4, 3, maxAnisotropy);

  // 13. Wet Overlapping Slate Roof Shingles
  const [slateC, slCtx] = makeCanvas(512, 512);
  slCtx.fillStyle = '#181b1e';
  slCtx.fillRect(0, 0, 512, 512);
  const shingleRows = 20;
  const shH = 512 / shingleRows;
  const shW = 42;
  for (let r = 0; r < shingleRows; r++) {
    const y = r * shH;
    const off = (r % 2) * (shW / 2);
    for (let cx = -shW; cx < 512 + shW; cx += shW) {
      const tone = 24 + ((r * 17 + Math.round(cx) * 11) % 24);
      slCtx.fillStyle = `rgb(${tone},${tone + 3},${tone + 7})`;
      slCtx.fillRect(cx + off + 1, y + 1, shW - 2, shH - 2);
      // Wet slate edge sheen
      slCtx.fillStyle = 'rgba(140, 158, 174, 0.16)';
      slCtx.fillRect(cx + off + 1, y + shH - 3, shW - 2, 2);
      // Mossy weathering on scattered shingles
      if ((r * 7 + Math.round(cx)) % 11 === 0) {
        slCtx.fillStyle = 'rgba(42, 54, 42, 0.35)';
        slCtx.fillRect(cx + off + 3, y + 3, shW - 8, shH - 6);
      }
    }
    slCtx.fillStyle = 'rgba(6, 7, 9, 0.78)';
    slCtx.fillRect(0, y, 512, 2);
  }
  const slateRoof = finalizeTexture(slateC, 5, 3, maxAnisotropy);

  // 14. Aged Dark Chimney & Trim Brick
  const [brickC, brCtx] = makeCanvas(256, 256);
  brCtx.fillStyle = '#252120';
  brCtx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 16; r++) {
    const y = r * 16;
    const off = (r % 2) * 16;
    for (let x = -16; x < 272; x += 32) {
      const v = 42 + ((r * 13 + x * 5) % 28);
      brCtx.fillStyle = `rgb(${v + 8},${v},${v - 2})`;
      brCtx.fillRect(x + off + 1.5, y + 1.5, 29, 13);
    }
  }
  for (let i = 0; i < 1600; i++) {
    const v = 12 + Math.floor(Math.random() * 28);
    brCtx.fillStyle = `rgba(${v},${v},${v},0.34)`;
    brCtx.fillRect(Math.random() * 256, Math.random() * 256, 3, 2);
  }
  const agedBrick = finalizeTexture(brickC, 2, 3, maxAnisotropy);

  // 15. Stained Suspended 2x2 Acoustic Ceiling Tiles (Clinical / Admin Wings)
  const [acC, acCtx] = makeCanvas(512, 512);
  acCtx.fillStyle = '#7c7b74';
  acCtx.fillRect(0, 0, 512, 512);
  const acCells = 4;
  const acSize = 512 / acCells;
  for (let r = 0; r < acCells; r++) {
    for (let c = 0; c < acCells; c++) {
      const tx = c * acSize;
      const ty = r * acSize;
      const tone = 114 + ((r * 19 + c * 31) % 24);
      acCtx.fillStyle = `rgb(${tone + 2},${tone + 1},${tone - 5})`;
      acCtx.fillRect(tx + 3, ty + 3, acSize - 6, acSize - 6);
      // Subtle acoustic fiber stipple & pinholes inside each tile
      for (let p = 0; p < 220; p++) {
        const pv = 48 + Math.floor(Math.random() * 68);
        acCtx.fillStyle = `rgba(${pv},${pv},${pv - 4},0.48)`;
        acCtx.fillRect(
          tx + 5 + Math.random() * (acSize - 10),
          ty + 5 + Math.random() * (acSize - 10),
          1.6,
          1.6
        );
      }
      // Subtle edge grime shadow against T-bar grid
      acCtx.strokeStyle = 'rgba(28,28,26,0.45)';
      acCtx.lineWidth = 2;
      acCtx.strokeRect(tx + 4, ty + 4, acSize - 8, acSize - 8);
    }
  }
  // Moisture leak rings across a few acoustic tiles
  for (let w = 0; w < 5; w++) {
    const wx = 48 + Math.random() * 416;
    const wy = 48 + Math.random() * 416;
    const wr = 24 + Math.random() * 42;
    const wGrad = acCtx.createRadialGradient(wx, wy, wr * 0.2, wx, wy, wr);
    wGrad.addColorStop(0, 'rgba(64,58,42,0.22)');
    wGrad.addColorStop(0.75, 'rgba(54,48,34,0.34)');
    wGrad.addColorStop(1, 'rgba(42,38,28,0)');
    acCtx.fillStyle = wGrad;
    acCtx.beginPath();
    acCtx.arc(wx, wy, wr, 0, Math.PI * 2);
    acCtx.fill();
  }
  // Darkened metal T-bar suspension grid
  acCtx.fillStyle = '#2d2f2e';
  for (let g = 0; g < acCells; g++) {
    const pos = g * acSize;
    acCtx.fillRect(pos, 0, 5, 512);
    acCtx.fillRect(0, pos, 512, 5);
  }
  const ceilingAcousticTile = finalizeTexture(acC, 1, 1, maxAnisotropy);

  // 16. Damp Board-Formed Concrete Slab Ceiling (Detention, Hydrotherapy, Sub-Basement, Crypt, Vault)
  const [ccC, ccCtx] = makeCanvas(512, 512);
  ccCtx.fillStyle = '#47494a';
  ccCtx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 4; r++) {
    const y = r * 128;
    const base = 66 + ((r * 13) % 14);
    ccCtx.fillStyle = `rgb(${base},${base + 2},${base + 3})`;
    ccCtx.fillRect(0, y + 2, 512, 124);
    ccCtx.fillStyle = 'rgba(18,20,22,0.65)';
    ccCtx.fillRect(0, y, 512, 3);
  }
  for (let c = 0; c < 2; c++) {
    ccCtx.fillStyle = 'rgba(20,22,24,0.58)';
    ccCtx.fillRect(c * 256, 0, 3, 512);
  }
  for (let i = 0; i < 5500; i++) {
    const v = 32 + Math.floor(Math.random() * 68);
    ccCtx.fillStyle = `rgba(${v},${v + 1},${v + 2},0.34)`;
    ccCtx.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 2, 2);
  }
  for (let m = 0; m < 10; m++) {
    const mx = Math.random() * 512;
    const my = Math.random() * 512;
    const mr = 28 + Math.random() * 64;
    const mGrad = ccCtx.createRadialGradient(mx, my, 4, mx, my, mr);
    mGrad.addColorStop(0, 'rgba(16,18,18,0.45)');
    mGrad.addColorStop(1, 'rgba(16,18,18,0)');
    ccCtx.fillStyle = mGrad;
    ccCtx.beginPath();
    ccCtx.arc(mx, my, mr, 0, Math.PI * 2);
    ccCtx.fill();
  }
  ccCtx.strokeStyle = 'rgba(18,18,18,0.5)';
  ccCtx.lineWidth = 1.2;
  for (let k = 0; k < 6; k++) {
    let kx = Math.random() * 512;
    let ky = Math.random() * 512;
    ccCtx.beginPath();
    ccCtx.moveTo(kx, ky);
    for (let s = 0; s < 8; s++) {
      kx += (Math.random() - 0.5) * 38;
      ky += (Math.random() - 0.5) * 38;
      ccCtx.lineTo(kx, ky);
    }
    ccCtx.stroke();
  }
  const ceilingConcreteSlab = finalizeTexture(ccC, 1, 1, maxAnisotropy);

  // 17. Aged Timber Plank & Joist Ceiling (Attic & Boathouse)
  const [cwC, cwCtx] = makeCanvas(512, 512);
  cwCtx.fillStyle = '#312b25';
  cwCtx.fillRect(0, 0, 512, 512);
  const plankCount = 12;
  const plankH = 512 / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const y = p * plankH;
    const base = 54 + ((p * 17) % 24);
    cwCtx.fillStyle = `rgb(${base + 6},${base},${base - 6})`;
    cwCtx.fillRect(0, y + 1.5, 512, plankH - 3);
    for (let g = 0; g < 36; g++) {
      const gv = base - 16 + Math.floor(Math.random() * 24);
      cwCtx.fillStyle = `rgba(${gv + 4},${gv},${gv - 4},0.48)`;
      cwCtx.fillRect(0, y + 2 + Math.random() * (plankH - 4), 512, 1.5);
    }
    cwCtx.fillStyle = '#14110e';
    cwCtx.fillRect(0, y, 512, 2.5);
  }
  // Subtle cross purlin / butt-joint seams
  cwCtx.fillStyle = 'rgba(18,15,12,0.72)';
  for (let p = 0; p < plankCount; p++) {
    const jx = ((p * 193 + 90) % 440) + 32;
    cwCtx.fillRect(jx, p * plankH, 2.5, plankH);
  }
  const ceilingWoodPlank = finalizeTexture(cwC, 1, 1, maxAnisotropy);

  return {
    plasterWall,
    linoleumFloor,
    hydroTile,
    rustedMetal,
    concreteFloor,
    darkWood,
    gravelGround,
    treeBark,
    pineNeedles,
    paperSheet,
    staticScreen,
    ashlarStone,
    slateRoof,
    agedBrick,
    ceilingAcousticTile,
    ceilingConcreteSlab,
    ceilingWoodPlank,
    dispose: () => {
      plasterWall.dispose();
      linoleumFloor.dispose();
      hydroTile.dispose();
      rustedMetal.dispose();
      concreteFloor.dispose();
      darkWood.dispose();
      gravelGround.dispose();
      treeBark.dispose();
      pineNeedles.dispose();
      paperSheet.dispose();
      staticScreen.dispose();
      ashlarStone.dispose();
      slateRoof.dispose();
      agedBrick.dispose();
      ceilingAcousticTile.dispose();
      ceilingConcreteSlab.dispose();
      ceilingWoodPlank.dispose();
    },
  };
}

export function createNightVisionWallMark(textLines: string[]): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  ctx.clearRect(0, 0, 512, 256);
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = 'bold 42px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const startY = 128 - ((textLines.length - 1) * 52) / 2;
  textLines.forEach((line, idx) => {
    ctx.save();
    ctx.translate(256 + (Math.random() - 0.5) * 6, startY + idx * 52);
    ctx.rotate((Math.random() - 0.5) * 0.04);
    ctx.fillText(line, 0, 0);
    ctx.restore();
  });

  // Scratchy tally marks around border
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 12; i++) {
    const x = 35 + i * 10;
    ctx.beginPath();
    ctx.moveTo(x, 210);
    ctx.lineTo(x + (Math.random() - 0.5) * 4, 240);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createRoomPlaqueTexture(title: string, code?: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 80);
  ctx.fillStyle = '#181817';
  ctx.fillRect(0, 0, 256, 80);
  ctx.strokeStyle = '#9c927d';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 72);
  ctx.fillStyle = '#9c927d';
  for (const [rx, ry] of [
    [14, 14],
    [242, 14],
    [14, 66],
    [242, 66],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ded8c8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (code) {
    ctx.font = 'bold 17px monospace';
    ctx.fillStyle = '#bfb49a';
    ctx.fillText(code, 128, 25);
    ctx.font = 'bold 18px serif';
    ctx.fillStyle = '#e8e2d2';
    ctx.fillText(title, 128, 52);
  } else {
    ctx.font = 'bold 20px serif';
    ctx.fillText(title, 128, 40);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createWovenRugTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#212020';
  ctx.fillRect(0, 0, 256, 256);
  // Subtle woven thread noise
  for (let y = 0; y < 256; y += 2) {
    for (let x = 0; x < 256; x += 2) {
      const v = 26 + ((x * 7 + y * 13) % 16);
      ctx.fillStyle = `rgb(${v + 2},${v},${v - 1})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  // Ornate faded border bands
  ctx.strokeStyle = '#47433d';
  ctx.lineWidth = 12;
  ctx.strokeRect(14, 14, 228, 228);
  ctx.strokeStyle = '#5c554b';
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, 200, 200);
  ctx.strokeStyle = '#383430';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, 184, 184);
  // Central medallion motif
  ctx.strokeStyle = '#4e4840';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(128, 66);
  ctx.lineTo(176, 128);
  ctx.lineTo(128, 190);
  ctx.lineTo(80, 128);
  ctx.closePath();
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createChalkboardTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 160);
  ctx.fillStyle = '#1b221e';
  ctx.fillRect(0, 0, 256, 160);
  for (let i = 0; i < 650; i++) {
    const v = 28 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgba(${v},${v + 4},${v + 2},0.16)`;
    ctx.fillRect(Math.random() * 256, Math.random() * 160, 8, 2);
  }
  ctx.fillStyle = 'rgba(225,228,220,0.78)';
  ctx.font = 'bold 15px monospace';
  ctx.fillText('2F NIGHT DUTY ROSTER', 18, 28);
  ctx.strokeStyle = 'rgba(225,228,220,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(16, 36);
  ctx.lineTo(240, 36);
  ctx.stroke();
  ctx.font = '12px monospace';
  ctx.fillText('23:00  UPPER WARD ROUNDS', 18, 58);
  ctx.fillText('00:30  DIR. OFFICE LOCKED', 18, 80);
  ctx.fillText('02:00  LADDER -> ORDERLY RM', 18, 102);
  ctx.fillText('NOTE:  DO NOT ENTER E. WALL', 18, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createAnatomicalChartTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 160);
  ctx.fillStyle = '#d4ceb8';
  ctx.fillRect(0, 0, 256, 160);
  ctx.strokeStyle = '#38342d';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, 240, 144);
  ctx.fillStyle = '#22201c';
  ctx.font = 'bold 12px serif';
  ctx.fillText('FIG. 408 — OSTEOGENIC DRIFT', 22, 26);
  // Cranial profile + elongated spine diagram
  ctx.strokeStyle = '#262420';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(66, 76, 22, 28, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(66, 104);
  ctx.lineTo(66, 142);
  ctx.stroke();
  for (let r = 0; r < 6; r++) {
    ctx.beginPath();
    ctx.ellipse(142, 68 + r * 12, 26 - r * 2, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#3d3830';
  ctx.font = '10px monospace';
  ctx.fillText('+38% HUMERUS', 176, 68);
  ctx.fillText('OPTIC NECROSIS', 174, 88);
  ctx.fillText('COMPOUND 408', 178, 114);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createXrayLightboxTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 160);
  ctx.fillStyle = '#0c1014';
  ctx.fillRect(0, 0, 256, 160);
  // Two radiograph film sheets side by side
  for (const ox of [12, 134]) {
    ctx.fillStyle = '#18222a';
    ctx.fillRect(ox, 12, 110, 136);
    ctx.strokeStyle = '#5f7482';
    ctx.lineWidth = 2;
    ctx.strokeRect(ox, 12, 110, 136);
  }
  // Left X-ray: Distorted skull
  ctx.strokeStyle = 'rgba(208,228,240,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(67, 68, 24, 34, 0.08, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#0a0e12';
  ctx.beginPath();
  ctx.arc(57, 64, 6, 0, Math.PI * 2);
  ctx.arc(77, 62, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(208,228,240,0.75)';
  ctx.strokeRect(56, 86, 22, 16);
  // Right X-ray: Elongated spine & ribs
  ctx.beginPath();
  ctx.moveTo(189, 26);
  ctx.lineTo(189, 136);
  ctx.stroke();
  for (let r = 0; r < 6; r++) {
    ctx.beginPath();
    ctx.ellipse(189, 44 + r * 14, 30 - r * 2, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createClockBacklitTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, '#9eb2c6');
  grad.addColorStop(0.75, '#4b5a69');
  grad.addColorStop(1, '#12161b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#14171a';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.stroke();
  // Cross mullions + halted 04:08 shadow hands seen from inside attic
  ctx.lineWidth = 4;
  for (let t = 0; t < 12; t++) {
    const a = (t / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(128 + Math.sin(a) * 90, 128 - Math.cos(a) * 90);
    ctx.lineTo(128 + Math.sin(a) * 112, 128 - Math.cos(a) * 112);
    ctx.stroke();
  }
  ctx.lineCap = 'round';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128 - Math.sin(2.15) * 60, 128 - Math.cos(2.15) * 60);
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128 - Math.sin(0.84) * 86, 128 - Math.cos(0.84) * 86);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

