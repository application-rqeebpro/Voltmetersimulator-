export type RoverLanguage = 'javascript' | 'cpp';

export type RoverDriveCommand = 'idle' | 'forward' | 'backward' | 'left' | 'right';

export interface ArenaObstacle {
  id: string;
  label: string;
  x: number;
  z: number;
  width: number;
  height: number;
  depth: number;
  color: string;
}

export interface RoverTelemetry {
  x: number;
  z: number;
  yawDeg: number;
  distanceCm: number;
  speedCmPerSec: number;
  isBlocked: boolean;
  hitObstacleId: string | null;
  activeMotion: RoverDriveCommand;
}

export interface RoverCodePreset {
  id: string;
  title: string;
  language: RoverLanguage;
  code: string;
}

export const ARENA_HALF_SIZE = 11.4;
export const ROVER_SENSOR_OFFSET_Z = 0.68;
export const ROVER_HALF_WIDTH = 0.38;
export const CM_PER_METER = 50; // 1.0 world unit = 50 cm (e.g., 0.90m => 45 cm)
export const HCSR04_MAX_CM = 300;
export const HCSR04_STOP_THRESHOLD_CM = 25;

export const DEFAULT_ARENA_OBSTACLES: ArenaObstacle[] = [
  { id: 'obs_front', label: 'صندوق الاختبار الأمامي', x: 0, z: -2.45, width: 1.15, height: 0.95, depth: 1.15, color: '#f59e0b' },
  { id: 'obs_ne', label: 'عائق المنطقة الشمالية الشرقية', x: 3.4, z: -4.2, width: 1.35, height: 1.25, depth: 1.35, color: '#0284c7' },
  { id: 'obs_nw', label: 'عائق المنطقة الشمالية الغربية', x: -3.6, z: -3.5, width: 1.2, height: 1.05, depth: 1.2, color: '#ef4444' },
  { id: 'obs_e', label: 'مكعب صناعي شرقي', x: 5.2, z: 0.8, width: 1.5, height: 1.4, depth: 1.1, color: '#10b981' },
  { id: 'obs_w', label: 'مكعب صناعي غربي', x: -5.0, z: 1.6, width: 1.25, height: 1.15, depth: 1.4, color: '#8b5cf6' },
  { id: 'obs_se', label: 'حاجز جنوبي شرقي', x: 3.2, z: 4.8, width: 1.3, height: 0.9, depth: 1.3, color: '#f97316' },
  { id: 'obs_sw', label: 'حاجز جنوبي غربي', x: -3.4, z: 4.9, width: 1.2, height: 1.0, depth: 1.2, color: '#06b6d4' },
  { id: 'obs_far_n', label: 'هدف نهاية المسار', x: 0.4, z: -7.6, width: 1.6, height: 1.3, depth: 1.2, color: '#eab308' },
];

export const ROVER_CODE_PRESETS: RoverCodePreset[] = [
  {
    id: 'avoid_js',
    title: 'تجنب العوائق التلقائي (JavaScript)',
    language: 'javascript',
    code: `// تحكم بالروبوت وتفادى العوائق باستخدام حساس المسافة HC-SR04
log("بدء مهمة استكشاف الروبوت...");

for (let step = 0; step < 4; step++) {
  const dist = getDistance();
  log("قراءة الحساس الحالية: " + dist + " cm");

  if (dist > 35) {
    moveForward(1200);
  } else {
    log("عائق قريب! الانعطاف لتجنب التصادم");
    moveBackward(450);
    turnRight(700);
  }
}

stop();
log("انتهت جولة الملاحة بنجاح.");`,
  },
  {
    id: 'hcsr04_cpp',
    title: 'برمجة حساس HC-SR04 بلغة الأردوينو (C++)',
    language: 'cpp',
    code: `// كود محاكاة Arduino C++ للتحكم بعجلات الروبوت وحساس المسافة
void setup() {
  Serial.println("تم تشغيل نظام الروبوت HC-SR04");
}

void loop() {
  int distance = getDistance();
  Serial.println("المسافة المقاسة: " + distance + " cm");

  if (distance <= 30) {
    Serial.println("توقف! عائق أمام الروبوت");
    stop();
    delay(350);
    moveBackward(500);
    turnLeft(680);
  } else {
    moveForward(800);
  }
}`,
  },
  {
    id: 'square_patrol',
    title: 'مسار مربع هندسي (JavaScript)',
    language: 'javascript',
    code: `// تنفيذ مسار هندسي منتظم
log("بدء المسار المربع للروبوت");

turnLeft(620);
moveForward(1400);
turnRight(650);
moveForward(1500);
turnRight(650);
moveForward(1400);
stop();

log("تم إتمام المسار وتوقف المحركات.");`,
  },
];

/**
 * Ray-AABB intersection in XZ plane starting at (ox, oz) along unit dir (dx, dz).
 * Returns distance in world meters, or Infinity if no hit.
 */
