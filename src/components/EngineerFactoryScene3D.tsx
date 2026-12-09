import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Grid, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  ARENA_HALF_SIZE,
  ArenaObstacle,
  CM_PER_METER,
  HCSR04_STOP_THRESHOLD_CM,
  RoverDriveCommand,
  RoverTelemetry,
  computeForwardObstacleDistance,
  isRoverColliding,
} from '../utils/roverScriptEngine';
import { FactoryPartId, FACTORY_STEPS } from '../data/engineerFactoryData';

export type FactoryDriveObstacle = ArenaObstacle & {
  shape?: 'box' | 'cylinder';
};

export const FACTORY_DRIVE_OBSTACLES: FactoryDriveObstacle[] = [
  { id: 'obs_cyl_front', label: 'أسطوانة الاختبار البرتقالية', x: -0.95, z: -2.45, width: 1.05, height: 0.92, depth: 1.05, color: '#ea580c', shape: 'cylinder' },
  { id: 'obs_box_ne', label: 'عائق المنطقة الشمالية', x: 2.6, z: -3.6, width: 1.25, height: 1.05, depth: 1.25, color: '#0284c7', shape: 'box' },
  { id: 'obs_cyl_nw', label: 'برج اختبار غربي', x: -3.8, z: -3.2, width: 1.1, height: 1.15, depth: 1.1, color: '#f59e0b', shape: 'cylinder' },
  { id: 'obs_box_e', label: 'مكعب صناعي شرقي', x: 4.8, z: 0.9, width: 1.35, height: 1.2, depth: 1.1, color: '#10b981', shape: 'box' },
  { id: 'obs_box_w', label: 'مكعب صناعي غربي', x: -4.8, z: 1.8, width: 1.2, height: 1.05, depth: 1.3, color: '#6366f1', shape: 'box' },
  { id: 'obs_cyl_se', label: 'أسطوانة جنوبية', x: 3.1, z: 4.6, width: 1.15, height: 0.95, depth: 1.15, color: '#ef4444', shape: 'cylinder' },
];

export type FactoryCameraMode = 'auto' | 'follow' | 'top' | 'orbit';

export interface FactoryMotionInput {
  command: RoverDriveCommand;
  speedMultiplier: number;
}

interface EngineerFactoryScene3DProps {
  stepIndex: number; // 0..9
  selectedPartId: FactoryPartId | null;
  onSelectPart: (partId: FactoryPartId) => void;
  cameraMode: FactoryCameraMode;
  cameraResetTrigger: number;
  motionRef: React.MutableRefObject<FactoryMotionInput>;
  telemetryRef: React.MutableRefObject<RoverTelemetry>;
  driveResetCounter: number;
  onTelemetryUpdate: (telemetry: RoverTelemetry) => void;
  onObstacleAutoStop: (distanceCm: number, hitObstacleId: string | null) => void;
}

const _camPos = new THREE.Vector3();
const _camLook = new THREE.Vector3();
const _targetVec = new THREE.Vector3();

function hasWebGLContext(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

function detectSoftwareWebGL(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|softpipe/i.test(renderer);
  } catch {
    return false;
  }
}

class CanvasErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function dampVec3(
  obj: THREE.Object3D | null,
  tx: number,
  ty: number,
  tz: number,
  lambda: number,
  dt: number
) {
  if (!obj) return;
  obj.position.x = THREE.MathUtils.damp(obj.position.x, tx, lambda, dt);
  obj.position.y = THREE.MathUtils.damp(obj.position.y, ty, lambda, dt);
  obj.position.z = THREE.MathUtils.damp(obj.position.z, tz, lambda, dt);
}

function dampRot(
  obj: THREE.Object3D | null,
  rx: number,
  ry: number,
  rz: number,
  lambda: number,
  dt: number
) {
  if (!obj) return;
  obj.rotation.x = THREE.MathUtils.damp(obj.rotation.x, rx, lambda, dt);
  obj.rotation.y = THREE.MathUtils.damp(obj.rotation.y, ry, lambda, dt);
  obj.rotation.z = THREE.MathUtils.damp(obj.rotation.z, rz, lambda, dt);
}

interface WireSpec {
  id: string;
  color: string;
  points: [number, number, number][];
}

const JUMPER_WIRE_SPECS: WireSpec[] = [
  // Battery (+) Red to L298N 12V
  {
    id: 'w_bat_red',
    color: '#ef4444',
    points: [
      [0.14, 0.56, 0.36],
      [0.24, 0.68, 0.25],
      [0.2, 0.48, 0.16],
    ],
  },
  // Battery (-) Black to L298N GND
  {
    id: 'w_bat_blk',
    color: '#1e293b',
    points: [
      [-0.14, 0.56, 0.36],
      [-0.22, 0.68, 0.24],
      [0.12, 0.48, 0.16],
    ],
  },
  // L298N 5V -> Arduino 5V (Orange)
  {
    id: 'w_l298_uno_5v',
    color: '#f97316',
    points: [
      [0.05, 0.48, 0.16],
      [0.12, 0.72, 0.04],
      [0.16, 0.62, -0.05],
    ],
  },
  // Arduino D5/D6 -> L298N IN1/IN2 (Blue)
  {
    id: 'w_uno_in1',
    color: '#0ea5e9',
    points: [
      [-0.17, 0.62, -0.14],
      [-0.28, 0.78, -0.02],
      [-0.08, 0.48, 0.18],
    ],
  },
  // Arduino D9/D10 -> L298N IN3/IN4 (Purple)
  {
    id: 'w_uno_in3',
    color: '#a855f7',
    points: [
      [-0.17, 0.62, -0.06],
      [-0.25, 0.74, 0.06],
      [-0.01, 0.48, 0.18],
    ],
  },
  // Arduino D12 -> HC-SR04 TRIG (Green)
  {
    id: 'w_uno_trig',
    color: '#22c55e',
    points: [
      [-0.17, 0.62, -0.22],
      [-0.12, 0.72, -0.45],
      [-0.02, 0.45, -0.68],
    ],
  },
  // Arduino D13 -> HC-SR04 ECHO (Yellow)
  {
    id: 'w_uno_echo',
    color: '#eab308',
    points: [
      [-0.17, 0.62, -0.26],
      [0.08, 0.72, -0.46],
      [0.04, 0.45, -0.68],
    ],
  },
  // Motor Leads Left & Right
  {
    id: 'w_mot_left',
    color: '#facc15',
    points: [
      [-0.24, 0.25, -0.36],
      [-0.3, 0.36, -0.1],
      [-0.2, 0.45, 0.1],
    ],
  },
  {
    id: 'w_mot_right',
    color: '#38bdf8',
    points: [
      [0.24, 0.25, -0.36],
      [0.3, 0.36, -0.1],
      [0.2, 0.45, 0.1],
    ],
  },
];

