import { PlatformServiceItem, ServiceArtworkId } from '../data/platformServicesData';

export type PosterFormat = 'square' | 'story' | 'landscape';
export type PosterTheme = 'royal' | 'daylight';

const LOGO_PRIMARY = '/assets/aistudio/file_000000000d48821188133d620fdf63d2_8465ede0.png';
const LOGO_FALLBACK = '/logo.png';

let cachedLogoImg: HTMLImageElement | null = null;

export function loadLogoImage(): Promise<HTMLImageElement | null> {
  if (cachedLogoImg && cachedLogoImg.complete && cachedLogoImg.naturalWidth > 0) {
    return Promise.resolve(cachedLogoImg);
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      cachedLogoImg = img;
      resolve(img);
    };
    img.onerror = () => {
      if (img.src.endsWith(LOGO_PRIMARY)) {
        img.src = LOGO_FALLBACK;
      } else {
        resolve(null);
      }
    };
    img.src = LOGO_PRIMARY;
  });
}

export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function drawEngineeringGrid(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  isRoyal: boolean
) {
  ctx.save();
  const minor = 36;
  const major = 144;

  ctx.strokeStyle = isRoyal ? 'rgba(0, 210, 255, 0.06)' : 'rgba(15, 76, 156, 0.05)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= w; x += minor) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += minor) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  ctx.strokeStyle = isRoyal ? 'rgba(245, 158, 11, 0.08)' : 'rgba(0, 136, 255, 0.09)';
  ctx.lineWidth = 1.5;
  for (let x = 0; x <= w; x += major) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += major) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDecorativeGear(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  teeth: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  const innerR = outerR * 0.82;
  for (let i = 0; i < teeth * 2; i++) {
    const a1 = (i * Math.PI) / teeth;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(a1) * r;
    const y = cy + Math.sin(a1) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, outerR * 0.45, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawServiceArtwork(
  ctx: CanvasRenderingContext2D,
  id: ServiceArtworkId,
  x: number,
  y: number,
  w: number,
  h: number,
  accent: string,
  secondary: string,
  isRoyal: boolean
) {
  ctx.save();
  // Artwork card frame
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  if (isRoyal) {
    grad.addColorStop(0, '#071a42');
    grad.addColorStop(1, '#040d24');
  } else {
    grad.addColorStop(0, '#0c2354');
    grad.addColorStop(1, '#071535');
  }

  roundRectPath(ctx, x, y, w, h, 28);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(0, 210, 255, 0.35)';
  ctx.stroke();

  // Subtle internal glow
  const glow = ctx.createRadialGradient(x + w * 0.5, y + h * 0.5, 20, x + w * 0.5, y + h * 0.5, w * 0.6);
  glow.addColorStop(0, `${accent}33`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fill();

  const cx = x + w / 2;
  const cy = y + h / 2;

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (id) {
    case 'platform_overview': {
      drawDecorativeGear(ctx, cx, cy, 115, 14, 'rgba(245, 158, 11, 0.35)');
      drawDecorativeGear(ctx, cx - 150, cy - 55, 48, 10, 'rgba(0, 210, 255, 0.45)');
      drawDecorativeGear(ctx, cx + 150, cy + 55, 48, 10, 'rgba(0, 210, 255, 0.45)');

      // Central chip + orbital nodes
      roundRectPath(ctx, cx - 64, cy - 64, 128, 128, 22);
      ctx.fillStyle = '#0b2a68';
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Pins
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + i * 20, cy - 64);
        ctx.lineTo(cx + i * 20, cy - 86);
        ctx.moveTo(cx + i * 20, cy + 64);
        ctx.lineTo(cx + i * 20, cy + 86);
        ctx.moveTo(cx - 64, cy + i * 20);
        ctx.lineTo(cx - 86, cy + i * 20);
        ctx.moveTo(cx + 64, cy + i * 20);
        ctx.lineTo(cx + 86, cy + i * 20);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 28px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('14 SERVICES', cx, cy);
      break;
    }

    case 'realistic_circuits': {
      // Closed electronic loop with voltage source, resistor, op-amp, LED glow
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4.5;
      ctx.strokeRect(cx - 210, cy - 85, 420, 170);

      // DC Source circle on left
      ctx.fillStyle = '#071a42';
      ctx.beginPath();
      ctx.arc(cx - 210, cy, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 22px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('12V', cx - 210, cy);

      // Resistor zigzag top
      ctx.fillStyle = '#071a42';
      ctx.fillRect(cx - 70, cy - 102, 140, 34);
      ctx.strokeStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(cx - 70, cy - 85);
      for (let i = 0; i < 6; i++) {
        ctx.lineTo(cx - 58 + i * 22, cy - 85 + (i % 2 === 0 ? -18 : 18));
      }
      ctx.lineTo(cx + 70, cy - 85);
      ctx.stroke();

      // LED glow on right
      const ledGlow = ctx.createRadialGradient(cx + 210, cy, 4, cx + 210, cy, 52);
      ledGlow.addColorStop(0, 'rgba(34, 211, 238, 0.95)');
      ledGlow.addColorStop(1, 'rgba(34, 211, 238, 0)');
      ctx.fillStyle = ledGlow;
      ctx.beginPath();
      ctx.arc(cx + 210, cy, 52, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.moveTo(cx + 188, cy - 18);
      ctx.lineTo(cx + 232, cy - 18);
      ctx.lineTo(cx + 210, cy + 20);
      ctx.closePath();
      ctx.fill();

      // Node labels
      ctx.fillStyle = '#93c5fd';
      ctx.font = 'bold 18px "JetBrains Mono", monospace';
      ctx.fillText('I = 25.5 mA  •  Vout = 5.00 V', cx, cy + 125);
      break;
    }

    case 'interactive_breadboard': {
      roundRectPath(ctx, cx - 220, cy - 92, 440, 184, 16);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Red & Blue power rails
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - 200, cy - 72);
      ctx.lineTo(cx + 200, cy - 72);
      ctx.stroke();

      ctx.strokeStyle = '#3b82f6';
      ctx.beginPath();
      ctx.moveTo(cx - 200, cy + 72);
      ctx.lineTo(cx + 200, cy + 72);
      ctx.stroke();

      // Center divider
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(cx - 208, cy - 6, 416, 12);

      // Pin holes
      ctx.fillStyle = '#334155';
      for (let col = -9; col <= 9; col++) {
        for (const rowY of [-46, -28, 28, 46]) {
          ctx.fillRect(cx + col * 20 - 3, cy + rowY - 3, 6, 6);
        }
      }

      // Jumper wires
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx - 120, cy - 72);
      ctx.bezierCurveTo(cx - 120, cy - 130, cx - 40, cy - 130, cx - 40, cy - 28);
      ctx.stroke();

      ctx.strokeStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(cx + 40, cy + 28);
      ctx.bezierCurveTo(cx + 60, cy + 125, cx + 140, cy + 125, cx + 140, cy + 72);
      ctx.stroke();

      // Glowing LED on board
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(cx + 10, cy - 28, 16, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'fluke_instruments': {
      // FLUKE Multimeter on left + Scope waveform on right
      roundRectPath(ctx, cx - 220, cy - 105, 165, 210, 20);
      ctx.fillStyle = '#f59e0b';
      ctx.fill();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 3;
      ctx.stroke();

      roundRectPath(ctx, cx - 200, cy - 86, 125, 58, 10);
      ctx.fillStyle = '#84cc16';
      ctx.fill();
      ctx.fillStyle = '#052e16';
      ctx.font = 'bold 26px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('470.0 Ω', cx - 138, cy - 57);

      // Dial
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(cx - 138, cy + 32, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 138, cy + 32);
      ctx.lineTo(cx - 114, cy + 10);
      ctx.stroke();

      // Oscilloscope Screen on right
      roundRectPath(ctx, cx - 20, cy - 105, 245, 210, 18);
      ctx.fillStyle = '#02120a';
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let px = 0; px <= 215; px += 4) {
        const waveY = cy - 18 + Math.sin(px * 0.08) * 38;
        if (px === 0) ctx.moveTo(cx - 5 + px, waveY);
        else ctx.lineTo(cx - 5 + px, waveY);
      }
      ctx.stroke();

      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let px = 0; px <= 215; px += 4) {
        const sqY = cy + 45 + (Math.sin(px * 0.08) >= 0 ? -18 : 18);
        if (px === 0) ctx.moveTo(cx - 5 + px, sqY);
        else ctx.lineTo(cx - 5 + px, sqY);
      }
      ctx.stroke();
      break;
    }

    case 'pid_control': {
      // Grid box
      const gx = cx - 220;
      const gy = cy - 95;
      const gw = 440;
      const gh = 190;
      roundRectPath(ctx, gx, gy, gw, gh, 16);
      ctx.fillStyle = '#030b1a';
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Setpoint dashed line
      ctx.save();
      ctx.setLineDash([10, 8]);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(gx + 24, gy + 58);
      ctx.lineTo(gx + gw - 24, gy + 58);
      ctx.stroke();
      ctx.restore();

      // Underdamped PID curve settling cleanly
      ctx.strokeStyle = '#00d2ff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      for (let t = 0; t <= gw - 48; t += 4) {
        const norm = t / (gw - 48);
        const resp = 1 - Math.exp(-5.2 * norm) * Math.cos(14 * norm);
        const py = gy + gh - 26 - resp * (gh - 84);
        if (t === 0) ctx.moveTo(gx + 24 + t, py);
        else ctx.lineTo(gx + 24 + t, py);
      }
      ctx.stroke();

      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 18px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Kp = 2.4   •   Ki = 0.85   •   Kd = 0.32', cx, gy + gh + 24);
      break;
    }

    case 'robotic_arm': {
      // Base platform
      roundRectPath(ctx, cx - 90, cy + 76, 180, 26, 8);
      ctx.fillStyle = '#1e3a8a';
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Arm links
      const j0 = { x: cx - 35, y: cy + 76 };
      const j1 = { x: cx - 95, y: cy - 12 };
      const j2 = { x: cx + 45, y: cy - 72 };
      const ee = { x: cx + 145, y: cy - 18 };

      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 20;
      ctx.beginPath();
      ctx.moveTo(j0.x, j0.y);
      ctx.lineTo(j1.x, j1.y);
      ctx.lineTo(j2.x, j2.y);
      ctx.stroke();

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(j2.x, j2.y);
      ctx.lineTo(ee.x, ee.y);
      ctx.stroke();

      // Gripper jaws
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(ee.x, ee.y);
      ctx.lineTo(ee.x + 28, ee.y - 18);
      ctx.moveTo(ee.x, ee.y);
      ctx.lineTo(ee.x + 28, ee.y + 18);
      ctx.stroke();

      // Joints
      for (const pt of [j0, j1, j2, ee]) {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 4;
        ctx.stroke();
      }

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 18px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('XYZ = (240, 115, 310) mm', cx + 15, cy + 125);
      break;
    }

    case 'rover_3d': {
      // 4-wheel RoverKit chassis in top-isometric floor + HC-SR04 waves + obstacle block
      ctx.strokeStyle = 'rgba(0, 210, 255, 0.22)';
      ctx.lineWidth = 1.5;
      for (let gx = -220; gx <= 220; gx += 44) {
        ctx.beginPath();
        ctx.moveTo(cx + gx, cy - 105);
        ctx.lineTo(cx + gx, cy + 95);
        ctx.stroke();
      }
      for (let gy = -90; gy <= 90; gy += 45) {
        ctx.beginPath();
        ctx.moveTo(cx - 220, cy + gy);
        ctx.lineTo(cx + 220, cy + gy);
        ctx.stroke();
      }

      // Rover wheels
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      for (const [wx, wy] of [
        [cx - 150, cy - 58],
        [cx - 50, cy - 58],
        [cx - 150, cy + 34],
        [cx - 50, cy + 34]
      ]) {
        roundRectPath(ctx, wx, wy, 42, 24, 6);
        ctx.fill();
        ctx.stroke();
      }

      // Rover body
      roundRectPath(ctx, cx - 155, cy - 36, 152, 72, 14);
      ctx.fillStyle = '#0284c7';
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Rover controller module
      roundRectPath(ctx, cx - 125, cy - 20, 76, 40, 8);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.stroke();

      // HC-SR04 Dual Sensor Eyes on front right
      roundRectPath(ctx, cx - 4, cy - 26, 22, 52, 6);
      ctx.fillStyle = '#0ea5e9';
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(cx + 7, cy - 11, 6, 0, Math.PI * 2);
      ctx.arc(cx + 7, cy + 11, 6, 0, Math.PI * 2);
      ctx.fill();

      // Ultrasonic waves hitting obstacle
      ctx.strokeStyle = '#00d2ff';
      ctx.lineWidth = 3.5;
      for (const r of [34, 60, 86]) {
        ctx.beginPath();
        ctx.arc(cx + 18, cy, r, -0.52, 0.52);
        ctx.stroke();
      }

      // Obstacle Cube
      roundRectPath(ctx, cx + 128, cy - 42, 84, 84, 12);
      ctx.fillStyle = '#f59e0b';
      ctx.fill();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#040915';
      ctx.font = '900 17px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('BOX', cx + 170, cy);

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 18px "JetBrains Mono", monospace';
      ctx.fillText('HC-SR04 DIST = 45 cm  •  3D ROVERKIT', cx, cy + 112);
      break;
    }

    case 'engineer_factory': {
      // Green cutting mat workbench background inside artwork frame
      roundRectPath(ctx, cx - 235, cy - 105, 470, 210, 14);
      ctx.fillStyle = '#0b826a';
      ctx.fill();
      ctx.strokeStyle = '#6ee7b7';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Metric mat grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 1;
      for (let gx = -210; gx <= 210; gx += 35) {
        ctx.beginPath();
        ctx.moveTo(cx + gx, cy - 102);
        ctx.lineTo(cx + gx, cy + 102);
        ctx.stroke();
      }
      for (let gy = -80; gy <= 80; gy += 40) {
        ctx.beginPath();
        ctx.moveTo(cx - 230, cy + gy);
        ctx.lineTo(cx + 230, cy + gy);
        ctx.stroke();
      }

      // 4 Yellow-rim wheels
      for (const [wx, wy] of [
        [cx - 102, cy - 72],
        [cx + 38, cy - 72],
        [cx - 102, cy + 44],
        [cx + 38, cy + 44],
      ]) {
        roundRectPath(ctx, wx, wy, 52, 26, 7);
        ctx.fillStyle = '#111827';
        ctx.fill();
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // 4 Yellow TT Motors inside chassis
      for (const [mx, my] of [
        [cx - 88, cy - 42],
        [cx + 42, cy - 42],
        [cx - 88, cy + 16],
        [cx + 42, cy + 16],
      ]) {
        roundRectPath(ctx, mx, my, 42, 24, 4);
        ctx.fillStyle = '#f59e0b';
        ctx.fill();
      }

      // Clear Acrylic Deck outline
      roundRectPath(ctx, cx - 125, cy - 44, 248, 88, 14);
      ctx.fillStyle = 'rgba(224, 242, 254, 0.28)';
      ctx.fill();
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Red L298N + Blue Arduino UNO
      roundRectPath(ctx, cx - 72, cy - 22, 46, 44, 6);
      ctx.fillStyle = '#dc2626';
      ctx.fill();
      roundRectPath(ctx, cx - 8, cy - 24, 64, 48, 6);
      ctx.fillStyle = '#0284c7';
      ctx.fill();

      // Curved Jumper Wire highlight
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(cx - 26, cy);
      ctx.bezierCurveTo(cx - 16, cy - 48, cx + 10, cy - 48, cx + 18, cy - 16);
      ctx.stroke();

      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 17px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('10-STEP BUILD • PARTS • WIRING • CODE • DRIVE', cx, cy + 124);
      break;
    }

    case 'academic_map': {
      // Connected 5-year academic node roadmap (Y1 -> Y2 -> Y3 -> Y4 -> Y5)
      const nodes = [
        { x: cx - 180, y: cy + 32, tag: 'Y1', sub: 'BASE' },
        { x: cx - 90, y: cy - 38, tag: 'Y2', sub: 'ELEC' },
        { x: cx, y: cy + 28, tag: 'Y3', sub: 'SENS' },
        { x: cx + 90, y: cy - 42, tag: 'Y4', sub: 'PLC' },
        { x: cx + 180, y: cy + 22, tag: 'Y5', sub: 'ROBO' }
      ];

      // Connecting glowing track
      ctx.strokeStyle = '#00d2ff';
      ctx.lineWidth = 5;
      ctx.beginPath();
      nodes.forEach((n, idx) => {
        if (idx === 0) ctx.moveTo(n.x, n.y);
        else ctx.lineTo(n.x, n.y);
      });
      ctx.stroke();

      // Year nodes
      nodes.forEach((n, idx) => {
        ctx.beginPath();
        ctx.arc(n.x, n.y, 32, 0, Math.PI * 2);
        ctx.fillStyle = idx === 4 ? '#f59e0b' : '#0b2a68';
        ctx.fill();
        ctx.strokeStyle = idx === 4 ? '#fde68a' : '#38bdf8';
        ctx.lineWidth = 3.5;
        ctx.stroke();

        ctx.fillStyle = idx === 4 ? '#040915' : '#ffffff';
        ctx.font = '900 20px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(n.tag, n.x, n.y - 6);

        ctx.fillStyle = idx === 4 ? '#451a03' : '#7dd3fc';
        ctx.font = 'bold 12px "JetBrains Mono", monospace';
        ctx.fillText(n.sub, n.x, n.y + 13);
      });

      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 18px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('5-YEAR MECHATRONICS ACADEMIC ROADMAP', cx, cy + 108);
      break;
    }

    case 'digital_library': {
      // 3 crisp square knowledge modules: PDF Book, Video Player, Reference Sheet
      // Left: Engineering Book
      roundRectPath(ctx, cx - 220, cy - 82, 132, 160, 14);
      ctx.fillStyle = '#0f2957';
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(cx - 202, cy - 58, 96, 14);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(cx - 202, cy - 30, 82, 8);
      ctx.fillRect(cx - 202, cy - 12, 90, 8);
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 18px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('E-BOOK', cx - 154, cy + 44);

      // Center: Video Lesson Card
      roundRectPath(ctx, cx - 66, cy - 92, 136, 178, 16);
      ctx.fillStyle = '#064e3b';
      ctx.fill();
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 2, cy - 18, 30, 0, Math.PI * 2);
      ctx.fillStyle = '#10b981';
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(cx - 6, cy - 32);
      ctx.lineTo(cx + 18, cy - 18);
      ctx.lineTo(cx - 6, cy - 4);
      ctx.closePath();
      ctx.fill();
      ctx.font = 'bold 18px "JetBrains Mono", monospace';
      ctx.fillText('VIDEO LAB', cx + 2, cy + 48);

      // Right: Reference Formulas Sheet
      roundRectPath(ctx, cx + 92, cy - 82, 132, 160, 14);
      ctx.fillStyle = '#1e1b4b';
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 19px "JetBrains Mono", monospace';
      ctx.fillText('V = I·R', cx + 158, cy - 36);
      ctx.fillText('f = 1/2πRC', cx + 158, cy + 2);
      ctx.fillStyle = '#a5b4fc';
      ctx.font = 'bold 16px "JetBrains Mono", monospace';
      ctx.fillText('DOCS & PDF', cx + 158, cy + 44);

      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 17px "JetBrains Mono", monospace';
      ctx.fillText('SQUARE WORKSPACE  •  LIBRARY & TOOLS', cx, cy + 114);
      break;
    }

    case 'plc_ladder': {
      // Left & Right Power Rails
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cx - 210, cy - 88);
      ctx.lineTo(cx - 210, cy + 88);
      ctx.moveTo(cx + 210, cy - 88);
      ctx.lineTo(cx + 210, cy + 88);
      ctx.stroke();

      // Rung 1 & Rung 2
      for (const ry of [cy - 44, cy + 44]) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx - 210, ry);
        ctx.lineTo(cx + 210, ry);
        ctx.stroke();

        // NO contact box
        roundRectPath(ctx, cx - 140, ry - 20, 68, 40, 8);
        ctx.fillStyle = '#071a42';
        ctx.fill();
        ctx.strokeStyle = '#22c55e';
        ctx.stroke();

        // Coil circle
        ctx.beginPath();
        ctx.arc(cx + 125, ry, 22, 0, Math.PI * 2);
        ctx.fillStyle = '#052e16';
        ctx.fill();
        ctx.strokeStyle = '#4ade80';
        ctx.stroke();
      }

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 17px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('I0.0', cx - 106, cy - 44);
      ctx.fillText('Q0.0', cx + 125, cy - 44);
      ctx.fillText('I0.1', cx - 106, cy + 44);
      ctx.fillText('M0.1', cx + 125, cy + 44);
      break;
    }

    case 'pneumatics_lab': {
      // Cylinder Barrel
      roundRectPath(ctx, cx - 210, cy - 48, 250, 96, 12);
      ctx.fillStyle = '#1e293b';
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Blue pressurized chamber
      ctx.fillStyle = 'rgba(0, 210, 255, 0.25)';
      ctx.fillRect(cx - 204, cy - 42, 130, 84);

      // Piston Head
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(cx - 74, cy - 42, 24, 84);

      // Piston Rod extending right
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(cx - 50, cy - 12, 235, 24);

      // End load block
      roundRectPath(ctx, cx + 180, cy - 34, 46, 68, 8);
      ctx.fillStyle = '#0284c7';
      ctx.fill();

      // Pressure gauge
      ctx.beginPath();
      ctx.arc(cx - 120, cy + 92, 28, 0, Math.PI * 2);
      ctx.fillStyle = '#020617';
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 18px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('6.0 BAR  •  F = 1178 N', cx + 25, cy + 98);
      break;
    }

    case 'arduino_uno': {
      // Teal Arduino UNO PCB
      roundRectPath(ctx, cx - 185, cy - 95, 340, 190, 16);
      ctx.fillStyle = '#0f766e';
      ctx.fill();
      ctx.strokeStyle = '#5eead4';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // USB Port
      roundRectPath(ctx, cx - 205, cy - 58, 55, 48, 6);
      ctx.fillStyle = '#cbd5e1';
      ctx.fill();

      // ATmega328P DIP Chip
      roundRectPath(ctx, cx - 40, cy + 5, 135, 40, 6);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Pin Header strips
      ctx.fillStyle = '#020617';
      ctx.fillRect(cx - 110, cy - 82, 225, 16);
      ctx.fillRect(cx - 80, cy + 66, 195, 16);

      // Ultrasonic waves on right
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3.5;
      for (const r of [24, 42, 60]) {
        ctx.beginPath();
        ctx.arc(cx + 155, cy, r, -0.6, 0.6);
        ctx.stroke();
      }

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('ARDUINO UNO  •  PWM + C++', cx - 15, cy - 28);
      break;
    }

    case 'ai_reports': {
      // Left: Neural AI Core; Right: Official PDF Report Sheet
      ctx.strokeStyle = '#a78bfa';
      ctx.lineWidth = 2.5;
      const nodes = [
        { x: cx - 165, y: cy - 52 },
        { x: cx - 165, y: cy + 52 },
        { x: cx - 80, y: cy },
        { x: cx - 125, y: cy - 82 },
        { x: cx - 125, y: cy + 82 }
      ];
      for (const a of nodes) {
        for (const b of nodes) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      for (const n of nodes) {
        ctx.beginPath();
        ctx.arc(n.x, n.y, 14, 0, Math.PI * 2);
        ctx.fillStyle = '#7c3aed';
        ctx.fill();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      // Report Page
      roundRectPath(ctx, cx + 10, cy - 95, 165, 190, 14);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(cx + 32, cy - 66, 120, 14);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(cx + 32, cy - 36, 100, 9);
      ctx.fillRect(cx + 32, cy - 16, 118, 9);
      ctx.fillRect(cx + 32, cy + 4, 92, 9);

      // PDF pill badge
      roundRectPath(ctx, cx + 46, cy + 36, 92, 34, 8);
      ctx.fillStyle = '#0055ea';
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 18px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('PDF ✓', cx + 92, cy + 53);
      break;
    }
  }

  // Subtle corner tech tag
  ctx.fillStyle = secondary;
  ctx.font = 'bold 15px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText('LAB MODULE // YEMEN', x + 24, y + h - 16);

  ctx.restore();
}