function intersectRayAABB2D(
  ox: number,
  oz: number,
  dx: number,
  dz: number,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number
): number {
  let tmin = -Infinity;
  let tmax = Infinity;

  if (Math.abs(dx) < 1e-7) {
    if (ox < minX || ox > maxX) return Infinity;
  } else {
    const tx1 = (minX - ox) / dx;
    const tx2 = (maxX - ox) / dx;
    tmin = Math.max(tmin, Math.min(tx1, tx2));
    tmax = Math.min(tmax, Math.max(tx1, tx2));
  }

  if (Math.abs(dz) < 1e-7) {
    if (oz < minZ || oz > maxZ) return Infinity;
  } else {
    const tz1 = (minZ - oz) / dz;
    const tz2 = (maxZ - oz) / dz;
    tmin = Math.max(tmin, Math.min(tz1, tz2));
    tmax = Math.min(tmax, Math.max(tz1, tz2));
  }

  if (tmax >= Math.max(0, tmin) && tmax > 0) {
    return Math.max(0, tmin);
  }
  return Infinity;
}

/**
 * Computes forward HC-SR04 ultrasonic sensor reading (cm) using 3 parallel rays
 * across the front width of the rover against all cube obstacles & arena bounds.
 */
export function computeForwardObstacleDistance(
  roverX: number,
  roverZ: number,
  roverYaw: number,
  obstacles: ArenaObstacle[],
  arenaHalfSize = ARENA_HALF_SIZE
): { distanceCm: number; hitObstacleId: string | null } {
  // Local -Z is forward. Rotate (0, 0, -1) by Y=yaw => (-sin(yaw), 0, -cos(yaw))
  const fx = -Math.sin(roverYaw);
  const fz = -Math.cos(roverYaw);
  // Local +X is right. Rotate (1, 0, 0) by Y=yaw => (cos(yaw), 0, -sin(yaw))
  const rx = Math.cos(roverYaw);
  const rz = -Math.sin(roverYaw);

  const lateralOffsets = [-ROVER_HALF_WIDTH, 0, ROVER_HALF_WIDTH];
  let bestDistMeters = HCSR04_MAX_CM / CM_PER_METER;
  let hitObstacleId: string | null = null;

  for (let i = 0; i < lateralOffsets.length; i++) {
    const lat = lateralOffsets[i];
    const ox = roverX + fx * ROVER_SENSOR_OFFSET_Z + rx * lat;
    const oz = roverZ + fz * ROVER_SENSOR_OFFSET_Z + rz * lat;

    // Check arena boundary walls
    if (fx > 1e-5) {
      const t = (arenaHalfSize - ox) / fx;
      if (t >= 0 && t < bestDistMeters) {
        bestDistMeters = t;
        hitObstacleId = 'arena_wall';
      }
    } else if (fx < -1e-5) {
      const t = (-arenaHalfSize - ox) / fx;
      if (t >= 0 && t < bestDistMeters) {
        bestDistMeters = t;
        hitObstacleId = 'arena_wall';
      }
    }

    if (fz > 1e-5) {
      const t = (arenaHalfSize - oz) / fz;
      if (t >= 0 && t < bestDistMeters) {
        bestDistMeters = t;
        hitObstacleId = 'arena_wall';
      }
    } else if (fz < -1e-5) {
      const t = (-arenaHalfSize - oz) / fz;
      if (t >= 0 && t < bestDistMeters) {
        bestDistMeters = t;
        hitObstacleId = 'arena_wall';
      }
    }

    // Check cube obstacles
    for (let j = 0; j < obstacles.length; j++) {
      const obs = obstacles[j];
      const hw = obs.width * 0.5;
      const hd = obs.depth * 0.5;
      const t = intersectRayAABB2D(
        ox,
        oz,
        fx,
        fz,
        obs.x - hw,
        obs.x + hw,
        obs.z - hd,
        obs.z + hd
      );
      if (t < bestDistMeters) {
        bestDistMeters = t;
        hitObstacleId = obs.id;
      }
    }
  }

  const distanceCm = Math.max(0, Math.min(HCSR04_MAX_CM, Math.round(bestDistMeters * CM_PER_METER)));
  return { distanceCm, hitObstacleId };
}

/**
 * Checks if a candidate rover center (cx, cz) overlaps any obstacle or escapes arena bounds.
 */
export function isRoverColliding(
  cx: number,
  cz: number,
  obstacles: ArenaObstacle[],
  arenaHalfSize = ARENA_HALF_SIZE
): boolean {
  const margin = 0.62;
  if (Math.abs(cx) > arenaHalfSize - margin || Math.abs(cz) > arenaHalfSize - margin) {
    return true;
  }
  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    const hw = obs.width * 0.5 + 0.52;
    const hd = obs.depth * 0.5 + 0.52;
    if (Math.abs(cx - obs.x) < hw && Math.abs(cz - obs.z) < hd) {
      return true;
    }
  }
  return false;
}

