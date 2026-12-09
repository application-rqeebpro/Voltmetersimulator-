import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Grid, OrbitControls } from '@react-three/drei';
import {
  ARENA_HALF_SIZE,
  ArenaObstacle,
  CM_PER_METER,
  HCSR04_MAX_CM,
  HCSR04_STOP_THRESHOLD_CM,
  RoverDriveCommand,
  RoverTelemetry,
  computeForwardObstacleDistance,
  isRoverColliding,
} from '../utils/roverScriptEngine';

export type RoverCameraMode = 'follow' | 'orbit' | 'top';

export interface RoverMotionInput {
  command: RoverDriveCommand;
  speedMultiplier: number; // 0.4 .. 1.0
}

interface RoverScene3DProps {
  obstacles: ArenaObstacle[];
  motionRef: React.MutableRefObject<RoverMotionInput>;
  telemetryRef: React.MutableRefObject<RoverTelemetry>;
  resetCounter: number;
  cameraMode: RoverCameraMode;
  onTelemetryUpdate: (telemetry: RoverTelemetry) => void;
  onObstacleAutoStop: (distanceCm: number, hitObstacleId: string | null) => void;
}

// Pre-allocated scratch vectors to avoid GC pressure inside useFrame
const _camDesiredPos = new THREE.Vector3();
const _camDesiredLook = new THREE.Vector3();
const _roverPosVec = new THREE.Vector3();