const WorkbenchWorld: React.FC<
  EngineerFactoryScene3DProps & { isSoftwareGl: boolean }
> = ({
  stepIndex,
  selectedPartId,
  onSelectPart,
  cameraMode,
  cameraResetTrigger,
  motionRef,
  telemetryRef,
  driveResetCounter,
  onTelemetryUpdate,
  onObstacleAutoStop,
  isSoftwareGl,
}) => {
  const { camera } = useThree();
  const orbitRef = useRef<OrbitControlsImpl | null>(null);

  const isPartsLayout = stepIndex === 0;
  const isDriveStep = stepIndex === 9;

  const [hoveredPart, setHoveredPart] = useState<FactoryPartId | null>(null);
  const [highlightedObstacleId, setHighlightedObstacleId] = useState<string | null>(null);

  // Refs for smoothly animated groups
  const roverRootRef = useRef<THREE.Group>(null);
  const bottomDeckRef = useRef<THREE.Group>(null);
  const topDeckRef = useRef<THREE.Group>(null);
  const motorsGroupRef = useRef<THREE.Group>(null);
  const standoffsGroupRef = useRef<THREE.Group>(null);
  const wheelsGroupRef = useRef<THREE.Group>(null);
  const driverGroupRef = useRef<THREE.Group>(null);
  const arduinoGroupRef = useRef<THREE.Group>(null);
  const sensorGroupRef = useRef<THREE.Group>(null);
  const batteryGroupRef = useRef<THREE.Group>(null);
  const wiresGroupRef = useRef<THREE.Group>(null);

  // Individual spinning wheel refs for Step 10 driving
  const wheelFLRef = useRef<THREE.Group>(null);
  const wheelFRRef = useRef<THREE.Group>(null);
  const wheelRLRef = useRef<THREE.Group>(null);
  const wheelRRRef = useRef<THREE.Group>(null);
  const sensorBeamRef = useRef<THREE.Mesh>(null);
  const ledMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const poseRef = useRef({
    x: 0,
    z: 0,
    yaw: 0,
    lastUiSyncTime: 0,
    wasBlockedAlerted: false,
    currentHitId: null as string | null,
  });

  // Reset rover driving pose when leaving or resetting drive step
  useEffect(() => {
    poseRef.current.x = 0;
    poseRef.current.z = 0;
    poseRef.current.yaw = 0;
    poseRef.current.wasBlockedAlerted = false;

    if (roverRootRef.current) {
      roverRootRef.current.position.set(0, 0, 0);
      roverRootRef.current.rotation.set(0, 0, 0);
    }

    const { distanceCm, hitObstacleId } = computeForwardObstacleDistance(
      0,
      0,
      0,
      FACTORY_DRIVE_OBSTACLES
    );
    poseRef.current.currentHitId = hitObstacleId;
    setHighlightedObstacleId(hitObstacleId);

    const initTel: RoverTelemetry = {
      x: 0,
      z: 0,
      yawDeg: 0,
      distanceCm,
      speedCmPerSec: 0,
      isBlocked: distanceCm <= HCSR04_STOP_THRESHOLD_CM,
      hitObstacleId,
      activeMotion: 'idle',
    };
    telemetryRef.current = initTel;
    onTelemetryUpdate(initTel);
  }, [driveResetCounter, isDriveStep, telemetryRef, onTelemetryUpdate]);

  // Smooth camera goal when changing step or resetting view
  const cameraLerpPending = useRef(true);
  useEffect(() => {
    cameraLerpPending.current = true;
  }, [stepIndex, cameraResetTrigger, cameraMode]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  // Build 3D TubeGeometry for curved jumper wires once
  const wireMeshesData = useMemo(() => {
    return JUMPER_WIRE_SPECS.map((spec) => {
      const curve = new THREE.CatmullRomCurve3(
        spec.points.map((p) => new THREE.Vector3(p[0], p[1], p[2]))
      );
      const geo = new THREE.TubeGeometry(curve, 22, 0.014, 8, false);
      return { id: spec.id, color: spec.color, geo };
    });
  }, []);

  useEffect(() => {
    return () => {
      wireMeshesData.forEach((w) => w.geo.dispose());
    };
  }, [wireMeshesData]);

  // Helper for selection/hover highlight emissive
  const partHighlight = (partId: FactoryPartId) => {
    if (selectedPartId === partId) {
      return { emissive: '#00d2ff', emissiveIntensity: 0.32 };
    }
    if (hoveredPart === partId) {
      return { emissive: '#fbbf24', emissiveIntensity: 0.18 };
    }
    const stepMeta = FACTORY_STEPS[stepIndex];
    if (
      !isDriveStep &&
      stepIndex > 0 &&
      stepMeta.highlightedParts.includes(partId) &&
      !selectedPartId
    ) {
      return { emissive: '#38bdf8', emissiveIntensity: 0.12 };
    }
    return { emissive: '#000000', emissiveIntensity: 0 };
  };

  const makeClickHandlers = (partId: FactoryPartId) => ({
    onClick: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      onSelectPart(partId);
    },
    onPointerOver: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      setHoveredPart(partId);
      document.body.style.cursor = 'pointer';
    },
    onPointerOut: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      setHoveredPart((prev) => (prev === partId ? null : prev));
      document.body.style.cursor = 'auto';
    },
  });

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const speedLambda = 8.5;

    // 1. Animate Sub-assemblies between Exploded Workbench (Step 0) and Progressive Assembly (Steps 1..9)
    // Lower Acrylic Deck (always visible; flat on mat at step 0, assembled at y=0.22 otherwise)
    if (isPartsLayout) {
      dampVec3(bottomDeckRef.current, -1.35, 0.04, -1.15, speedLambda, dt);
      dampRot(bottomDeckRef.current, 0, Math.PI / 2, 0, speedLambda, dt);
    } else {
      dampVec3(bottomDeckRef.current, 0, 0.22, 0, speedLambda, dt);
      dampRot(bottomDeckRef.current, 0, 0, 0, speedLambda, dt);
    }

    // Upper Acrylic Deck (Exploded at back right in step 0; staged behind until step 2 'decks')
    if (isPartsLayout) {
      dampVec3(topDeckRef.current, 1.35, 0.04, -1.15, speedLambda, dt);
      dampRot(topDeckRef.current, 0, Math.PI / 2, 0, speedLambda, dt);
    } else if (stepIndex >= 2) {
      dampVec3(topDeckRef.current, 0, 0.44, 0, speedLambda, dt);
      dampRot(topDeckRef.current, 0, 0, 0, speedLambda, dt);
    } else {
      dampVec3(topDeckRef.current, 2.2, 0.04, -1.2, speedLambda, dt);
      dampRot(topDeckRef.current, 0, Math.PI / 2, 0, speedLambda, dt);
    }

    // 4 Yellow TT Gear Motors (Exploded on left in step 0; mounted at step 1+ 'motors')
    if (isPartsLayout) {
      dampVec3(motorsGroupRef.current, -1.65, 0.09, 0.55, speedLambda, dt);
    } else if (stepIndex >= 1) {
      dampVec3(motorsGroupRef.current, 0, 0.21, 0, speedLambda, dt);
    } else {
      dampVec3(motorsGroupRef.current, -2.1, 0.09, 0.8, speedLambda, dt);
    }

    // Brass M3 Standoffs (Exploded center in step 0; mounted at step 2+ 'decks')
    if (isPartsLayout) {
      dampVec3(standoffsGroupRef.current, -0.05, 0.03, 0.35, speedLambda, dt);
    } else if (stepIndex >= 2) {
      dampVec3(standoffsGroupRef.current, 0, 0.33, 0, speedLambda, dt);
    } else {
      dampVec3(standoffsGroupRef.current, -2.0, 0.03, -0.35, speedLambda, dt);
    }

    // 4 Yellow/Black Wheels (Exploded on right in step 0; mounted at step 2+ 'decks')
    if (isPartsLayout) {
      dampVec3(wheelsGroupRef.current, 1.35, 0.14, 0.55, speedLambda, dt);
    } else if (stepIndex >= 2) {
      dampVec3(wheelsGroupRef.current, 0, 0.19, 0, speedLambda, dt);
    } else {
      dampVec3(wheelsGroupRef.current, 2.25, 0.14, 0.75, speedLambda, dt);
    }

    // L298N Motor Driver (Exploded front-center in step 0; mounted at step 3+ 'driver')
    if (isPartsLayout) {
      dampVec3(driverGroupRef.current, -0.65, 0.05, 1.55, speedLambda, dt);
    } else if (stepIndex >= 3) {
      dampVec3(driverGroupRef.current, 0, 0.34, 0.16, speedLambda, dt);
    } else {
      dampVec3(driverGroupRef.current, 2.15, 0.05, 1.65, speedLambda, dt);
    }

    // Arduino UNO (Exploded front-right in step 0; mounted at step 4+ 'controller')
    if (isPartsLayout) {
      dampVec3(arduinoGroupRef.current, 0.35, 0.05, 1.55, speedLambda, dt);
    } else if (stepIndex >= 4) {
      dampVec3(arduinoGroupRef.current, 0, 0.53, -0.14, speedLambda, dt);
    } else {
      dampVec3(arduinoGroupRef.current, 2.15, 0.05, -0.1, speedLambda, dt);
    }

    // HC-SR04 Ultrasonic Sensor (Exploded center-front in step 0; mounted at step 5+ 'sensor')
    if (isPartsLayout) {
      dampVec3(sensorGroupRef.current, 1.25, 0.06, 1.58, speedLambda, dt);
    } else if (stepIndex >= 5) {
      dampVec3(sensorGroupRef.current, 0, 0.38, -0.71, speedLambda, dt);
    } else {
      dampVec3(sensorGroupRef.current, -2.05, 0.06, 1.65, speedLambda, dt);
    }

    // Battery Pack 2x 18650 (Exploded right-center in step 0; mounted at step 6+ 'power')
    if (isPartsLayout) {
      dampVec3(batteryGroupRef.current, 2.15, 0.08, 1.48, speedLambda, dt);
    } else if (stepIndex >= 6) {
      dampVec3(batteryGroupRef.current, 0, 0.52, 0.42, speedLambda, dt);
    } else {
      dampVec3(batteryGroupRef.current, -2.1, 0.08, -1.45, speedLambda, dt);
    }

    // Jumper Wires Bundle (visible on mat in step 0, assembled onto rover at step 7+ 'wiring')
    if (wiresGroupRef.current) {
      wiresGroupRef.current.visible = isPartsLayout || stepIndex >= 7;
      if (isPartsLayout) {
        dampVec3(wiresGroupRef.current, -1.65, -0.32, 1.48, speedLambda, dt);
      } else {
        dampVec3(wiresGroupRef.current, 0, 0, 0, speedLambda, dt);
      }
    }

    // 2. Step 10 Live Driving Kinematics & HC-SR04 Sensor Raycast
    const pose = poseRef.current;
    if (isDriveStep) {
      const input = motionRef.current;
      const cmd = input.command;
      const mult = Math.max(0.35, Math.min(1.2, input.speedMultiplier || 0.8));
      const maxLinearSpeed = 2.85 * mult;
      const maxAngularSpeed = 2.1 * mult;

      const sensorBefore = computeForwardObstacleDistance(
        pose.x,
        pose.z,
        pose.yaw,
        FACTORY_DRIVE_OBSTACLES
      );
      const blockedAhead = sensorBefore.distanceCm <= HCSR04_STOP_THRESHOLD_CM;

      let actualLinear = 0;
      let actualAngular = 0;
      let activeMotion: RoverDriveCommand = cmd;

      if (cmd === 'forward') {
        if (blockedAhead) {
          actualLinear = 0;
          activeMotion = 'idle';
          if (!pose.wasBlockedAlerted) {
            pose.wasBlockedAlerted = true;
            onObstacleAutoStop(sensorBefore.distanceCm, sensorBefore.hitObstacleId);
          }
        } else {
          pose.wasBlockedAlerted = false;
          actualLinear = maxLinearSpeed;
        }
      } else if (cmd === 'backward') {
        pose.wasBlockedAlerted = false;
        actualLinear = -maxLinearSpeed * 0.85;
      } else if (cmd === 'left') {
        actualAngular = maxAngularSpeed;
      } else if (cmd === 'right') {
        actualAngular = -maxAngularSpeed;
      } else {
        pose.wasBlockedAlerted = false;
      }

      if (actualAngular !== 0) {
        pose.yaw += actualAngular * dt;
      }

      if (actualLinear !== 0) {
        const fx = -Math.sin(pose.yaw);
        const fz = -Math.cos(pose.yaw);
        const nextX = pose.x + fx * actualLinear * dt;
        const nextZ = pose.z + fz * actualLinear * dt;
        if (!isRoverColliding(nextX, nextZ, FACTORY_DRIVE_OBSTACLES)) {
          pose.x = nextX;
          pose.z = nextZ;
        } else {
          actualLinear = 0;
          activeMotion = 'idle';
        }
      }

      const sensorAfter = computeForwardObstacleDistance(
        pose.x,
        pose.z,
        pose.yaw,
        FACTORY_DRIVE_OBSTACLES
      );
      const isBlockedNow = sensorAfter.distanceCm <= HCSR04_STOP_THRESHOLD_CM;

      if (roverRootRef.current) {
        roverRootRef.current.position.set(pose.x, 0, pose.z);
        roverRootRef.current.rotation.y = pose.yaw;
      }

      const wheelRadius = 0.19;
      const leftWheelVel = actualLinear - actualAngular * 0.45;
      const rightWheelVel = actualLinear + actualAngular * 0.45;
      const leftSpin = -(leftWheelVel / wheelRadius) * dt;
      const rightSpin = -(rightWheelVel / wheelRadius) * dt;

      if (wheelFLRef.current) wheelFLRef.current.rotation.x += leftSpin;
      if (wheelRLRef.current) wheelRLRef.current.rotation.x += leftSpin;
      if (wheelFRRef.current) wheelFRRef.current.rotation.x += rightSpin;
      if (wheelRRRef.current) wheelRRRef.current.rotation.x += rightSpin;

      if (sensorBeamRef.current) {
        const beamMeters = Math.max(0.25, Math.min(3.8, sensorAfter.distanceCm / CM_PER_METER));
        sensorBeamRef.current.scale.set(1, beamMeters, 1);
        sensorBeamRef.current.position.set(0, 0.38, -0.78 - beamMeters * 0.5);
        const mat = sensorBeamRef.current.material as THREE.MeshBasicMaterial;
        if (isBlockedNow) {
          mat.color.set('#ef4444');
          mat.opacity = 0.3;
        } else if (sensorAfter.distanceCm <= 65) {
          mat.color.set('#f59e0b');
          mat.opacity = 0.22;
        } else {
          mat.color.set('#00d2ff');
          mat.opacity = 0.14;
        }
      }

      if (ledMatRef.current) {
        if (isBlockedNow) {
          ledMatRef.current.color.set('#ef4444');
          ledMatRef.current.emissive.set('#ef4444');
        } else if (actualLinear !== 0 || actualAngular !== 0) {
          ledMatRef.current.color.set('#10b981');
          ledMatRef.current.emissive.set('#10b981');
        } else {
          ledMatRef.current.color.set('#22d3ee');
          ledMatRef.current.emissive.set('#0284c7');
        }
      }

      const liveTelemetry: RoverTelemetry = {
        x: Number(pose.x.toFixed(2)),
        z: Number(pose.z.toFixed(2)),
        yawDeg: Math.round(((pose.yaw * 180) / Math.PI) % 360),
        distanceCm: sensorAfter.distanceCm,
        speedCmPerSec: Math.round(Math.abs(actualLinear) * CM_PER_METER),
        isBlocked: isBlockedNow,
        hitObstacleId: sensorAfter.hitObstacleId,
        activeMotion,
      };
      telemetryRef.current = liveTelemetry;

      const elapsed = state.clock.elapsedTime;
      if (elapsed - pose.lastUiSyncTime >= 0.085) {
        pose.lastUiSyncTime = elapsed;
        if (pose.currentHitId !== sensorAfter.hitObstacleId) {
          pose.currentHitId = sensorAfter.hitObstacleId;
          setHighlightedObstacleId(sensorAfter.hitObstacleId);
        }
        onTelemetryUpdate(liveTelemetry);
      }
    }

    // 3. Camera Tracking
    if (isDriveStep && cameraMode === 'follow') {
      const fx = -Math.sin(pose.yaw);
      const fz = -Math.cos(pose.yaw);
      _camPos.set(pose.x - fx * 4.5, 2.8, pose.z - fz * 4.5);
      _camLook.set(pose.x + fx * 1.4, 0.42, pose.z + fz * 1.4);
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camPos.x, 5.5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camPos.y, 5.5, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camPos.z, 5.5, dt);
      camera.lookAt(_camLook);
    } else if (isDriveStep && cameraMode === 'top') {
      _camPos.set(pose.x, 11.5, pose.z + 2.2);
      _camLook.set(pose.x, 0, pose.z);
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camPos.x, 4.5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camPos.y, 4.5, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camPos.z, 4.5, dt);
      camera.lookAt(_camLook);
    } else if (cameraLerpPending.current && orbitRef.current) {
      const stepMeta = FACTORY_STEPS[stepIndex];
      const [cx, cy, cz] = stepMeta.cameraPosition;
      const [tx, ty, tz] = stepMeta.cameraTarget;
      _camPos.set(cx, cy, cz);
      _targetVec.set(tx, ty, tz);

      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camPos.x, 6, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camPos.y, 6, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camPos.z, 6, dt);
      orbitRef.current.target.lerp(_targetVec, Math.min(1, dt * 6));
      orbitRef.current.update();

      if (camera.position.distanceTo(_camPos) < 0.08) {
        cameraLerpPending.current = false;
      }
    }
  });

  // 4 Motor positions in Exploded vs Assembled
  const motorOffsets: [number, number, number][] = isPartsLayout
    ? [
        [-0.3, 0, -0.4],
        [0.3, 0, -0.4],
        [-0.3, 0, 0.3],
        [0.3, 0, 0.3],
      ]
    : [
        [-0.29, 0, -0.38],
        [0.29, 0, -0.38],
        [-0.29, 0, 0.38],
        [0.29, 0, 0.38],
      ];

  const wheelOffsets: { ref?: React.RefObject<THREE.Group | null>; pos: [number, number, number]; rotZ?: number }[] =
    isPartsLayout
      ? [
          { pos: [-0.35, 0, -0.35], rotZ: Math.PI / 2 },
          { pos: [0.35, 0, -0.35], rotZ: Math.PI / 2 },
          { pos: [-0.35, 0, 0.35], rotZ: Math.PI / 2 },
          { pos: [0.35, 0, 0.35], rotZ: Math.PI / 2 },
        ]
      : [
          { ref: wheelFLRef, pos: [-0.52, 0, -0.38] },
          { ref: wheelFRRef, pos: [0.52, 0, -0.38] },
          { ref: wheelRLRef, pos: [-0.52, 0, 0.38] },
          { ref: wheelRRRef, pos: [0.52, 0, 0.38] },
        ];

  const standoffCoords: [number, number][] = isPartsLayout
    ? [
        [-0.25, -0.18],
        [0.0, -0.18],
        [0.25, -0.18],
        [-0.25, 0.0],
        [0.0, 0.0],
        [0.25, 0.0],
        [-0.25, 0.18],
        [0.25, 0.18],
      ]
    : [
        [-0.26, -0.48],
        [0.26, -0.48],
        [-0.31, -0.1],
        [0.31, -0.1],
        [-0.31, 0.22],
        [0.31, 0.22],
        [-0.26, 0.52],
        [0.26, 0.52],
      ];

  return (
    <>
      <color attach="background" args={['#ecf2f6']} />
      <fog attach="fog" args={['#ecf2f6', 24, 52]} />

      {/* Crisp Daylight Studio Lighting matching the RoverKit video */}
      <hemisphereLight args={['#ffffff', '#8ec7b9', 0.95]} />
      <directionalLight
        position={[7, 13, 8]}
        intensity={1.35}
        color="#fffbeb"
        castShadow={!isSoftwareGl}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={1}
        shadow-camera-far={36}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-8, 6, -7]} intensity={0.48} color="#bae6fd" />

      {/* Orbit Controls enabled in all building/inspection steps & orbit drive mode */}
      {(!isDriveStep || cameraMode === 'orbit') && (
        <OrbitControls
          ref={orbitRef}
          makeDefault
          enableDamping
          dampingFactor={0.07}
          minDistance={1.6}
          maxDistance={22}
          maxPolarAngle={Math.PI * 0.47}
          onStart={() => {
            cameraLerpPending.current = false;
          }}
        />
      )}

      {/* Bright Workbench Table Base */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[64, 64]} />
        <meshStandardMaterial color="#dce6ed" roughness={0.9} metalness={0.05} />
      </mesh>

      {/* Green/Teal Engineering Cutting Mat (Larger in Step 10 Drive Arena) */}
      <group>
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, -0.004, 0]}
          receiveShadow
          onClick={() => onSelectPart('acrylic_decks')}
        >
          <planeGeometry
            args={[
              isDriveStep ? ARENA_HALF_SIZE * 2.1 : 6.4,
              isDriveStep ? ARENA_HALF_SIZE * 2.1 : 4.6,
            ]}
          />
          <meshStandardMaterial color="#0b826a" roughness={0.82} metalness={0.08} />
        </mesh>

        {/* Cutting Mat White Metric Border */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]}>
          <ringGeometry
            args={[
              isDriveStep ? ARENA_HALF_SIZE * 0.99 : 3.05,
              isDriveStep ? ARENA_HALF_SIZE : 3.08,
              4,
            ]}
          />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.45} />
        </mesh>

        {/* Cutting Mat Precision Grid */}
        <Grid
          position={[0, 0.002, 0]}
          args={[
            isDriveStep ? ARENA_HALF_SIZE * 2 : 6.1,
            isDriveStep ? ARENA_HALF_SIZE * 2 : 4.3,
          ]}
          cellSize={0.5}
          cellThickness={0.55}
          cellColor="#34b399"
          sectionSize={1}
          sectionThickness={1.05}
          sectionColor="#a7f3d0"
          fadeDistance={34}
          fadeStrength={1}
        />
      </group>

      {/* Drive Step Obstacles (Orange Cylinder + Colored Test Blocks like the video) */}
      {isDriveStep && (
        <>
          {/* Perimeter Curb Frame */}
          {[
            { pos: [0, 0.12, -ARENA_HALF_SIZE] as [number, number, number], size: [ARENA_HALF_SIZE * 2, 0.24, 0.2] as [number, number, number] },
            { pos: [0, 0.12, ARENA_HALF_SIZE] as [number, number, number], size: [ARENA_HALF_SIZE * 2, 0.24, 0.2] as [number, number, number] },
            { pos: [-ARENA_HALF_SIZE, 0.12, 0] as [number, number, number], size: [0.2, 0.24, ARENA_HALF_SIZE * 2] as [number, number, number] },
            { pos: [ARENA_HALF_SIZE, 0.12, 0] as [number, number, number], size: [0.2, 0.24, ARENA_HALF_SIZE * 2] as [number, number, number] },
          ].map((w, idx) => (
            <mesh key={idx} position={w.pos} receiveShadow castShadow>
              <boxGeometry args={w.size} />
              <meshStandardMaterial color="#0f766e" roughness={0.5} metalness={0.3} />
            </mesh>
          ))}

          {FACTORY_DRIVE_OBSTACLES.map((obs) => {
            const isLocked = highlightedObstacleId === obs.id;
            return (
              <group key={obs.id} position={[obs.x, 0, obs.z]}>
                {obs.shape === 'cylinder' ? (
                  <mesh position={[0, obs.height * 0.5, 0]} castShadow receiveShadow>
                    <cylinderGeometry args={[obs.width * 0.5, obs.width * 0.5, obs.height, 28]} />
                    <meshStandardMaterial
                      color={obs.color}
                      roughness={0.38}
                      metalness={0.18}
                      emissive={isLocked ? obs.color : '#000000'}
                      emissiveIntensity={isLocked ? 0.22 : 0}
                    />
                  </mesh>
                ) : (
                  <mesh position={[0, obs.height * 0.5, 0]} castShadow receiveShadow>
                    <boxGeometry args={[obs.width, obs.height, obs.depth]} />
                    <meshStandardMaterial
                      color={obs.color}
                      roughness={0.42}
                      metalness={0.22}
                      emissive={isLocked ? obs.color : '#000000'}
                      emissiveIntensity={isLocked ? 0.22 : 0}
                    />
                  </mesh>
                )}
                {isLocked && (
                  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
                    <ringGeometry args={[obs.width * 0.58, obs.width * 0.68, 24]} />
                    <meshBasicMaterial color="#fef08a" transparent opacity={0.85} />
                  </mesh>
                )}
              </group>
            );
          })}
        </>
      )}

      {/* =================================================================== */}
      {/* COMPOSITE 4WD ROVERKIT HARDWARE ASSEMBLY (Clickable Sub-Assemblies) */}
      {/* =================================================================== */}
      <group ref={roverRootRef}>
        {/* 1. LOWER CLEAR ACRYLIC DECK */}
        <group ref={bottomDeckRef} position={[0, 0.22, 0]} {...makeClickHandlers('acrylic_decks')}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.76, 0.036, 1.32]} />
            <meshStandardMaterial
              color="#dff6ff"
              transparent
              opacity={0.48}
              roughness={0.15}
              metalness={0.1}
              {...partHighlight('acrylic_decks')}
            />
          </mesh>
          {/* Crisp Acrylic Rim */}
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.77, 0.032, 1.33]} />
            <meshBasicMaterial color="#bae6fd" wireframe transparent opacity={0.35} />
          </mesh>
        </group>

        {/* 2. UPPER CLEAR ACRYLIC DECK */}
        <group ref={topDeckRef} position={[0, 0.44, 0]} {...makeClickHandlers('acrylic_decks')}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.7, 0.034, 1.18]} />
            <meshStandardMaterial
              color="#dff6ff"
              transparent
              opacity={0.48}
              roughness={0.15}
              metalness={0.1}
              {...partHighlight('acrylic_decks')}
            />
          </mesh>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.71, 0.03, 1.19]} />
            <meshBasicMaterial color="#bae6fd" wireframe transparent opacity={0.35} />
          </mesh>
        </group>

        {/* 3. FOUR YELLOW TT GEAR MOTORS */}
        <group ref={motorsGroupRef} position={[0, 0.21, 0]} {...makeClickHandlers('tt_motor')}>
          {motorOffsets.map((pos, idx) => (
            <group key={idx} position={pos}>
              {/* Yellow Gearbox Body */}
              <mesh castShadow receiveShadow>
                <boxGeometry args={[0.14, 0.13, 0.28]} />
                <meshStandardMaterial
                  color="#f59e0b"
                  roughness={0.35}
                  metalness={0.15}
                  {...partHighlight('tt_motor')}
                />
              </mesh>
              {/* Silver DC Can End */}
              <mesh position={[idx % 2 === 0 ? 0.09 : -0.09, 0, 0.06]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.048, 0.048, 0.1, 14]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
              </mesh>
              {/* White Output Shaft */}
              <mesh position={[idx % 2 === 0 ? -0.11 : 0.11, 0, -0.04]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.025, 0.025, 0.12, 10]} />
                <meshStandardMaterial color="#f8fafc" roughness={0.4} />
              </mesh>
              {/* Clear Mounting T-Bracket */}
              <mesh position={[0, 0.075, 0]}>
                <boxGeometry args={[0.06, 0.03, 0.18]} />
                <meshStandardMaterial color="#e0f2fe" transparent opacity={0.65} />
              </mesh>
            </group>
          ))}
        </group>

        {/* 4. BRASS M3 HEX STANDOFFS + M3 SCREWS */}
        <group ref={standoffsGroupRef} position={[0, 0.33, 0]} {...makeClickHandlers('brass_standoff')}>
          {standoffCoords.map(([sx, sz], i) => (
            <group key={i} position={[sx, 0, sz]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.022, 0.022, 0.2, 6]} />
                <meshStandardMaterial
                  color="#eab308"
                  metalness={0.88}
                  roughness={0.25}
                  {...partHighlight('brass_standoff')}
                />
              </mesh>
              {/* Silver M3 Screw Caps */}
              <mesh position={[0, 0.115, 0]}>
                <cylinderGeometry args={[0.025, 0.025, 0.018, 8]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
              </mesh>
              <mesh position={[0, -0.115, 0]}>
                <cylinderGeometry args={[0.025, 0.025, 0.018, 8]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2} />
              </mesh>
            </group>
          ))}
        </group>

        {/* 5. FOUR YELLOW-RIM / BLACK-TIRE ROBOT WHEELS */}
        <group ref={wheelsGroupRef} position={[0, 0.19, 0]} {...makeClickHandlers('wheel')}>
          {wheelOffsets.map((w, idx) => (
            <group
              key={idx}
              position={w.pos}
              rotation={[0, 0, w.rotZ || 0]}
              ref={w.ref as React.RefObject<THREE.Group>}
            >
              {/* Black Treaded Tire */}
              <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
                <cylinderGeometry args={[0.19, 0.19, 0.125, 24]} />
                <meshStandardMaterial
                  color="#111827"
                  roughness={0.88}
                  metalness={0.08}
                  {...partHighlight('wheel')}
                />
              </mesh>
              {/* Bright Yellow Hub */}
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.12, 0.12, 0.132, 16]} />
                <meshStandardMaterial
                  color="#facc15"
                  roughness={0.32}
                  metalness={0.18}
                  {...partHighlight('wheel')}
                />
              </mesh>
              {/* Spoke Crossbar for clear visible wheel spin */}
              <mesh>
                <boxGeometry args={[0.142, 0.21, 0.036]} />
                <meshStandardMaterial color="#1f2937" roughness={0.5} />
              </mesh>
            </group>
          ))}
        </group>

        {/* 6. RED L298N MOTOR DRIVER MODULE */}
        <group ref={driverGroupRef} position={[0, 0.34, 0.16]} {...makeClickHandlers('l298n_driver')}>
          {/* Red PCB */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.28, 0.028, 0.28]} />
            <meshStandardMaterial
              color="#dc2626"
              roughness={0.38}
              metalness={0.22}
              {...partHighlight('l298n_driver')}
            />
          </mesh>
          {/* Silver Aluminum Heatsink */}
          <mesh position={[0, 0.065, -0.05]} castShadow>
            <boxGeometry args={[0.14, 0.11, 0.08]} />
            <meshStandardMaterial color="#334155" metalness={0.82} roughness={0.3} />
          </mesh>
          {/* Blue Screw Terminals */}
          <mesh position={[-0.12, 0.035, 0]}>
            <boxGeometry args={[0.04, 0.05, 0.12]} />
            <meshStandardMaterial color="#0284c7" roughness={0.4} />
          </mesh>
          <mesh position={[0.12, 0.035, 0]}>
            <boxGeometry args={[0.04, 0.05, 0.12]} />
            <meshStandardMaterial color="#0284c7" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.035, 0.11]}>
            <boxGeometry args={[0.14, 0.05, 0.04]} />
            <meshStandardMaterial color="#0284c7" roughness={0.4} />
          </mesh>
          {/* Black Logic Pin Header */}
          <mesh position={[-0.04, 0.03, 0.06]}>
            <boxGeometry args={[0.1, 0.035, 0.03]} />
            <meshStandardMaterial color="#0f172a" roughness={0.7} />
          </mesh>
        </group>

        {/* 7. BLUE ARDUINO UNO CONTROLLER */}
        <group ref={arduinoGroupRef} position={[0, 0.53, -0.14]} {...makeClickHandlers('arduino_uno')}>
          {/* Blue Arduino PCB */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.36, 0.028, 0.44]} />
            <meshStandardMaterial
              color="#0284c7"
              roughness={0.36}
              metalness={0.22}
              {...partHighlight('arduino_uno')}
            />
          </mesh>
          {/* Metal USB-B Port */}
          <mesh position={[-0.09, 0.045, 0.18]} castShadow>
            <boxGeometry args={[0.085, 0.068, 0.11]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.22} />
          </mesh>
          {/* Black DC Barrel Jack */}
          <mesh position={[0.1, 0.04, 0.18]}>
            <boxGeometry args={[0.065, 0.058, 0.095]} />
            <meshStandardMaterial color="#0f172a" roughness={0.65} />
          </mesh>
          {/* ATmega328P DIP IC */}
          <mesh position={[0.03, 0.028, -0.02]}>
            <boxGeometry args={[0.065, 0.024, 0.22]} />
            <meshStandardMaterial color="#111827" roughness={0.6} />
          </mesh>
          {/* Black Pin Headers */}
          <mesh position={[-0.15, 0.032, -0.04]}>
            <boxGeometry args={[0.032, 0.045, 0.3]} />
            <meshStandardMaterial color="#0f172a" roughness={0.7} />
          </mesh>
          <mesh position={[0.15, 0.032, -0.04]}>
            <boxGeometry args={[0.032, 0.045, 0.26]} />
            <meshStandardMaterial color="#0f172a" roughness={0.7} />
          </mesh>
          {/* Status Power/Signal LED */}
          <mesh position={[0.08, 0.032, -0.16]}>
            <sphereGeometry args={[0.022, 12, 12]} />
            <meshStandardMaterial
              ref={ledMatRef}
              color={stepIndex >= 8 ? '#22d3ee' : '#10b981'}
              emissive={stepIndex >= 8 ? '#0284c7' : '#059669'}
              emissiveIntensity={stepIndex >= 8 ? 1.4 : 0.4}
            />
          </mesh>
        </group>

        {/* 8. FRONT HC-SR04 ULTRASONIC SENSOR */}
        <group ref={sensorGroupRef} position={[0, 0.38, -0.71]} {...makeClickHandlers('hcsr04_sensor')}>
          <mesh castShadow>
            <boxGeometry args={[0.3, 0.13, 0.032]} />
            <meshStandardMaterial
              color="#0369a1"
              roughness={0.38}
              metalness={0.25}
              {...partHighlight('hcsr04_sensor')}
            />
          </mesh>
          <mesh position={[-0.085, 0, -0.045]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.045, 0.045, 0.068, 20]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.22} />
          </mesh>
          <mesh position={[0.085, 0, -0.045]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.045, 0.045, 0.068, 20]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.22} />
          </mesh>
          <mesh position={[-0.085, 0, -0.081]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.032, 0.032, 0.008, 14]} />
            <meshStandardMaterial color="#0f172a" roughness={0.9} />
          </mesh>
          <mesh position={[0.085, 0, -0.081]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.032, 0.032, 0.008, 14]} />
            <meshStandardMaterial color="#0f172a" roughness={0.9} />
          </mesh>
        </group>

        {/* 9. DUAL 18650 LITHIUM BATTERY PACK */}
        <group ref={batteryGroupRef} position={[0, 0.52, 0.42]} {...makeClickHandlers('battery_pack')}>
          {/* Black Holder Tray */}
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.38, 0.07, 0.24]} />
            <meshStandardMaterial
              color="#111827"
              roughness={0.65}
              metalness={0.2}
              {...partHighlight('battery_pack')}
            />
          </mesh>
          {/* Two Blue 18650 Cells */}
          <mesh position={[0, 0.04, -0.055]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.048, 0.048, 0.34, 18]} />
            <meshStandardMaterial
              color="#2563eb"
              roughness={0.28}
              metalness={0.3}
              {...partHighlight('battery_pack')}
            />
          </mesh>
          <mesh position={[0, 0.04, 0.055]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.048, 0.048, 0.34, 18]} />
            <meshStandardMaterial
              color="#2563eb"
              roughness={0.28}
              metalness={0.3}
              {...partHighlight('battery_pack')}
            />
          </mesh>
          {/* Red Rocker Switch */}
          <mesh position={[0.16, 0.06, 0.08]}>
            <boxGeometry args={[0.05, 0.04, 0.04]} />
            <meshStandardMaterial color="#ef4444" roughness={0.35} />
          </mesh>
        </group>

        {/* 10. COLORED 3D CURVED JUMPER WIRES (Step 8+ & Parts Showcase) */}
        <group ref={wiresGroupRef} {...makeClickHandlers('jumper_wires')}>
          {wireMeshesData.map((w) => (
            <mesh key={w.id} geometry={w.geo}>
              <meshStandardMaterial
                color={w.color}
                roughness={0.38}
                metalness={0.12}
                {...partHighlight('jumper_wires')}
              />
            </mesh>
          ))}
        </group>

        {/* HC-SR04 Ultrasonic Cone Beam (Active during Drive Step 10) */}
        {isDriveStep && (
          <mesh ref={sensorBeamRef} position={[0, 0.38, -1.7]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.32, 1, 16, 1, true]} />
            <meshBasicMaterial
              color="#00d2ff"
              transparent
              opacity={0.16}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        )}
      </group>
    </>
  );
};