export interface RoverScriptApi {
  moveForward: (ms?: number) => Promise<void>;
  moveBackward: (ms?: number) => Promise<void>;
  turnLeft: (ms?: number) => Promise<void>;
  turnRight: (ms?: number) => Promise<void>;
  stop: () => Promise<void>;
  delay: (ms?: number) => Promise<void>;
  getDistance: () => number;
  log: (message: unknown) => void;
}

/**
 * Lightweight transpiler turning Arduino-style C++ or synchronous-looking JS
 * into cancellable async JS with loop safeguards.
 */
export function transpileRoverCode(rawCode: string, language: RoverLanguage): string {
  let code = rawCode;

  if (language === 'cpp') {
    // Strip #include / #define lines
    code = code.replace(/^\s*#(include|define).*$/gm, '');
    // Convert Serial.println(...) / Serial.print(...) -> log(...)
    code = code.replace(/\bSerial\.println\s*\(/g, 'log(');
    code = code.replace(/\bSerial\.print\s*\(/g, 'log(');
    // Convert basic C++ typed variable declarations to let
    code = code.replace(/\b(?:const\s+)?(?:int|long|float|double|bool|boolean|String|unsigned\s+int|char)\s+([A-Za-z_]\w*)\s*=/g, 'let $1 =');
    code = code.replace(/\b(?:int|long|float|double|bool|boolean|String)\s+([A-Za-z_]\w*)\s*;/g, 'let $1;');
    // Convert void setup() / void loop() -> async function setup() / async function loop()
    code = code.replace(/\bvoid\s+setup\s*\(\s*\)/g, 'async function setup()');
    code = code.replace(/\bvoid\s+loop\s*\(\s*\)/g, 'async function loop()');
    // Append runner invoking setup() and bounded loop() if defined
    code += `
if (typeof setup === 'function') { await setup(); }
if (typeof loop === 'function') {
  for (let __iter = 0; __iter < 200; __iter++) {
    await __tick();
    await loop();
    await delay(80);
  }
}`;
  }

  // Inject await before rover motion/delay commands unless already preceded by await
  const asyncFns = [
    'moveForward',
    'forward',
    'moveBackward',
    'backward',
    'turnLeft',
    'left',
    'turnRight',
    'right',
    'stop',
    'delay',
    'wait',
  ];
  const fnPattern = new RegExp(`(?<!await\\s+)\\b(${asyncFns.join('|')})\\s*\\(`, 'g');
  code = code.replace(fnPattern, 'await $1(');

  // Inject loop yield guard so while(true) / for(;;) can be aborted cleanly
  code = code.replace(/\b(while\s*\([^)]*\)\s*\{)/g, '$1 await __tick();');
  code = code.replace(/\b(for\s*\([^)]*\)\s*\{)/g, '$1 await __tick();');

  return code;
}

export async function executeRoverScript(
  rawCode: string,
  language: RoverLanguage,
  api: RoverScriptApi,
  signal: AbortSignal
): Promise<void> {
  const body = transpileRoverCode(rawCode, language);

  const checkAborted = () => {
    if (signal.aborted) {
      throw new DOMException('Script aborted', 'AbortError');
    }
  };

  const __tick = async () => {
    checkAborted();
    await new Promise<void>((resolve) => setTimeout(resolve, 16));
    checkAborted();
  };

  const wrappedInvoke = async (fn: (ms?: number) => Promise<void>, ms?: number) => {
    checkAborted();
    await fn(ms);
    checkAborted();
  };

  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  const compiled = new AsyncFunction(
    'moveForward',
    'forward',
    'moveBackward',
    'backward',
    'turnLeft',
    'left',
    'turnRight',
    'right',
    'stop',
    'delay',
    'wait',
    'getDistance',
    'log',
    'console',
    '__tick',
    `'use strict';\n${body}`
  );

  await compiled(
    (ms?: number) => wrappedInvoke(api.moveForward, ms),
    (ms?: number) => wrappedInvoke(api.moveForward, ms),
    (ms?: number) => wrappedInvoke(api.moveBackward, ms),
    (ms?: number) => wrappedInvoke(api.moveBackward, ms),
    (ms?: number) => wrappedInvoke(api.turnLeft, ms),
    (ms?: number) => wrappedInvoke(api.turnLeft, ms),
    (ms?: number) => wrappedInvoke(api.turnRight, ms),
    (ms?: number) => wrappedInvoke(api.turnRight, ms),
    async () => {
      checkAborted();
      await api.stop();
    },
    (ms?: number) => wrappedInvoke(api.delay, ms),
    (ms?: number) => wrappedInvoke(api.delay, ms),
    () => {
      checkAborted();
      return api.getDistance();
    },
    (msg: unknown) => {
      checkAborted();
      api.log(msg);
    },
    {
      log: (...args: unknown[]) => api.log(args.map((a) => String(a)).join(' ')),
      warn: (...args: unknown[]) => api.log(args.map((a) => String(a)).join(' ')),
      error: (...args: unknown[]) => api.log(args.map((a) => String(a)).join(' ')),
    },
    __tick
  );
}
