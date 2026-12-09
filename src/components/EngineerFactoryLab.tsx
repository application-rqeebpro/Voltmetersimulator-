import React, { useCallback, useEffect, useRef, useState } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { cpp } from '@codemirror/lang-cpp';
import { oneDark } from '@codemirror/theme-one-dark';
import confetti from 'canvas-confetti';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BatteryCharging,
  Boxes,
  Cable,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  Compass,
  Cpu,
  Eye,
  Gamepad2,
  Gauge,
  Layers,
  OctagonX,
  Play,
  Radar,
  RotateCcw,
  Settings2,
  Square,
  Terminal,
  Trash2,
  Wrench,
  Zap,
} from 'lucide-react';
import { StudentUser } from '../types/mechatronics';
import { supabasePlatformService } from '../services/supabasePlatformService';
import {
  FACTORY_CODE_PRESETS,
  FACTORY_PARTS,
  FACTORY_STEPS,
  FactoryPartId,
  FactoryStepId,
  WIRING_CONNECTIONS,
} from '../data/engineerFactoryData';
import {
  EngineerFactoryScene3D,
  FactoryCameraMode,
  FactoryMotionInput,
} from './EngineerFactoryScene3D';
import {
  HCSR04_MAX_CM,
  HCSR04_STOP_THRESHOLD_CM,
  RoverDriveCommand,
  RoverLanguage,
  RoverTelemetry,
  executeRoverScript,
} from '../utils/roverScriptEngine';

interface ConsoleEntry {
  id: string;
  time: string;
  text: string;
  level: 'info' | 'action' | 'warn' | 'success' | 'error';
}

interface EngineerFactoryLabProps {
  currentUser: StudentUser | null;
  onLessonCompleted?: () => void;
}

function nowTimeStr(): string {
  return new Date().toLocaleTimeString('en-GB', { hour12: false });
}

function getStepIcon(id: FactoryStepId, isActive: boolean) {
  const cls = `w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-emerald-700 dark:text-emerald-400'}`;
  switch (id) {
    case 'parts':
      return <Boxes className={cls} />;
    case 'motors':
      return <Settings2 className={cls} />;
    case 'decks':
      return <Layers className={cls} />;
    case 'driver':
      return <Zap className={cls} />;
    case 'controller':
      return <Cpu className={cls} />;
    case 'sensor':
      return <Radar className={cls} />;
    case 'power':
      return <BatteryCharging className={cls} />;
    case 'wiring':
      return <Cable className={cls} />;
    case 'code':
      return <Code2 className={cls} />;
    case 'drive':
      return <Gamepad2 className={cls} />;
  }
}