export const EngineerFactoryScene3D: React.FC<EngineerFactoryScene3DProps> = (props) => {
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const webglSupported = useMemo(() => hasWebGLContext(), []);
  const [contextLost, setContextLost] = useState(false);

  const fallbackUi = (
    <div className="w-full h-full min-h-[420px] flex flex-col items-center justify-center bg-[#0c4a3e] text-white p-6 text-center space-y-2 rounded-2xl border border-emerald-500/40">
      <p className="text-sm font-black text-amber-300">تعذر تهيئة طاولة العمل ثلاثية الأبعاد (WebGL)</p>
      <p className="text-xs text-emerald-100 max-w-md">
        يرجى تفعيل تسريع الرسوميات في المتصفح لعرض نموذج الروبوت ثلاثي الأبعاد والقيادة الحية.
      </p>
    </div>
  );

  if (!webglSupported) {
    return fallbackUi;
  }

  return (
    <div className="relative w-full h-full min-h-[420px] bg-[#dce6ed]">
      <CanvasErrorBoundary fallback={fallbackUi}>
        <Canvas
          shadows={!isSoftwareGl}
          dpr={isSoftwareGl ? 1 : [1, 2]}
          camera={{ fov: 44, near: 0.1, far: 120, position: [0, 6.4, 5.2] }}
          gl={{
            antialias: !isSoftwareGl,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.06,
            outputColorSpace: THREE.SRGBColorSpace,
          }}
          onCreated={({ gl }) => {
            const el = gl.domElement;
            const onLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            const onRestored = () => setContextLost(false);
            el.addEventListener('webglcontextlost', onLost, false);
            el.addEventListener('webglcontextrestored', onRestored, false);
          }}
          fallback={
            <div className="w-full h-full flex items-center justify-center text-xs text-slate-600 font-bold">
              جاري تجهيز مصنع المهندس الذكي ثلاثي الأبعاد...
            </div>
          }
        >
          <WorkbenchWorld {...props} isSoftwareGl={isSoftwareGl} />
        </Canvas>
      </CanvasErrorBoundary>

      {contextLost && (
        <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center p-4 text-center space-y-2 z-20">
          <span className="text-sm font-black text-amber-400">تم إيقاف سياق العرض مؤقتاً</span>
          <span className="text-xs text-slate-300">جاري إعادة تنشيط طاولة العمل ثلاثية الأبعاد...</span>
        </div>
      )}
    </div>
  );
};