export async function renderServicePosterDataUrl(
  service: PlatformServiceItem,
  options: { format: PosterFormat; theme: PosterTheme }
): Promise<string> {
  if (typeof document !== 'undefined' && document.fonts) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font readiness failure
    }
  }

  const isStory = options.format === 'story';
  const isLandscape = options.format === 'landscape';
  const isRoyal = options.theme === 'royal';
  const W = isLandscape ? 1200 : 1080;
  const H = isStory ? 1920 : isLandscape ? 628 : 1080;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // 1. Background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  if (isRoyal) {
    bgGrad.addColorStop(0, '#040b1d');
    bgGrad.addColorStop(0.5, '#081b45');
    bgGrad.addColorStop(1, '#040915');
  } else {
    bgGrad.addColorStop(0, '#f4f8ff');
    bgGrad.addColorStop(0.5, '#ffffff');
    bgGrad.addColorStop(1, '#e8f1ff');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  drawEngineeringGrid(ctx, W, H, isRoyal);

  // Outer ambient corner glows
  const g1 = ctx.createRadialGradient(W * 0.9, H * 0.1, 10, W * 0.9, H * 0.1, 440);
  g1.addColorStop(0, isRoyal ? 'rgba(0, 210, 255, 0.20)' : 'rgba(0, 136, 255, 0.14)');
  g1.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, W, H);

  const g2 = ctx.createRadialGradient(W * 0.12, H * 0.88, 10, W * 0.12, H * 0.88, 420);
  g2.addColorStop(0, isRoyal ? 'rgba(245, 158, 11, 0.18)' : 'rgba(245, 158, 11, 0.16)');
  g2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, W, H);

  // Outer sleek border frame
  roundRectPath(ctx, 26, 26, W - 52, H - 52, 34);
  ctx.lineWidth = 3;
  ctx.strokeStyle = isRoyal ? 'rgba(0, 210, 255, 0.35)' : 'rgba(0, 85, 234, 0.22)';
  ctx.stroke();

  if (isLandscape) {
    // Landscape Sponsored Banner Layout (1200x628)
    const padX = 48;
    const headerY = 38;
    const logoSize = 84;
    const logoCenterX = W - padX - logoSize / 2;
    const logoCenterY = headerY + logoSize / 2;

    const logoImg = await loadLogoImage();
    ctx.save();
    ctx.beginPath();
    ctx.arc(logoCenterX, logoCenterY, logoSize / 2 + 4, 0, Math.PI * 2);
    ctx.fillStyle = '#f59e0b';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(logoCenterX, logoCenterY, logoSize / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(logoCenterX - logoSize / 2, logoCenterY - logoSize / 2, logoSize, logoSize);
    if (logoImg) {
      ctx.drawImage(logoImg, logoCenterX - logoSize / 2, logoCenterY - logoSize / 2, logoSize, logoSize);
    }
    ctx.restore();

    // Left artwork card (480x360)
    const artX = padX;
    const artY = 50;
    const artW = 490;
    const artH = 385;
    drawServiceArtwork(
      ctx,
      service.id,
      artX,
      artY,
      artW,
      artH,
      service.accentHex,
      service.secondaryHex,
      isRoyal
    );

    // Right column text
    const colRightX = W - padX - logoSize - 18;
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillStyle = isRoyal ? '#ffffff' : '#0f172a';
    ctx.font = '900 24px "Cairo", "Noto Sans Arabic", sans-serif';
    ctx.fillText('المختبرات والمعامل الذكيه في اليمن', colRightX, headerY + 6);

    ctx.fillStyle = isRoyal ? '#38bdf8' : '#0055ea';
    ctx.font = '700 17px "Cairo", "Noto Sans Arabic", sans-serif';
    ctx.fillText(`إعلان ممول • ${service.badge}`, colRightX, headerY + 42);

    const maxTextW = W - padX - (artX + artW + 36);
    let cy = headerY + logoSize + 24;
    ctx.fillStyle = isRoyal ? '#fbbf24' : '#0055ea';
    ctx.font = '900 32px "Cairo", "Noto Sans Arabic", sans-serif';
    for (const line of wrapTextLines(ctx, service.title, maxTextW).slice(0, 2)) {
      ctx.fillText(line, W - padX, cy);
      cy += 42;
    }

    cy += 8;
    ctx.fillStyle = isRoyal ? '#cbd5e1' : '#334155';
    ctx.font = '600 19px "Cairo", "Noto Sans Arabic", sans-serif';
    for (const line of wrapTextLines(ctx, service.summary, maxTextW).slice(0, 3)) {
      ctx.fillText(line, W - padX, cy);
      cy += 28;
    }

    // Highlight bullets compact
    cy += 12;
    for (const point of service.highlights.slice(0, 2)) {
      ctx.fillStyle = isRoyal ? '#e2e8f0' : '#0f172a';
      ctx.font = '700 17px "Cairo", "Noto Sans Arabic", sans-serif';
      ctx.fillText(`✅ ${point}`, W - padX, cy);
      cy += 28;
    }

    // Bottom Sponsored CTA Bar
    const ctaY = H - 40 - 94;
    roundRectPath(ctx, padX, ctaY, W - padX * 2, 94, 20);
    const ctaGrad = ctx.createLinearGradient(padX, ctaY, W - padX, ctaY + 94);
    ctaGrad.addColorStop(0, '#0055ea');
    ctaGrad.addColorStop(1, '#0284c7');
    ctx.fillStyle = ctaGrad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#38bdf8';
    ctx.stroke();

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#fde68a';
    ctx.font = '800 22px "Cairo", "Noto Sans Arabic", sans-serif';
    ctx.fillText('🚀 تجربة مجانية كاملة 24 ساعة لجميع طلاب الهندسة في اليمن', W - padX - 24, ctaY + 16);

    ctx.direction = 'ltr';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText('https://engaseel-lab.online', W - padX - 24, ctaY + 52);

    const waW = 270;
    const waH = 56;
    const waX = padX + 22;
    const waY = ctaY + 19;
    roundRectPath(ctx, waX, waY, waW, waH, 14);
    ctx.fillStyle = '#25D366';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#04130a';
    ctx.font = '900 23px "JetBrains Mono", monospace';
    ctx.fillText('WA: 785500075', waX + waW / 2, waY + waH / 2 + 1);

    return canvas.toDataURL('image/png', 1.0);
  }

  // 2. Top Brand Header with Circular Logo
  const padX = 64;
  const headerY = isStory ? 84 : 62;
  const logoSize = isStory ? 132 : 108;
  const logoCenterX = W - padX - logoSize / 2;
  const logoCenterY = headerY + logoSize / 2;

  const logoImg = await loadLogoImage();
  ctx.save();
  // Golden halo behind logo
  ctx.beginPath();
  ctx.arc(logoCenterX, logoCenterY, logoSize / 2 + 5, 0, Math.PI * 2);
  ctx.fillStyle = '#f59e0b';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(logoCenterX, logoCenterY, logoSize / 2, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(logoCenterX - logoSize / 2, logoCenterY - logoSize / 2, logoSize, logoSize);
  if (logoImg) {
    ctx.drawImage(
      logoImg,
      logoCenterX - logoSize / 2,
      logoCenterY - logoSize / 2,
      logoSize,
      logoSize
    );
  }
  ctx.restore();

  // Platform Name next to logo (RTL right-aligned)
  const textRightX = W - padX - logoSize - 24;
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';

  ctx.fillStyle = isRoyal ? '#ffffff' : '#0f172a';
  ctx.font = `900 ${isStory ? 34 : 29}px "Cairo", "Noto Sans Arabic", sans-serif`;
  ctx.fillText('المختبرات والمعامل الذكيه في اليمن', textRightX, headerY + 8);

  ctx.fillStyle = isRoyal ? '#38bdf8' : '#0055ea';
  ctx.font = `700 ${isStory ? 22 : 19}px "Cairo", "Noto Sans Arabic", sans-serif`;
  ctx.fillText('منصة المحاكاة الأولى لمهندسي الميكاترونكس', textRightX, headerY + (isStory ? 54 : 46));

  // Service category pill on left
  ctx.direction = 'ltr';
  const pillW = 240;
  const pillH = 44;
  const pillX = padX;
  const pillY = headerY + 18;
  roundRectPath(ctx, pillX, pillY, pillW, pillH, 22);
  ctx.fillStyle = isRoyal ? 'rgba(245, 158, 11, 0.16)' : '#fef3c7';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#f59e0b';
  ctx.stroke();

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isRoyal ? '#fbbf24' : '#b45309';
  ctx.font = '800 20px "Cairo", "Noto Sans Arabic", sans-serif';
  ctx.fillText(service.badge, pillX + pillW / 2, pillY + pillH / 2 + 1);

  // 3. Main Service Title & Summary
  const titleY = headerY + logoSize + (isStory ? 54 : 30);
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';

  ctx.fillStyle = isRoyal ? '#fbbf24' : '#0055ea';
  ctx.font = `900 ${isStory ? 50 : 42}px "Cairo", "Noto Sans Arabic", sans-serif`;
  const titleLines = wrapTextLines(ctx, service.title, W - padX * 2);
  let cursorY = titleY;
  for (const line of titleLines) {
    ctx.fillText(line, W - padX, cursorY);
    cursorY += isStory ? 66 : 54;
  }

  ctx.fillStyle = isRoyal ? '#cbd5e1' : '#334155';
  ctx.font = `600 ${isStory ? 28 : 23}px "Cairo", "Noto Sans Arabic", sans-serif`;
  const summaryLines = wrapTextLines(ctx, service.summary, W - padX * 2);
  cursorY += 6;
  for (const line of summaryLines) {
    ctx.fillText(line, W - padX, cursorY);
    cursorY += isStory ? 42 : 34;
  }

  // 4. Custom Vector Artwork Area
  const artX = padX;
  const artY = cursorY + (isStory ? 36 : 20);
  const artW = W - padX * 2;
  const artH = isStory ? 510 : 285;
  drawServiceArtwork(
    ctx,
    service.id,
    artX,
    artY,
    artW,
    artH,
    service.accentHex,
    service.secondaryHex,
    isRoyal
  );

  // 5. Three Selling Points / Highlights
  let listY = artY + artH + (isStory ? 44 : 24);
  for (const point of service.highlights) {
    const itemH = isStory ? 76 : 54;
    roundRectPath(ctx, padX, listY, W - padX * 2, itemH, 16);
    ctx.fillStyle = isRoyal ? 'rgba(15, 32, 72, 0.85)' : '#ffffff';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = isRoyal ? 'rgba(0, 210, 255, 0.25)' : '#cbd5e1';
    ctx.stroke();

    // Check circle
    const checkX = W - padX - 32;
    const checkY = listY + itemH / 2;
    ctx.beginPath();
    ctx.arc(checkX, checkY, 14, 0, Math.PI * 2);
    ctx.fillStyle = '#10b981';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(checkX - 6, checkY);
    ctx.lineTo(checkX - 1, checkY + 5);
    ctx.lineTo(checkX + 7, checkY - 5);
    ctx.stroke();

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isRoyal ? '#f8fafc' : '#0f172a';
    ctx.font = `700 ${isStory ? 26 : 22}px "Cairo", "Noto Sans Arabic", sans-serif`;
    ctx.fillText(point, checkX - 24, checkY + 1);

    listY += itemH + (isStory ? 18 : 11);
  }

  // 6. Bottom CTA Bar (WhatsApp + 24h Trial + Website)
  const footerH = isStory ? 170 : 112;
  const footerY = H - 46 - footerH;
  roundRectPath(ctx, padX, footerY, W - padX * 2, footerH, 24);
  const ctaGrad = ctx.createLinearGradient(padX, footerY, W - padX, footerY + footerH);
  ctaGrad.addColorStop(0, '#0055ea');
  ctaGrad.addColorStop(1, '#0284c7');
  ctx.fillStyle = ctaGrad;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#38bdf8';
  ctx.stroke();

  if (isStory) {
    // Story stacked CTA
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde68a';
    ctx.font = '800 28px "Cairo", "Noto Sans Arabic", sans-serif';
    ctx.fillText('🚀 تجربة مجانية كاملة لمدة 24 ساعة فور الدخول', W / 2, footerY + 46);

    ctx.direction = 'ltr';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 32px "JetBrains Mono", monospace';
    ctx.fillText('WhatsApp: 785500075  |  engaseel-lab.online', W / 2, footerY + 114);
  } else {
    // Square side-by-side CTA
    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#fde68a';
    ctx.font = '800 23px "Cairo", "Noto Sans Arabic", sans-serif';
    ctx.fillText('🚀 جرّب المنصة مجاناً لمدة 24 ساعة الآن!', W - padX - 28, footerY + 22);

    ctx.direction = 'ltr';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText('https://engaseel-lab.online', W - padX - 28, footerY + 62);

    // Green WhatsApp Badge inside footer left
    const waW = 285;
    const waH = 66;
    const waX = padX + 24;
    const waY = footerY + (footerH - waH) / 2;
    roundRectPath(ctx, waX, waY, waW, waH, 16);
    ctx.fillStyle = '#25D366';
    ctx.fill();

    ctx.direction = 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#04130a';
    ctx.font = '900 26px "JetBrains Mono", monospace';
    ctx.fillText('WA: 785500075', waX + waW / 2, waY + waH / 2 + 1);
  }

  return canvas.toDataURL('image/png', 1.0);
}
