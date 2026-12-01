import * as THREE from 'three';

export class SurgeryVideoController {
  public readonly canvas: HTMLCanvasElement;
  public readonly ctx: CanvasRenderingContext2D | null;
  public readonly texture: THREE.CanvasTexture;

  public readonly crtCanvas: HTMLCanvasElement;
  public readonly crtCtx: CanvasRenderingContext2D | null;
  public readonly crtTexture: THREE.CanvasTexture;

  private lastDrawTime = -1;
  private lastStateKey = '';

  constructor(maxAnisotropy: number) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 512;
    this.canvas.height = 288;
    this.ctx = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = maxAnisotropy;
    this.texture.minFilter = THREE.LinearFilter;

    this.crtCanvas = document.createElement('canvas');
    this.crtCanvas.width = 256;
    this.crtCanvas.height = 192;
    this.crtCtx = this.crtCanvas.getContext('2d');
    this.crtTexture = new THREE.CanvasTexture(this.crtCanvas);
    this.crtTexture.colorSpace = THREE.SRGBColorSpace;
    this.crtTexture.anisotropy = maxAnisotropy;
    this.crtTexture.minFilter = THREE.LinearFilter;

    this.drawStandby();
  }

  private drawStandby(): void {
    const ctx = this.ctx;
    if (ctx) {
      ctx.fillStyle = '#0e0e0e';
      ctx.fillRect(0, 0, 512, 288);
      ctx.strokeStyle = '#2c2c2c';
      ctx.lineWidth = 4;
      ctx.strokeRect(10, 10, 492, 268);
      ctx.fillStyle = '#4a4a4a';
      ctx.font = 'bold 18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('SCREENING WALL // STAND-BY', 256, 138);
      ctx.font = '13px monospace';
      ctx.fillStyle = '#383838';
      ctx.fillText('TURN ON CCTV CONSOLE TO RETRIEVE INCIDENT 408', 256, 164);
      this.texture.needsUpdate = true;
    }

    const cctx = this.crtCtx;
    if (cctx) {
      cctx.fillStyle = '#050505';
      cctx.fillRect(0, 0, 256, 192);
      cctx.fillStyle = '#141414';
      cctx.fillRect(6, 6, 244, 180);
      this.crtTexture.needsUpdate = true;
    }
  }

  public update(
    cctvActive: boolean,
    playbackSec: number,
    overloadActive: boolean,
    overloadDone: boolean
  ): void {
    if (!cctvActive) {
      if (this.lastDrawTime !== -2) {
        this.lastDrawTime = -2;
        this.drawStandby();
      }
      return;
    }

    const stateKey = `${overloadActive ? 1 : 0}_${overloadDone ? 1 : 0}`;
    // Throttle procedural canvas redraw to ~24 FPS unless state changed or restarting at 0
    if (
      this.lastDrawTime >= 0 &&
      this.lastStateKey === stateKey &&
      playbackSec > 0 &&
      Math.abs(playbackSec - this.lastDrawTime) < 0.04
    ) {
      return;
    }
    this.lastDrawTime = playbackSec;
    this.lastStateKey = stateKey;

    this.renderProjectionFrame(playbackSec, overloadActive, overloadDone);
    this.renderCrtQuadFrame(playbackSec, overloadActive || overloadDone);
  }

  private renderProjectionFrame(
    t: number,
    overloadActive: boolean,
    overloadDone: boolean
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const W = 512;
    const H = 288;

    // Full 14-second 3-phase screening timeline; loops climax segment smoothly afterward
    const cycle = t < 14.0 ? t : 5.8 + ((t - 14.0) % 8.2);
    const flicker = 0.85 + Math.sin(t * 37) * 0.08 + Math.sin(t * 13) * 0.07;

    ctx.fillStyle = '#070c0b';
    ctx.fillRect(0, 0, W, H);

    // Overhead warm-tungsten operating theatre cone spotlight
    const lampSway = Math.sin(t * 1.9) * 18;
    const grad = ctx.createRadialGradient(256 + lampSway, 55, 16, 256 + lampSway, 165, 220);
    grad.addColorStop(0, `rgba(255,244,214,${(0.76 * flicker).toFixed(2)})`);
    grad.addColorStop(0.55, `rgba(82,112,104,${(0.35 * flicker).toFixed(2)})`);
    grad.addColorStop(1, 'rgba(6,10,9,0.96)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Surgical lamp dome
    ctx.fillStyle = '#1b2624';
    ctx.beginPath();
    ctx.ellipse(256 + lampSway, 24, 52, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.ellipse(256 + lampSway, 30, 32, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Steel operating table
    ctx.fillStyle = '#2d373a';
    ctx.fillRect(128, 198, 256, 16);
    ctx.fillStyle = '#192022';
    ctx.fillRect(195, 214, 24, 62);
    ctx.fillRect(293, 214, 24, 62);

    if (cycle < 5.5) {
      // PHASE 1 (0–5.5s): Researchers forcibly injecting experimental compound into restrained Subject #408
      const pulse = Math.sin(t * 14) * 2.5;
      ctx.fillStyle = '#d6b49e';
      ctx.beginPath();
      ctx.ellipse(180, 186 + pulse * 0.4, 16, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4e7c74';
      ctx.fillRect(196, 178 + pulse * 0.3, 128, 20);
      // Leather restraints
      ctx.fillStyle = '#2d1c14';
      ctx.fillRect(216, 176, 8, 24);
      ctx.fillRect(284, 176, 8, 24);

      for (const [dx, reach] of [
        [-64, Math.sin(t * 3.8) * 6],
        [56, Math.cos(t * 4.4) * 5],
      ]) {
        const bx = 256 + dx;
        ctx.fillStyle = '#21423e';
        ctx.beginPath();
        ctx.moveTo(bx - 30, 260);
        ctx.lineTo(bx - 22, 118);
        ctx.lineTo(bx + 22, 118);
        ctx.lineTo(bx + 30, 260);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#cfa992';
        ctx.beginPath();
        ctx.arc(bx, 102, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#cfe8e3';
        ctx.fillRect(bx - 11, 102, 22, 11);
        ctx.strokeStyle = '#c8ded9';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(bx, 132);
        ctx.lineTo(256 + dx * 0.25, 174 + reach);
        ctx.stroke();
      }

      // Compound syringe plunging down toward strapped subject (amber serum)
      const plunge = Math.min(14, (cycle / 5.5) * 16);
      ctx.strokeStyle = '#e8f0ee';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(240, 140 + plunge);
      ctx.lineTo(240, 176 + plunge * 0.4);
      ctx.stroke();
      ctx.fillStyle = '#d97706';
      ctx.fillRect(235, 146 + plunge, 10, 18);
      ctx.fillStyle = '#e5e7eb';
      ctx.fillRect(233, 138 + plunge, 14, 4);
    } else if (cycle < 9.8) {
      // PHASE 2 (5.5–9.8s): Violent mutation on table — doctors recoil, spine arches & claws sprout
      const mutU = (cycle - 5.5) / 4.3;
      const shakeX = (Math.random() - 0.5) * 14 * mutU;
      const shakeY = (Math.random() - 0.5) * 10 * mutU;

      for (const side of [-1, 1]) {
        const bx = 256 + side * (115 + mutU * 75);
        ctx.fillStyle = '#1b3834';
        ctx.fillRect(bx - 24, 112, 48, 158);
        ctx.fillStyle = '#b98f79';
        ctx.beginPath();
        ctx.arc(bx, 96, 15, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(shakeX, shakeY);
      const archY = 178 - mutU * 62;
      ctx.fillStyle = '#c9a99c';
      ctx.beginPath();
      ctx.ellipse(256, archY + 18, 28 + mutU * 14, 22, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(138, 24, 24, 0.72)';
      ctx.beginPath();
      ctx.ellipse(250, archY + 16, 14, 9, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c9a99c';
      ctx.beginPath();
      ctx.ellipse(234 - mutU * 14, archY - 10, 17, 22, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#160606';
      ctx.fillRect(222 - mutU * 14, archY - 16, 6, 7);
      ctx.fillRect(234 - mutU * 14, archY - 16, 6, 7);
      ctx.strokeStyle = '#b38d80';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(240, archY + 12);
      ctx.lineTo(192 - mutU * 22, 196);
      ctx.moveTo(270, archY + 16);
      ctx.lineTo(318 + mutU * 20, 196);
      ctx.stroke();
      ctx.restore();
    } else {
      // PHASE 3 (9.8–14.0s): Transformed mutant breaks loose & crawls toward lens
      const lungeU = Math.min(1, (cycle - 9.8) / 4.2);
      const scale = 0.72 + lungeU * 0.95;
      const crawlBob = Math.sin(t * 16) * 8;
      const jx = (Math.random() - 0.5) * 10;

      ctx.save();
      ctx.translate(256 + jx, 165 + crawlBob);
      ctx.scale(scale, scale);

      ctx.strokeStyle = '#9c786d';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(-26, 8);
      ctx.lineTo(-76, 52 + Math.sin(t * 18) * 10);
      ctx.moveTo(26, 8);
      ctx.lineTo(76, 52 - Math.sin(t * 18) * 10);
      ctx.stroke();

      ctx.fillStyle = '#3b1d1d';
      ctx.beginPath();
      ctx.ellipse(0, 16, 38, 28, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#cbb3a8';
      ctx.beginPath();
      ctx.ellipse(0, -18, 24, 30, Math.sin(t * 21) * 0.14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#120505';
      ctx.beginPath();
      ctx.arc(-9, -22, 6, 0, Math.PI * 2);
      ctx.arc(9, -22, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-10, -23, 2, 2);
      ctx.fillRect(8, -23, 2, 2);

      ctx.fillStyle = '#4c0d0d';
      ctx.beginPath();
      ctx.ellipse(0, -2, 10, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Phosphor emerald EKG trace across bottom-left
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let x = 18; x < 168; x += 4) {
      const spike =
        ((x + Math.floor(t * 95)) % 44 < 6)
          ? (Math.sin(x * 1.4 + t * 22) * (cycle >= 5.5 ? 22 : 10))
          : 0;
      const y = 252 + spike;
      if (x === 18) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Betamax scanlines & color tracking tear bands
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let y = 0; y < H; y += 4) {
      ctx.fillRect(0, y, W, 1.5);
    }
    if (cycle >= 5.2 || overloadActive) {
      const tearY = ((t * 140) % H);
      ctx.fillStyle = 'rgba(245,158,11,0.28)';
      ctx.fillRect(0, tearY, W, 6);
    }

    // OSD Header & Alert Stamp
    ctx.fillStyle = 'rgba(8,10,12,0.76)';
    ctx.fillRect(0, 0, W, 28);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('CAM-04 // OPERATING THEATRE · OCT 19 1981', 12, 18);
    ctx.fillStyle = overloadDone ? '#34d399' : overloadActive ? '#ef4444' : '#f59e0b';
    ctx.textAlign = 'right';
    ctx.fillText(
      overloadDone
        ? 'BETAMAX DUB COMPLETE // READY'
        : overloadActive
          ? 'REEL JAMMED — FILM WITH BETAMOVIE!'
          : cycle < 5.5
            ? 'FORCED INJECTION #408'
            : cycle < 9.8
              ? 'COMPOUND MUTATION'
              : 'SPECIMEN LOOSE',
      W - 12,
      18
    );

    this.texture.needsUpdate = true;
  }

  private renderCrtQuadFrame(t: number, highAlert: boolean): void {
    const ctx = this.crtCtx;
    if (!ctx) return;
    const W = 256;
    const H = 192;

    ctx.fillStyle = '#090c10';
    ctx.fillRect(0, 0, W, H);

    const cams = [
      { label: 'CAM-01 WARD', x: 0, y: 0 },
      { label: 'CAM-02 HYDRO', x: 128, y: 0 },
      { label: 'CAM-03 BOILER', x: 0, y: 96 },
      { label: 'CAM-04 LAB', x: 128, y: 96 },
    ];

    cams.forEach((cam, idx) => {
      const shade = 24 + Math.floor(Math.sin(t * 6 + idx * 1.7) * 7);
      ctx.fillStyle = `rgb(${shade},${shade + 8},${shade + 6})`;
      ctx.fillRect(cam.x + 2, cam.y + 2, 124, 92);

      // Hallway perspective trapezoid
      ctx.strokeStyle = '#4f6c68';
      ctx.lineWidth = 1;
      ctx.strokeRect(cam.x + 34, cam.y + 22, 60, 48);

      // Flickering silhouette blip
      if (Math.sin(t * 4.5 + idx * 2.1) > 0.15) {
        const sx = cam.x + 64 + Math.sin(t * 2.3 + idx) * 16;
        ctx.fillStyle = idx === 2 && highAlert ? '#ef4444' : '#08100e';
        ctx.fillRect(sx - 5, cam.y + 38, 10, 26);
        ctx.beginPath();
        ctx.arc(sx, cam.y + 34, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Scanline noise
      ctx.fillStyle = 'rgba(110,231,183,0.12)';
      const ny = cam.y + ((t * (45 + idx * 13)) % 88);
      ctx.fillRect(cam.x + 2, ny, 124, 3);

      ctx.fillStyle = '#d1fae5';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(cam.label, cam.x + 7, cam.y + 14);
    });

    // Cross dividers
    ctx.fillStyle = '#050709';
    ctx.fillRect(126, 0, 4, H);
    ctx.fillRect(0, 94, W, 4);

    this.crtTexture.needsUpdate = true;
  }

  public dispose(): void {
    this.texture.dispose();
    this.crtTexture.dispose();
  }
}