function hasWebGLContext(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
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

interface RoverWorldProps {
  obstacles: ArenaObstacle[];
  motionRef: React.MutableRefObject<RoverMotionInput>;
  telemetryRef: React.MutableRefObject<RoverTelemetry>;
  resetCounter: number;
  cameraMode: RoverCameraMode;
  onTelemetryUpdate: (telemetry: RoverTelemetry) => void;
  onObstacleAutoStop: (distanceCm: number, hitObstacleId: string | null) => void;
  isSoftwareGl: boolean;
}

const RoverWorld: React.FC<RoverWorldProps> = ({
  obstacles,
  motionRef,
  telemetryRef,
  resetCounter,
  cameraMode,
  onTelemetryUpdate,
  onObstacleAutoStop,
  isSoftwareGl,
}) => {
  const { camera } = useThree();

  const roverGroupRef = useRef<THREE.Group>(null);
  const wheelFLRef = useRef<THREE.Group>(null);
  const wheelFRRef = useRef<THREE.Group>(null);
  const wheelRLRef = useRef<THREE.Group>(null);
  const wheelRRRef = useRef<THREE.Group>(null);
  const sensorBeamRef = useRef<THREE.Mesh>(null);
  const statusLedRef = useRef<THREE.MeshStandardMaterial>(null);

  const poseRef = useRef({
    x: 0,
    z: 0,
    yaw: 0,
    lastUiSyncTime: 0,
    wasBlockedAlerted: false,
    currentHitId: null as string | null,
  });

  const [highlightedObstacleId, setHighlightedObstacleId] = useState<string | null>(null);

  // Reset rover position to origin when resetCounter increments
  useEffect(() => {
    poseRef.current.x = 0;
    poseRef.current.z = 0;
    poseRef.current.yaw = 0;
    poseRef.current.wasBlockedAlerted = false;

    const { distanceCm, hitObstacleId } = computeForwardObstacleDistance(0, 0, 0, obstacles);
    poseRef.current.currentHitId = hitObstacleId;
    setHighlightedObstacleId(hitObstacleId);

    const initialTelemetry: RoverTelemetry = {
      x: 0,
      z: 0,
      yawDeg: 0,
      distanceCm,
      speedCmPerSec: 0,
      isBlocked: distanceCm <= HCSR04_STOP_THRESHOLD_CM,
      hitObstacleId,
      activeMotion: 'idle',
    };
    telemetryRef.current = initialTelemetry;
    onTelemetryUpdate(initialTelemetry);

    if (roverGroupRef.current) {
      roverGroupRef.current.position.set(0, 0, 0);
      roverGroupRef.current.rotation.set(0, 0, 0);
    }

    if (cameraMode === 'follow') {
      camera.position.set(0, 3.1, 4.6);
      camera.lookAt(0, 0.4, -1.2);
    }
  }, [resetCounter, obstacles, camera, cameraMode, telemetryRef, onTelemetryUpdate]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const pose = poseRef.current;
    const input = motionRef.current;
    const cmd = input.command;
    const mult = Math.max(0.35, Math.min(1.2, input.speedMultiplier || 0.8));

    const maxLinearSpeed = 3.0 * mult; // m/s
    const maxAngularSpeed = 2.15 * mult; // rad/s

    // Compute sensor reading BEFORE moving forward
    const sensorBefore = computeForwardObstacleDistance(pose.x, pose.z, pose.yaw, obstacles);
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

    // Apply rotation
    if (actualAngular !== 0) {
      pose.yaw += actualAngular * dt;
    }

    // Apply forward/backward translation with collision guard
    if (actualLinear !== 0) {
      const fx = -Math.sin(pose.yaw);
      const fz = -Math.cos(pose.yaw);
      const nextX = pose.x + fx * actualLinear * dt;
      const nextZ = pose.z + fz * actualLinear * dt;

      if (!isRoverColliding(nextX, nextZ, obstacles)) {
        pose.x = nextX;
        pose.z = nextZ;
      } else {
        actualLinear = 0;
        activeMotion = 'idle';
      }
    }

    // Recompute sensor reading at updated pose
    const sensorAfter = computeForwardObstacleDistance(pose.x, pose.z, pose.yaw, obstacles);
    const isBlockedNow = sensorAfter.distanceCm <= HCSR04_STOP_THRESHOLD_CM;

    // Update Three.js rover transform
    if (roverGroupRef.current) {
      roverGroupRef.current.position.set(pose.x, 0, pose.z);
      roverGroupRef.current.rotation.y = pose.yaw;
    }

    // Spin 4 wheels proportionally (differential steering when rotating)
    const wheelRadius = 0.19;
    const leftWheelVel = actualLinear - actualAngular * 0.45;
    const rightWheelVel = actualLinear + actualAngular * 0.45;
    const leftSpin = -(leftWheelVel / wheelRadius) * dt;
    const rightSpin = -(rightWheelVel / wheelRadius) * dt;

    if (wheelFLRef.current) wheelFLRef.current.rotation.x += leftSpin;
    if (wheelRLRef.current) wheelRLRef.current.rotation.x += leftSpin;
    if (wheelFRRef.current) wheelFRRef.current.rotation.x += rightSpin;
    if (wheelRRRef.current) wheelRRRef.current.rotation.x += rightSpin;

    // Update HC-SR04 visual beam length & color
    if (sensorBeamRef.current) {
      const beamMeters = Math.max(0.25, Math.min(4.2, sensorAfter.distanceCm / CM_PER_METER));
      sensorBeamRef.current.scale.set(1, beamMeters, 1);
      sensorBeamRef.current.position.set(0, 0.27, -0.71 - beamMeters * 0.5);
      const mat = sensorBeamRef.current.material as THREE.MeshBasicMaterial;
      if (isBlockedNow) {
        mat.color.set('#ef4444');
        mat.opacity = 0.28;
      } else if (sensorAfter.distanceCm <= 65) {
        mat.color.set('#f59e0b');
        mat.opacity = 0.2;
      } else {
        mat.color.set('#00d2ff');
        mat.opacity = 0.12;
      }
    }

    if (statusLedRef.current) {
      if (isBlockedNow) {
        statusLedRef.current.color.set('#ef4444');
        statusLedRef.current.emissive.set('#ef4444');
      } else if (actualLinear !== 0 || actualAngular !== 0) {
        statusLedRef.current.color.set('#10b981');
        statusLedRef.current.emissive.set('#10b981');
      } else {
        statusLedRef.current.color.set('#38bdf8');
        statusLedRef.current.emissive.set('#0284c7');
      }
    }

    // Smooth camera tracking
    const fx = -Math.sin(pose.yaw);
    const fz = -Math.cos(pose.yaw);
    _roverPosVec.set(pose.x, 0, pose.z);

    if (cameraMode === 'follow') {
      _camDesiredPos.set(pose.x - fx * 4.7, 2.85, pose.z - fz * 4.7);
      _camDesiredLook.set(pose.x + fx * 1.4, 0.42, pose.z + fz * 1.4);

      const dampFactor = 5.5;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camDesiredPos.x, dampFactor, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camDesiredPos.y, dampFactor, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camDesiredPos.z, dampFactor, dt);
      camera.lookAt(_camDesiredLook);
    } else if (cameraMode === 'top') {
      _camDesiredPos.set(pose.x, 12.5, pose.z + 2.4);
      _camDesiredLook.set(pose.x, 0, pose.z);
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camDesiredPos.x, 4.5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camDesiredPos.y, 4.5, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camDesiredPos.z, 4.5, dt);
      camera.lookAt(_camDesiredLook);
    }

    // Always keep live ref exact for getDistance() in user scripts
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

    // Throttle React state telemetry updates (~12 Hz)
    const elapsed = state.clock.elapsedTime;
    if (elapsed - pose.lastUiSyncTime >= 0.085) {
      pose.lastUiSyncTime = elapsed;
      if (pose.currentHitId !== sensorAfter.hitObstacleId) {
        pose.currentHitId = sensorAfter.hitObstacleId;
        setHighlightedObstacleId(sensorAfter.hitObstacleId);
      }
      onTelemetryUpdate(liveTelemetry);
    }
  });

  // Perimeter corner posts coordinates
  const cornerPosts = useMemo(
    () => [
      [-ARENA_HALF_SIZE, -ARENA_HALF_SIZE],
      [ARENA_HALF_SIZE, -ARENA_HALF_SIZE],
      [-ARENA_HALF_SIZE, ARENA_HALF_SIZE],
      [ARENA_HALF_SIZE, ARENA_HALF_SIZE],
    ],
    []
  );

  return (
    <>
      <color attach="background" args={['#060d1c']} />
      <fog attach="fog" args={['#060d1c', 16, 42]} />

      {/* Studio 3-Point Engineering Lighting */}
      <hemisphereLight args={['#a5d8ff', '#091124', 0.72]} />
      <directionalLight
        position={[9, 14, 7]}
        intensity={1.65}
        color="#fff7ed"
        castShadow={!isSoftwareGl}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={1}
        shadow-camera-far={38}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-10, 6, -9]} intensity={0.65} color="#38bdf8" />

      {/* Orbit Controls enabled only when user selects Free Orbit mode */}
      {cameraMode === 'orbit' && (
        <OrbitControls
          makeDefault
          enableDamping
          dampingFactor={0.08}
          minDistance={2.8}
          maxDistance={24}
          maxPolarAngle={Math.PI * 0.46}
        />
      )}

      {/* Flat Arena Ground Plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 0]} receiveShadow>
        <planeGeometry args={[ARENA_HALF_SIZE * 2.4, ARENA_HALF_SIZE * 2.4]} />
        <meshStandardMaterial color="#0b1528" roughness={0.86} metalness={0.14} />
      </mesh>

      {/* Precision Floor Grid */}
      <Grid
        position={[0, 0.002, 0]}
        args={[ARENA_HALF_SIZE * 2, ARENA_HALF_SIZE * 2]}
        cellSize={1}
        cellThickness={0.7}
        cellColor="#1b3358"
        sectionSize={4}
        sectionThickness={1.25}
        sectionColor="#0ea5e9"
        fadeDistance={32}
        fadeStrength={1}
      />

      {/* Arena Perimeter Curb Rails */}
      {[
        { pos: [0, 0.14, -ARENA_HALF_SIZE] as [number, number, number], size: [ARENA_HALF_SIZE * 2, 0.28, 0.2] as [number, number, number] },
        { pos: [0, 0.14, ARENA_HALF_SIZE] as [number, number, number], size: [ARENA_HALF_SIZE * 2, 0.28, 0.2] as [number, number, number] },
        { pos: [-ARENA_HALF_SIZE, 0.14, 0] as [number, number, number], size: [0.2, 0.28, ARENA_HALF_SIZE * 2] as [number, number, number] },
        { pos: [ARENA_HALF_SIZE, 0.14, 0] as [number, number, number], size: [0.2, 0.28, ARENA_HALF_SIZE * 2] as [number, number, number] },
      ].map((wall, idx) => (
        <mesh key={idx} position={wall.pos} receiveShadow castShadow>
          <boxGeometry args={wall.size} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.55} />
        </mesh>
      ))}

      {/* Corner Safety Posts */}
      {cornerPosts.map(([cx, cz], i) => (
        <mesh key={i} position={[cx, 0.4, cz]} castShadow>
          <cylinderGeometry args={[0.16, 0.18, 0.8, 16]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.4} metalness={0.45} />
        </mesh>
      ))}

      {/* Start Pad Marker at Origin */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
        <ringGeometry args={[0.72, 0.84, 32]} />
        <meshBasicMaterial color="#00d2ff" transparent opacity={0.55} />
      </mesh>

      {/* Cube Obstacles in the Environment */}
      {obstacles.map((obs) => {
        const isLockedBySensor = highlightedObstacleId === obs.id;
        return (
          <group key={obs.id} position={[obs.x, 0, obs.z]}>
            {/* Main Cube Body */}
            <mesh position={[0, obs.height * 0.5, 0]} castShadow receiveShadow>
              <boxGeometry args={[obs.width, obs.height, obs.depth]} />
              <meshStandardMaterial
                color={obs.color}
                roughness={0.42}
                metalness={0.28}
                emissive={isLockedBySensor ? obs.color : '#000000'}
                emissiveIntensity={isLockedBySensor ? 0.25 : 0}
              />
            </mesh>
            {/* Dark Structural Top Cap */}
            <mesh position={[0, obs.height + 0.025, 0]} castShadow>
              <boxGeometry args={[obs.width * 0.82, 0.05, obs.depth * 0.82]} />
              <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.75} />
            </mesh>
            {/* Base Floor Shadow/Glow Ring when targeted by HC-SR04 */}
            {isLockedBySensor && (
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
                <ringGeometry args={[Math.max(obs.width, obs.depth) * 0.65, Math.max(obs.width, obs.depth) * 0.76, 4]} />
                <meshBasicMaterial color="#f59e0b" transparent opacity={0.7} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* Composite 4-Wheel Robotic Rover (Bottom-Center Ground Pivot y=0, Forward=-Z) */}
      <group ref={roverGroupRef} position={[0, 0, 0]}>
        {/* Lower Aluminum Chassis Frame */}
        <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.72, 0.11, 1.24]} />
          <meshStandardMaterial color="#1e293b" roughness={0.36} metalness={0.72} />
        </mesh>

        {/* Front & Rear Bumpers */}
        <mesh position={[0, 0.2, -0.64]} castShadow>
          <boxGeometry args={[0.78, 0.08, 0.08]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.38} metalness={0.45} />
        </mesh>
        <mesh position={[0, 0.2, 0.63]} castShadow>
          <boxGeometry args={[0.74, 0.08, 0.07]} />
          <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.6} />
        </mesh>

        {/* Upper Electronics Deck */}
        <mesh position={[0, 0.32, 0.04]} castShadow receiveShadow>
          <boxGeometry args={[0.62, 0.09, 0.96]} />
          <meshStandardMaterial color="#0f172a" roughness={0.48} metalness={0.35} />
        </mesh>

        {/* Cyan Engineering Trim Strip */}
        <mesh position={[0, 0.37, 0.04]}>
          <boxGeometry args={[0.56, 0.015, 0.88]} />
          <meshStandardMaterial color="#00d2ff" roughness={0.25} metalness={0.5} emissive="#0088ff" emissiveIntensity={0.35} />
        </mesh>

        {/* Controller Board & Battery Module */}
        <mesh position={[0, 0.41, 0.14]} castShadow>
          <boxGeometry args={[0.38, 0.07, 0.44]} />
          <meshStandardMaterial color="#0369a1" roughness={0.4} metalness={0.3} />
        </mesh>

        {/* Status Indicator Beacon */}
        <mesh position={[0, 0.47, 0.28]}>
          <sphereGeometry args={[0.048, 16, 16]} />
          <meshStandardMaterial ref={statusLedRef} color="#38bdf8" emissive="#0284c7" emissiveIntensity={1.2} roughness={0.2} />
        </mesh>

        {/* Rear Telemetry Antenna */}
        <mesh position={[-0.22, 0.56, 0.44]} castShadow>
          <cylinderGeometry args={[0.014, 0.02, 0.38, 10]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh position={[-0.22, 0.76, 0.44]}>
          <sphereGeometry args={[0.028, 12, 12]} />
          <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.7} />
        </mesh>

        {/* Front HC-SR04 Ultrasonic Sensor Bracket */}
        <group position={[0, 0.33, -0.62]}>
          <mesh castShadow>
            <boxGeometry args={[0.34, 0.14, 0.05]} />
            <meshStandardMaterial color="#0284c7" roughness={0.42} metalness={0.25} />
          </mesh>
          {/* Left & Right Ultrasonic Transducer Barrels */}
          <mesh position={[-0.095, 0, -0.045]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.048, 0.048, 0.07, 20]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.22} />
          </mesh>
          <mesh position={[0.095, 0, -0.045]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.048, 0.048, 0.07, 20]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.22} />
          </mesh>
          {/* Dark Sensor Mesh Faces */}
          <mesh position={[-0.095, 0, -0.082]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.034, 0.034, 0.01, 16]} />
            <meshStandardMaterial color="#0f172a" roughness={0.9} />
          </mesh>
          <mesh position={[0.095, 0, -0.082]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.034, 0.034, 0.01, 16]} />
            <meshStandardMaterial color="#0f172a" roughness={0.9} />
          </mesh>
        </group>

        {/* Translucent HC-SR04 Ultrasonic Beam Cone (tip at rover, wide base outward -Z) */}
        <mesh ref={sensorBeamRef} position={[0, 0.27, -1.7]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.34, 1, 16, 1, true]} />
          <meshBasicMaterial color="#00d2ff" transparent opacity={0.12} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>

        {/* 4 Independent Wheels (Front-Left, Front-Right, Rear-Left, Rear-Right) */}
        {[
          { ref: wheelFLRef, pos: [-0.45, 0.19, -0.4] as [number, number, number] },
          { ref: wheelFRRef, pos: [0.45, 0.19, -0.4] as [number, number, number] },
          { ref: wheelRLRef, pos: [-0.45, 0.19, 0.4] as [number, number, number] },
          { ref: wheelRRRef, pos: [0.45, 0.19, 0.4] as [number, number, number] },
        ].map((w, idx) => (
          <group key={idx} position={w.pos} ref={w.ref}>
            {/* Rubber Tire */}
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
              <cylinderGeometry args={[0.19, 0.19, 0.13, 24]} />
              <meshStandardMaterial color="#0f172a" roughness={0.86} metalness={0.08} />
            </mesh>
            {/* Metallic Alloy Hub */}
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.105, 0.105, 0.138, 12]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.28} metalness={0.84} />
            </mesh>
            {/* Spoke Cross Bar for Visible Rotation */}
            <mesh>
              <boxGeometry args={[0.145, 0.28, 0.04]} />
              <meshStandardMaterial color="#f59e0b" roughness={0.35} metalness={0.5} />
            </mesh>
          </group>
        ))}
      </group>
    </>
  );
};