export const EngineerFactoryLab: React.FC<EngineerFactoryLabProps> = ({
  currentUser,
  onLessonCompleted,
}) => {
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [visitedSteps, setVisitedSteps] = useState<Set<number>>(() => new Set([0]));
  const [selectedPartId, setSelectedPartId] = useState<FactoryPartId>('brass_standoff');
  const [cameraResetTrigger, setCameraResetTrigger] = useState<number>(0);

  // Code & Driving State (Steps 9 & 10)
  const [selectedPresetId, setSelectedPresetId] = useState<string>(FACTORY_CODE_PRESETS[0].id);
  const [language, setLanguage] = useState<RoverLanguage>(FACTORY_CODE_PRESETS[0].language);
  const [code, setCode] = useState<string>(FACTORY_CODE_PRESETS[0].code);

  const [cameraMode, setCameraMode] = useState<FactoryCameraMode>('follow');
  const [speedPercent, setSpeedPercent] = useState<number>(80);
  const [activeManualCmd, setActiveManualCmd] = useState<RoverDriveCommand>('idle');
  const [isRunningScript, setIsRunningScript] = useState<boolean>(false);
  const [driveResetCounter, setDriveResetCounter] = useState<number>(0);

  const [telemetry, setTelemetry] = useState<RoverTelemetry>({
    x: 0,
    z: 0,
    yawDeg: 0,
    distanceCm: 92,
    speedCmPerSec: 0,
    isBlocked: false,
    hitObstacleId: 'obs_cyl_front',
    activeMotion: 'idle',
  });

  const [consoleLogs, setConsoleLogs] = useState<ConsoleEntry[]>([
    {
      id: 'init_ef',
      time: nowTimeStr(),
      text: 'مصنع المهندس الذكي جاهز — اختر أي خطوة أو اضغط على القطع لعرض مواصفاتها.',
      level: 'info',
    },
  ]);

  const [isCompleting, setIsCompleting] = useState<boolean>(false);
  const [lessonCompleted, setLessonCompleted] = useState<boolean>(false);
  const [completionFeedback, setCompletionFeedback] = useState<string>('');

  const motionRef = useRef<FactoryMotionInput>({
    command: 'idle',
    speedMultiplier: 0.8,
  });
  const telemetryRef = useRef<RoverTelemetry>(telemetry);
  const abortControllerRef = useRef<AbortController | null>(null);
  const consoleEndRef = useRef<HTMLDivElement | null>(null);

  const currentStep = FACTORY_STEPS[stepIndex];
  const selectedPart = FACTORY_PARTS[selectedPartId] || FACTORY_PARTS.brass_standoff;

  const appendLog = useCallback((text: string, level: ConsoleEntry['level'] = 'info') => {
    setConsoleLogs((prev) => [
      ...prev.slice(-69),
      {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        time: nowTimeStr(),
        text,
        level,
      },
    ]);
  }, []);

  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [consoleLogs]);

  useEffect(() => {
    motionRef.current.speedMultiplier = speedPercent / 100;
  }, [speedPercent]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      motionRef.current.command = 'idle';
    };
  }, []);

  const stopAllMotion = useCallback(
    (logAction = true) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      setIsRunningScript(false);
      motionRef.current.command = 'idle';
      setActiveManualCmd('idle');
      if (logAction) {
        appendLog('توقف الروبوت عن الحركة.', 'info');
      }
    },
    [appendLog]
  );

  const goToStep = useCallback(
    (nextIndex: number) => {
      const clamped = Math.max(0, Math.min(FACTORY_STEPS.length - 1, nextIndex));
      if (clamped !== 9) {
        stopAllMotion(false);
      }
      setStepIndex(clamped);
      setVisitedSteps((prev) => {
        const copy = new Set(prev);
        copy.add(clamped);
        return copy;
      });
      setSelectedPartId(FACTORY_STEPS[clamped].defaultSelectedPart);
      if (clamped === 9) {
        setDriveResetCounter((c) => c + 1);
      }
    },
    [stopAllMotion]
  );

  const startManualCommand = useCallback(
    (cmd: RoverDriveCommand) => {
      if (stepIndex !== 9) return;
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
        setIsRunningScript(false);
      }

      if (cmd === 'forward' && telemetryRef.current.distanceCm <= HCSR04_STOP_THRESHOLD_CM) {
        motionRef.current.command = 'idle';
        setActiveManualCmd('idle');
        appendLog(
          `توقف تلقائي (HC-SR04): عائق على بعد ${telemetryRef.current.distanceCm} cm أمام الروبوت.`,
          'warn'
        );
        return;
      }

      motionRef.current.command = cmd;
      setActiveManualCmd(cmd);

      if (cmd === 'forward') appendLog('تحرك للأمام (4WD).', 'action');
      else if (cmd === 'backward') appendLog('رجوع للخلف.', 'action');
      else if (cmd === 'left') appendLog('انعطاف لليسار.', 'action');
      else if (cmd === 'right') appendLog('انعطاف لليمين.', 'action');
    },
    [stepIndex, appendLog]
  );

  const releaseManualCommand = useCallback(() => {
    if (isRunningScript) return;
    if (motionRef.current.command !== 'idle') {
      motionRef.current.command = 'idle';
      setActiveManualCmd('idle');
    }
  }, [isRunningScript]);

  // WASD & Arrow keys active in Step 10 Drive
  useEffect(() => {
    if (stepIndex !== 9) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable ||
          target.closest('.cm-editor'))
      ) {
        return;
      }
      if (e.repeat) return;

      const k = e.key.toLowerCase();
      if (k === 'arrowup' || k === 'w') {
        e.preventDefault();
        startManualCommand('forward');
      } else if (k === 'arrowdown' || k === 's') {
        e.preventDefault();
        startManualCommand('backward');
      } else if (k === 'arrowleft' || k === 'a') {
        e.preventDefault();
        startManualCommand('left');
      } else if (k === 'arrowright' || k === 'd') {
        e.preventDefault();
        startManualCommand('right');
      } else if (k === ' ') {
        e.preventDefault();
        stopAllMotion(true);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('.cm-editor')) return;
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) {
        releaseManualCommand();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [stepIndex, startManualCommand, releaseManualCommand, stopAllMotion]);

  const handleObstacleAutoStop = useCallback(
    (distanceCm: number) => {
      motionRef.current.command = 'idle';
      setActiveManualCmd('idle');
      appendLog(
        `حساس HC-SR04: تم رصد عائق على بعد ${distanceCm} cm — توقف تلقائي!`,
        'warn'
      );
    },
    [appendLog]
  );

  const handleRunCode = async () => {
    stopAllMotion(false);
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsRunningScript(true);
    appendLog(`تشغيل برنامج الروبوت (${language === 'cpp' ? 'Arduino C++' : 'JavaScript'})...`, 'success');

    const sleepAbortable = (ms: number) =>
      new Promise<void>((resolve, reject) => {
        if (controller.signal.aborted) {
          reject(new DOMException('Aborted', 'AbortError'));
          return;
        }
        const timer = setTimeout(() => {
          controller.signal.removeEventListener('abort', onAbort);
          resolve();
        }, Math.max(20, ms));
        const onAbort = () => {
          clearTimeout(timer);
          reject(new DOMException('Aborted', 'AbortError'));
        };
        controller.signal.addEventListener('abort', onAbort, { once: true });
      });

    const driveForDuration = async (
      cmd: RoverDriveCommand,
      ms = 900,
      label?: string
    ): Promise<void> => {
      if (controller.signal.aborted) throw new DOMException('Aborted', 'AbortError');
      if (label) appendLog(label, 'action');
      motionRef.current.command = cmd;
      setActiveManualCmd(cmd);

      const stepMs = 40;
      let elapsed = 0;
      while (elapsed < ms) {
        if (controller.signal.aborted) throw new DOMException('Aborted', 'AbortError');
        if (cmd === 'forward' && telemetryRef.current.distanceCm <= HCSR04_STOP_THRESHOLD_CM) {
          motionRef.current.command = 'idle';
          setActiveManualCmd('idle');
          break;
        }
        await sleepAbortable(Math.min(stepMs, ms - elapsed));
        elapsed += stepMs;
      }
      motionRef.current.command = 'idle';
      setActiveManualCmd('idle');
    };

    try {
      await executeRoverScript(
        code,
        language,
        {
          moveForward: (ms = 1000) => driveForDuration('forward', ms, 'أمر كود: تحرك للأمام'),
          moveBackward: (ms = 800) => driveForDuration('backward', ms, 'أمر كود: رجوع للخلف'),
          turnLeft: (ms = 650) => driveForDuration('left', ms, 'أمر كود: انعطاف يسار'),
          turnRight: (ms = 650) => driveForDuration('right', ms, 'أمر كود: انعطاف يمين'),
          stop: async () => {
            motionRef.current.command = 'idle';
            setActiveManualCmd('idle');
            appendLog('أمر كود: توقف المحركات', 'info');
          },
          delay: (ms = 500) => sleepAbortable(ms),
          getDistance: () => telemetryRef.current.distanceCm,
          log: (msg: unknown) => appendLog(`Serial: ${String(msg)}`, 'info'),
        },
        controller.signal
      );
      if (!controller.signal.aborted) {
        appendLog('اكتمل تنفيذ الكود بنجاح.', 'success');
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        appendLog('تم إيقاف تنفيذ الكود.', 'warn');
      } else {
        appendLog(`خطأ في الكود: ${err?.message || String(err)}`, 'error');
      }
    } finally {
      motionRef.current.command = 'idle';
      setActiveManualCmd('idle');
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsRunningScript(false);
    }
  };

  const handleUploadCodeAndDrive = () => {
    goToStep(9);
    appendLog('تم رفع الكود إلى لوحة Arduino UNO بنجاح — جاري تشغيل الاختبار الميداني!', 'success');
    setTimeout(() => {
      handleRunCode();
    }, 350);
  };

  const handleCompleteLesson = async () => {
    if (isCompleting) return;
    setIsCompleting(true);
    try {
      const studentId = currentUser?.id || 'guest_trial_student';
      const studentName = currentUser?.name || 'طالب الفترة التجريبية';
      const res = await supabasePlatformService.recordEngineerFactoryProgress({
        studentId,
        studentName,
        phone: currentUser?.phone,
        lessonId: 'engineer_factory',
        lessonTitle: 'مصنع المهندس الذكي (بناء وبرمجة وقيادة الروبوت 3D)',
        languageUsed: language,
        lastDistanceCm: telemetryRef.current.distanceCm,
      });
      setLessonCompleted(true);
      setCompletionFeedback(res.message);
      appendLog(res.message, 'success');
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.65 },
      });
      onLessonCompleted?.();
    } finally {
      setIsCompleting(false);
    }
  };

  const distanceRatio = Math.max(0, Math.min(100, (telemetry.distanceCm / HCSR04_MAX_CM) * 100));
  const sensorTone = telemetry.isBlocked
    ? { text: 'text-rose-600 dark:text-rose-400', bar: 'bg-rose-500', badge: 'توقف تلقائي!' }
    : telemetry.distanceCm <= 65
    ? { text: 'text-amber-600 dark:text-amber-400', bar: 'bg-amber-400', badge: 'اقتراب عائق' }
    : { text: 'text-emerald-600 dark:text-emerald-400', bar: 'bg-emerald-500', badge: 'مسار آمن' };

  return (
    <section className="rounded-3xl bg-white dark:bg-[#071022] border border-slate-200 dark:border-[#00d2ff]/25 shadow-xl overflow-hidden flex flex-col">
      {/* 1. Top Workbench Studio Bar */}
      <header className="px-4 sm:px-6 py-3 bg-white dark:bg-[#0a1329] border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#0b826a] to-emerald-500 text-white flex items-center justify-center shrink-0 shadow-md">
            <Wrench className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white tracking-tight">
                مصنع المهندس الذكي — تجميع وبرمجة الروبوت 3D
              </h2>
              <span
                className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-emerald-100 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/30"
                dir="ltr"
              >
                STEP {currentStep.numberStr} / 10 · {currentStep.titleEn.toUpperCase()}
              </span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-400">
              {currentStep.subtitleAr}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {completionFeedback && (
            <span className="text-[11px] text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-500/40 px-2.5 py-1 rounded-xl font-bold">
              {completionFeedback}
            </span>
          )}

          <button
            type="button"
            onClick={() => setCameraResetTrigger((c) => c + 1)}
            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 transition"
          >
            <RotateCcw className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>ضبط المنظور</span>
          </button>

          <button
            type="button"
            onClick={handleCompleteLesson}
            disabled={isCompleting}
            className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition active:scale-95 shadow-md ${
              lessonCompleted
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                : 'bg-gradient-to-r from-[#f59e0b] to-[#fbbf24] hover:from-[#fbbf24] hover:to-[#fcd34d] text-[#040915]'
            } disabled:opacity-60`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {isCompleting
                ? 'جاري الحفظ...'
                : lessonCompleted
                ? 'تم إكمال المشروع ✓'
                : 'إكمال الدرس'}
            </span>
          </button>
        </div>
      </header>

      {/* 2. Main Split Stage: 3D Cutting-Mat Workbench (Left/Center) + Context Inspector Panel (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* 3D Interactive Workbench Viewport */}
        <div className="lg:col-span-8 relative min-h-[420px] sm:min-h-[480px] lg:min-h-[550px] bg-[#dce6ed] border-b lg:border-b-0 lg:border-l border-slate-200 dark:border-slate-800">
          <EngineerFactoryScene3D
            stepIndex={stepIndex}
            selectedPartId={selectedPartId}
            onSelectPart={(pid) => setSelectedPartId(pid)}
            cameraMode={cameraMode}
            cameraResetTrigger={cameraResetTrigger}
            motionRef={motionRef}
            telemetryRef={telemetryRef}
            driveResetCounter={driveResetCounter}
            onTelemetryUpdate={setTelemetry}
            onObstacleAutoStop={handleObstacleAutoStop}
          />

          {/* Top-Right WORKBENCH Badge (Solid, zero backdrop-blur over WebGL) */}
          <div className="absolute top-3 right-3 z-10 flex flex-col gap-1.5 items-start pointer-events-none">
            <div className="bg-white/95 border border-emerald-600/30 rounded-xl px-3 py-1.5 shadow-md flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              <span className="text-[11px] font-mono font-black text-emerald-900" dir="ltr">
                WORKBENCH · Step {stepIndex + 1}: {currentStep.titleEn}
              </span>
            </div>
            {stepIndex < 9 && (
              <div className="bg-slate-900/90 text-white rounded-xl px-3 py-1 text-[11px] font-bold shadow">
                اضغط على أي قطعة في الروبوت لعرض مواصفاتها الهندسية
              </div>
            )}
          </div>

          {/* Top-Left Camera / Live Sensor Badge */}
          {stepIndex === 9 ? (
            <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5 items-start">
              <div className="flex items-center gap-1 bg-slate-900/95 border border-slate-700 rounded-xl p-1 shadow-lg text-[11px] font-bold text-slate-200">
                <Camera className="w-3.5 h-3.5 text-emerald-400 mx-1" />
                {[
                  { id: 'follow', label: 'تتبع' },
                  { id: 'orbit', label: 'حر' },
                  { id: 'top', label: 'علوي' },
                ].map((cam) => (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => setCameraMode(cam.id as FactoryCameraMode)}
                    className={`px-2 py-1 rounded-lg transition ${
                      cameraMode === cam.id
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {cam.label}
                  </button>
                ))}
              </div>

              <div className="bg-slate-900/95 border border-slate-700 rounded-xl px-3 py-1.5 text-[11px] font-mono flex items-center gap-2 shadow-lg text-white">
                <Eye className="w-3.5 h-3.5 text-[#00d2ff]" />
                <span>HC-SR04:</span>
                <span className="font-black text-amber-300" dir="ltr">
                  {telemetry.distanceCm} cm
                </span>
              </div>

              {telemetry.isBlocked && (
                <div className="bg-rose-950/95 border border-rose-500 text-rose-100 rounded-xl px-3 py-1.5 text-[11px] font-black flex items-center gap-1.5 shadow-lg">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>توقف تلقائي — عائق أمام الحساس!</span>
                </div>
              )}
            </div>
          ) : (
            <div className="absolute bottom-3 left-3 z-10 bg-white/95 border border-slate-300 rounded-xl px-2.5 py-1 text-[10px] font-mono font-bold text-slate-700 shadow pointer-events-none" dir="ltr">
              Drag: Rotate · Scroll: Zoom · Click Part: Specs
            </div>
          )}
        </div>

        {/* Right Context Inspector Panel */}
        <aside className="lg:col-span-4 bg-slate-50 dark:bg-[#091224] flex flex-col justify-between max-h-[680px] lg:max-h-[580px] overflow-y-auto">
          {/* Panel Mode A: Steps 01..07 — Selected Part Technical Datasheet + Assembly Instructions */}
          {stepIndex <= 6 && (
            <div className="p-4 sm:p-5 space-y-4 flex-1 flex flex-col justify-between">
              <div className="space-y-4">
                {/* Active Step Brief */}
                <div className="bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-700/50 rounded-2xl p-3 space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-black text-emerald-800 dark:text-emerald-300">
                    <span>تعليمات الخطوة {currentStep.numberStr}</span>
                    <span>{currentStep.titleAr}</span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                    {currentStep.instructionAr}
                  </p>
                </div>

                {/* Clickable Part Chips */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    اختر قطعة لعرض مواصفاتها:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {currentStep.highlightedParts.map((pid) => {
                      const part = FACTORY_PARTS[pid];
                      const active = selectedPartId === pid;
                      return (
                        <button
                          key={pid}
                          type="button"
                          onClick={() => setSelectedPartId(pid)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                            active
                              ? 'bg-[#0b826a] text-white border-[#0b826a] shadow-xs'
                              : 'bg-white dark:bg-[#0e1930] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-500'
                          }`}
                        >
                          {part.nameAr.split('(')[0].trim()}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Selected Part Datasheet Card (Like BRASS STANDOFF, M3 in the video) */}
                <div className="bg-white dark:bg-[#0d172e] border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-3 shadow-xs">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono font-bold text-slate-400" dir="ltr">
                      <span>{selectedPart.category}</span>
                      <span className="text-emerald-600 dark:text-emerald-400">
                        {selectedPart.quantityLabel}
                      </span>
                    </div>
                    <h3 className="text-sm font-black text-slate-900 dark:text-white tracking-tight" dir="ltr">
                      {selectedPart.nameEn}
                    </h3>
                    <div className="text-xs font-bold text-[#0b826a] dark:text-emerald-400">
                      {selectedPart.nameAr}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed pt-1">
                      {selectedPart.description}
                    </p>
                  </div>

                  {/* SPECS Breakdown Table */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <div className="text-[10px] font-mono font-black tracking-wider text-slate-400 uppercase" dir="ltr">
                      SPECS
                    </div>
                    <div className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                      {selectedPart.specs.map((row) => (
                        <div key={row.label} className="py-1.5 flex items-start justify-between gap-3">
                          <span className="font-mono font-bold text-[11px] text-slate-500 dark:text-slate-400 shrink-0" dir="ltr">
                            {row.label}
                          </span>
                          <div className="text-left">
                            <span className="font-mono font-black text-[11px] text-slate-900 dark:text-white block" dir="ltr">
                              {row.value}
                            </span>
                            {row.note && (
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                                {row.note}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-2.5 text-[11px] text-amber-900 dark:text-amber-200">
                    <strong className="font-black">نصيحة التركيب: </strong>
                    {selectedPart.assemblyTip}
                  </div>
                </div>
              </div>

              {/* Next / Prev Step Controls */}
              <div className="pt-4 flex items-center gap-2">
                {stepIndex > 0 && (
                  <button
                    type="button"
                    onClick={() => goToStep(stepIndex - 1)}
                    className="px-3 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1 hover:bg-slate-100 transition"
                  >
                    <ChevronRight className="w-4 h-4" />
                    <span>السابق</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => goToStep(stepIndex + 1)}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#0b826a] to-emerald-600 hover:from-[#096e59] hover:to-emerald-500 text-white text-xs font-black flex items-center justify-center gap-2 shadow-md transition active:scale-95"
                >
                  <span>
                    الانتقال للخطوة {FACTORY_STEPS[stepIndex + 1].numberStr}: {FACTORY_STEPS[stepIndex + 1].titleAr}
                  </span>
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Panel Mode B: Step 08 — Color-Coded Pinout Wiring Table */}
          {stepIndex === 7 && (
            <div className="p-4 sm:p-5 space-y-4 flex-1 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-700/50 rounded-2xl p-3 space-y-1">
                  <div className="text-xs font-black text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                    <Cable className="w-4 h-4" />
                    <span>مخطط التوصيل الكهربائي (Wiring Pinout)</span>
                  </div>
                  <p className="text-[11px] text-slate-700 dark:text-slate-300">
                    تم إسقاط الأسلاك الملونة ثلاثية الأبعاد على النموذج. تأكد من مطابقة كل منفذ قبل تشغيل الكود:
                  </p>
                </div>

                <div className="space-y-2">
                  {WIRING_CONNECTIONS.map((w) => (
                    <div
                      key={w.id}
                      className="bg-white dark:bg-[#0d172e] border border-slate-200 dark:border-slate-700 rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs shadow-2xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/20"
                          style={{ backgroundColor: w.wireHex }}
                          title={w.wireColorName}
                        />
                        <div className="min-w-0">
                          <div className="font-mono font-bold text-[11px] text-slate-900 dark:text-white truncate" dir="ltr">
                            {w.fromModule} ({w.fromPin}) → {w.toModule} ({w.toPin})
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400">
                            {w.purpose}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                        {w.wireColorName}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => goToStep(6)}
                  className="px-3 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1"
                >
                  <ChevronRight className="w-4 h-4" />
                  <span>السابق</span>
                </button>
                <button
                  type="button"
                  onClick={() => goToStep(8)}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#0b826a] to-emerald-600 hover:from-[#096e59] hover:to-emerald-500 text-white text-xs font-black flex items-center justify-center gap-2 shadow-md transition"
                >
                  <span>الخطوة 09: كتابة ورفع الكود</span>
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Panel Mode C: Step 09 — Arduino C++ / JS Code Upload Panel */}
          {stepIndex === 8 && (
            <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Code2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span>UPLOAD THE CODE</span>
                  </span>

                  <div className="flex rounded-lg overflow-hidden border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#050b18] text-[10px] font-mono font-bold">
                    <button
                      type="button"
                      onClick={() => setLanguage('cpp')}
                      className={`px-2.5 py-1 transition ${
                        language === 'cpp'
                          ? 'bg-[#0b826a] text-white'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      C++
                    </button>
                    <button
                      type="button"
                      onClick={() => setLanguage('javascript')}
                      className={`px-2.5 py-1 transition ${
                        language === 'javascript'
                          ? 'bg-[#0b826a] text-white'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      JS
                    </button>
                  </div>
                </div>

                <select
                  value={selectedPresetId}
                  onChange={(e) => {
                    const p = FACTORY_CODE_PRESETS.find((item) => item.id === e.target.value);
                    if (p) {
                      setSelectedPresetId(p.id);
                      setLanguage(p.language);
                      setCode(p.code);
                    }
                  }}
                  className="w-full bg-white dark:bg-[#0e1930] border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-emerald-500"
                >
                  {FACTORY_CODE_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>

                <div dir="ltr" className="rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700 bg-[#282c34]">
                  <CodeMirror
                    value={code}
                    height="270px"
                    theme={oneDark}
                    extensions={[language === 'cpp' ? cpp() : javascript()]}
                    onChange={(v) => setCode(v)}
                    basicSetup={{
                      lineNumbers: true,
                      highlightActiveLineGutter: true,
                      foldGutter: false,
                      autocompletion: true,
                    }}
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => goToStep(7)}
                  className="px-3 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1"
                >
                  <ChevronRight className="w-4 h-4" />
                  <span>الأسلاك</span>
                </button>
                <button
                  type="button"
                  onClick={handleUploadCodeAndDrive}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#0088ff] to-[#0055ea] hover:from-[#0077ee] hover:to-[#0044cc] text-white text-xs font-black flex items-center justify-center gap-2 shadow-lg transition active:scale-95"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>رفع الكود وتشغيل القيادة (Step 10)</span>
                </button>
              </div>
            </div>
          )}

          {/* Panel Mode D: Step 10 — Live Drive Controller + HC-SR04 + Console */}
          {stepIndex === 9 && (
            <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-3">
                {/* Auto Code Run / Reset */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRunCode}
                    disabled={isRunningScript}
                    className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-[#0b826a] to-emerald-600 hover:from-[#096e59] hover:to-emerald-500 disabled:opacity-60 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-sm transition"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{isRunningScript ? 'الكود قيد التشغيل...' : 'تشغيل الكود التلقائي'}</span>
                  </button>

                  {isRunningScript && (
                    <button
                      type="button"
                      onClick={() => stopAllMotion(true)}
                      className="py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center gap-1"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span>إيقاف</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      stopAllMotion(false);
                      setDriveResetCounter((c) => c + 1);
                      appendLog('تمت إعادة الروبوت لنقطة الانطلاق.', 'info');
                    }}
                    className="py-2 px-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200"
                    title="إعادة الروبوت للبداية"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* D-Pad Manual Drive + Speed */}
                <div className="bg-white dark:bg-[#0d172e] border border-slate-200 dark:border-slate-700 rounded-2xl p-3 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-black text-slate-800 dark:text-white flex items-center gap-1.5">
                      <Compass className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>DRIVE IT — تحكم يدوي</span>
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">WASD / الأسهم</span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div className="grid grid-cols-3 gap-1.5 w-40 select-none shrink-0" dir="ltr">
                      <div />
                      <button
                        type="button"
                        onPointerDown={() => startManualCommand('forward')}
                        onPointerUp={releaseManualCommand}
                        onPointerLeave={releaseManualCommand}
                        onPointerCancel={releaseManualCommand}
                        className={`h-10 rounded-xl border font-bold text-[10px] flex flex-col items-center justify-center transition active:scale-95 ${
                          activeManualCmd === 'forward'
                            ? 'bg-emerald-600 text-white border-emerald-500'
                            : 'bg-slate-50 dark:bg-[#081022] hover:bg-emerald-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                        <span>أمام</span>
                      </button>
                      <div />

                      <button
                        type="button"
                        onPointerDown={() => startManualCommand('left')}
                        onPointerUp={releaseManualCommand}
                        onPointerLeave={releaseManualCommand}
                        onPointerCancel={releaseManualCommand}
                        className={`h-10 rounded-xl border font-bold text-[10px] flex flex-col items-center justify-center transition active:scale-95 ${
                          activeManualCmd === 'left'
                            ? 'bg-emerald-600 text-white border-emerald-500'
                            : 'bg-slate-50 dark:bg-[#081022] hover:bg-emerald-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>يسار</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => stopAllMotion(true)}
                        className="h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-600 text-rose-700 dark:text-rose-300 hover:text-white border border-rose-300 dark:border-rose-700 font-black text-[10px] flex flex-col items-center justify-center transition"
                      >
                        <OctagonX className="w-3.5 h-3.5" />
                        <span>توقف</span>
                      </button>

                      <button
                        type="button"
                        onPointerDown={() => startManualCommand('right')}
                        onPointerUp={releaseManualCommand}
                        onPointerLeave={releaseManualCommand}
                        onPointerCancel={releaseManualCommand}
                        className={`h-10 rounded-xl border font-bold text-[10px] flex flex-col items-center justify-center transition active:scale-95 ${
                          activeManualCmd === 'right'
                            ? 'bg-emerald-600 text-white border-emerald-500'
                            : 'bg-slate-50 dark:bg-[#081022] hover:bg-emerald-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                        <span>يمين</span>
                      </button>

                      <div />
                      <button
                        type="button"
                        onPointerDown={() => startManualCommand('backward')}
                        onPointerUp={releaseManualCommand}
                        onPointerLeave={releaseManualCommand}
                        onPointerCancel={releaseManualCommand}
                        className={`h-10 rounded-xl border font-bold text-[10px] flex flex-col items-center justify-center transition active:scale-95 ${
                          activeManualCmd === 'backward'
                            ? 'bg-emerald-600 text-white border-emerald-500'
                            : 'bg-slate-50 dark:bg-[#081022] hover:bg-emerald-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                        <span>خلف</span>
                      </button>
                      <div />
                    </div>

                    <div className="flex-1 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-600 dark:text-slate-300 font-bold flex items-center gap-1">
                          <Gauge className="w-3.5 h-3.5 text-emerald-600" />
                          <span>السرعة</span>
                        </span>
                        <span className="font-mono font-black text-emerald-700 dark:text-emerald-400">
                          {speedPercent}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={40}
                        max={100}
                        step={5}
                        value={speedPercent}
                        onChange={(e) => setSpeedPercent(Number(e.target.value))}
                        className="w-full accent-emerald-600 cursor-pointer"
                      />
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 flex justify-between" dir="ltr">
                        <span>POS: ({telemetry.x.toFixed(1)}, {telemetry.z.toFixed(1)})</span>
                        <span>{telemetry.yawDeg}°</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Live HC-SR04 Readout */}
                <div className="bg-white dark:bg-[#0d172e] border border-slate-200 dark:border-slate-700 rounded-2xl p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-black text-slate-800 dark:text-white flex items-center gap-1.5">
                      <Radar className="w-4 h-4 text-[#0088ff]" />
                      <span>حساس المسافة HC-SR04</span>
                    </span>
                    <span className={`font-black font-mono text-sm ${sensorTone.text}`} dir="ltr">
                      {telemetry.distanceCm} cm
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-100 ${sensorTone.bar}`}
                      style={{ width: `${distanceRatio}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                    <span>{sensorTone.badge}</span>
                    <span dir="ltr">Stop ≤ {HCSR04_STOP_THRESHOLD_CM} cm</span>
                  </div>
                </div>

                {/* Live Console Log */}
                <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#050b18] text-slate-200">
                  <div className="px-3 py-1.5 bg-[#0a1329] border-b border-slate-800 flex items-center justify-between text-[11px]">
                    <span className="font-bold flex items-center gap-1.5">
                      <Terminal className="w-3.5 h-3.5 text-amber-400" />
                      <span>سجل القيادة والأحداث</span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setConsoleLogs([
                          { id: `${Date.now()}`, time: nowTimeStr(), text: 'تم مسح السجل.', level: 'info' },
                        ])
                      }
                      className="text-slate-400 hover:text-white flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="h-24 overflow-y-auto px-3 py-2 font-mono text-[10px] space-y-1">
                    {consoleLogs.map((entry) => {
                      const cls =
                        entry.level === 'warn'
                          ? 'text-amber-300'
                          : entry.level === 'error'
                          ? 'text-rose-400'
                          : entry.level === 'success'
                          ? 'text-emerald-400'
                          : entry.level === 'action'
                          ? 'text-sky-300'
                          : 'text-slate-300';
                      return (
                        <div key={entry.id} className="flex items-start gap-1.5">
                          <span className="text-slate-500 shrink-0" dir="ltr">
                            [{entry.time}]
                          </span>
                          <span className={cls}>{entry.text}</span>
                        </div>
                      );
                    })}
                    <div ref={consoleEndRef} />
                  </div>
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* 3. Bottom 10-Step Workbench Dock (01 Parts .. 10 Drive — Matches Video) */}
      <div className="bg-slate-100 dark:bg-[#050b18] border-t border-slate-200 dark:border-slate-800 px-3 py-2.5">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {FACTORY_STEPS.map((st, idx) => {
            const isActive = stepIndex === idx;
            const isVisited = visitedSteps.has(idx);
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => goToStep(idx)}
                className={`min-w-[104px] flex-1 px-2.5 py-2 rounded-2xl border text-right transition flex items-center gap-2 shrink-0 ${
                  isActive
                    ? 'bg-[#0b826a] text-white border-[#0b826a] shadow-md'
                    : isVisited
                    ? 'bg-white dark:bg-[#0c1730] text-slate-800 dark:text-slate-100 border-emerald-300 dark:border-emerald-700/50 hover:border-emerald-500'
                    : 'bg-white/80 dark:bg-[#0a1329] text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-emerald-400'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                    isActive
                      ? 'bg-white/20'
                      : 'bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60'
                  }`}
                >
                  {getStepIcon(st.id, isActive)}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-1 text-[10px] font-mono opacity-80" dir="ltr">
                    <span>{st.numberStr}</span>
                    <span>·</span>
                    <span className="truncate">{st.titleEn}</span>
                  </div>
                  <div className="text-xs font-black truncate">{st.titleAr}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