export const RoverScene3D: React.FC<RoverScene3DProps> = (props) => {
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const webglSupported = useMemo(() => hasWebGLContext(), []);
  const [contextLost, setContextLost] = useState(false);

  const fallbackUi = (
    <div className="w-full h-full min-h-[380px] flex flex-col items-center justify-center bg-[#060d1c] text-slate-200 p-6 text-center space-y-2 rounded-2xl border border-slate-700/80">
      <p className="text-sm font-black text-amber-400">تعذر تهيئة العرض ثلاثي الأبعاد (WebGL)</p>
      <p className="text-xs text-slate-400 max-w-md">
        يبدو أن المتصفح أو الجهاز الحالي لا يدعم تسريع WebGL المطلوب لمحاكاة البيئة ثلاثية الأبعاد. يمكنك تحديث المتصفح أو تفعيل تسريع الرسوميات.
      </p>
    </div>
  );

  if (!webglSupported) {
    return fallbackUi;
  }

  return (
    <div className="relative w-full h-full min-h-[380px] bg-[#060d1c]">
      <CanvasErrorBoundary fallback={fallbackUi}>
        <Canvas
          shadows={!isSoftwareGl}
          dpr={isSoftwareGl ? 1 : [1, 2]}
          camera={{ fov: 48, near: 0.1, far: 120, position: [0, 3.1, 4.6] }}
          gl={{
            antialias: !isSoftwareGl,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
            outputColorSpace: THREE.SRGBColorSpace,
          }}
          onCreated={({ gl }) => {
            const canvasEl = gl.domElement;
            const handleLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            const handleRestored = () => {
              setContextLost(false);
            };
            canvasEl.addEventListener('webglcontextlost', handleLost, false);
            canvasEl.addEventListener('webglcontextrestored', handleRestored, false);
          }}
          fallback={
            <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
              جاري تحميل المحرك ثلاثي الأبعاد...
            </div>
          }
        >
          <RoverWorld {...props} isSoftwareGl={isSoftwareGl} />
        </Canvas>
      </CanvasErrorBoundary>

      {contextLost && (
        <div className="absolute inset-0 bg-[#060d1c]/95 flex flex-col items-center justify-center p-4 text-center space-y-2 z-20">
          <span className="text-sm font-black text-amber-400">تم إيقاف سياق الرسوميات مؤقتاً</span>
          <span className="text-xs text-slate-300">جاري استعادة العرض ثلاثي الأبعاد للروبوت...</span>
        </div>
      )}
    </div>
  );
};
