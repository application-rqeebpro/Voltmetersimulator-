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
  Bot,
  Camera,
  CheckCircle2,
  Code2,
  Compass,
  Eye,
  Gauge,
  OctagonX,
  Play,
  Radar,
  RotateCcw,
  Square,
  Terminal,
  Trash2,
} from 'lucide-react';
import { StudentUser } from '../types/mechatronics';
import { supabasePlatformService } from '../services/supabasePlatformService';
import { RoverCameraMode, RoverMotionInput, RoverScene3D } from './RoverScene3D';
import {
  DEFAULT_ARENA_OBSTACLES,
  HCSR04_MAX_CM,
  HCSR04_STOP_THRESHOLD_CM,
  ROVER_CODE_PRESETS,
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

interface RoverSimulatorLabProps {
  currentUser: StudentUser | null;
  onLessonCompleted?: () => void;
}

function nowTimeStr(): string {
  const d = new Date();
  return d.toLocaleTimeString('en-GB', { hour12: false });
}

export const RoverSimulatorLab: React.FC<RoverSimulatorLabProps> = ({
  currentUser,
  onLessonCompleted,
}) => {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(ROVER_CODE_PRESETS[0].id);
  const [language, setLanguage] = useState<RoverLanguage>(ROVER_CODE_PRESETS[0].language);
  const [code, setCode] = useState<string>(ROVER_CODE_PRESETS[0].code);

  const [cameraMode, setCameraMode] = useState<RoverCameraMode>('follow');
  const [speedPercent, setSpeedPercent] = useState<number>(80);
  const [activeManualCmd, setActiveManualCmd] = useState<RoverDriveCommand>('idle');
  const [isRunningScript, setIsRunningScript] = useState<boolean>(false);
  const [resetCounter, setResetCounter] = useState<number>(0);

  const [telemetry, setTelemetry] = useState<RoverTelemetry>({
    x: 0,
    z: 0,
    yawDeg: 0,
    distanceCm: 64,
    speedCmPerSec: 0,
    isBlocked: false,
    hitObstacleId: 'obs_front',
    activeMotion: 'idle',
  });

  const [consoleLogs, setConsoleLogs] = useState<ConsoleEntry[]>([
    {
      id: 'init_1',
      time: nowTimeStr(),
      text: 'جاهز للمحاكاة — استخدم أزرار التحكم اليدوي أو اضغط "تشغيل الكود".',
      level: 'info',
    },
  ]);

  const [isCompleting, setIsCompleting] = useState<boolean>(false);
  const [lessonCompleted, setLessonCompleted] = useState<boolean>(false);
  const [completionFeedback, setCompletionFeedback] = useState<string>('');

  const motionRef = useRef<RoverMotionInput>({
    command: 'idle',
    speedMultiplier: 0.8,
  });

  const telemetryRef = useRef<RoverTelemetry>(telemetry);
  const abortControllerRef = useRef<AbortController | null>(null);
  const consoleEndRef = useRef<HTMLDivElement | null>(null);
  const editorContainerRef = useRef<HTMLDivElement | null>(null);

  const appendLog = useCallback((text: string, level: ConsoleEntry['level'] = 'info') => {
    setConsoleLogs((prev) => {
      const next = [
        ...prev.slice(-79),
        {
          id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          time: nowTimeStr(),
          text,
          level,
        },
      ];
      return next;
    });
  }, []);

  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [consoleLogs]);

  // Keep speed multiplier synchronized
  useEffect(() => {
    motionRef.current.speedMultiplier = speedPercent / 100;
  }, [speedPercent]);

  // Cleanup any running script on unmount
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

  const startManualCommand = useCallback(
    (cmd: RoverDriveCommand) => {
      // Stop running script if manual override pressed
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
        setIsRunningScript(false);
      }

      if (cmd === 'forward' && telemetryRef.current.distanceCm <= HCSR04_STOP_THRESHOLD_CM) {
        motionRef.current.command = 'idle';
        setActiveManualCmd('idle');
        appendLog(
          `توقف تلقائي (HC-SR04): يوجد عائق على بعد ${telemetryRef.current.distanceCm} cm أمام الروبوت.`,
          'warn'
        );
        return;
      }

      motionRef.current.command = cmd;
      setActiveManualCmd(cmd);

      if (cmd === 'forward') appendLog('الروبوت يتحرك للأمام.', 'action');
      else if (cmd === 'backward') appendLog('الروبوت يتحرك للخلف.', 'action');
      else if (cmd === 'left') appendLog('الروبوت ينعطف لليسار.', 'action');
      else if (cmd === 'right') appendLog('الروبوت ينعطف لليمين.', 'action');
      else if (cmd === 'idle') appendLog('توقف الروبوت يدوياً.', 'info');
    },
    [appendLog]
  );

  const releaseManualCommand = useCallback(() => {
    if (isRunningScript) return;
    if (motionRef.current.command !== 'idle') {
      motionRef.current.command = 'idle';
      setActiveManualCmd('idle');
    }
  }, [isRunningScript]);

  // Keyboard Arrow / WASD support (ignored when typing inside the CodeMirror editor or inputs)
  useEffect(() => {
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
  }, [startManualCommand, releaseManualCommand, stopAllMotion]);

  const handleObstacleAutoStop = useCallback(
    (distanceCm: number) => {
      motionRef.current.command = 'idle';
      setActiveManualCmd('idle');
      appendLog(
        `حساس HC-SR04: تم اكتشاف عائق على بعد ${distanceCm} cm — توقف الروبوت تلقائياً.`,
        'warn'
      );
    },
    [appendLog]
  );

  const handleResetArena = () => {
    stopAllMotion(false);
    setResetCounter((c) => c + 1);
    appendLog('تمت إعادة ضبط موضع الروبوت إلى نقطة البداية (0, 0).', 'info');
  };

  const handleSelectPreset = (presetId: string) => {
    const found = ROVER_CODE_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setSelectedPresetId(found.id);
    setLanguage(found.language);
    setCode(found.code);
    appendLog(`تم تحميل القالب البرمجي: ${found.title}`, 'info');
  };

  const handleRunCode = async () => {
    stopAllMotion(false);

    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsRunningScript(true);
    appendLog(`تم تشغيل الكود (${language === 'cpp' ? 'Arduino C++' : 'JavaScript'})...`, 'success');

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
      if (controller.signal.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }
      if (label) appendLog(label, 'action');
      motionRef.current.command = cmd;
      setActiveManualCmd(cmd);

      const stepMs = 40;
      let elapsed = 0;
      while (elapsed < ms) {
        if (controller.signal.aborted) {
          throw new DOMException('Aborted', 'AbortError');
        }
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
          moveForward: (ms = 1000) => driveForDuration('forward', ms, 'الروبوت يتحرك للأمام.'),
          moveBackward: (ms = 800) => driveForDuration('backward', ms, 'الروبوت يتحرك للخلف.'),
          turnLeft: (ms = 650) => driveForDuration('left', ms, 'الروبوت ينعطف لليسار.'),
          turnRight: (ms = 650) => driveForDuration('right', ms, 'الروبوت ينعطف لليمين.'),
          stop: async () => {
            motionRef.current.command = 'idle';
            setActiveManualCmd('idle');
            appendLog('أمر برمجي: إيقاف المحركات (stop).', 'info');
          },
          delay: (ms = 500) => sleepAbortable(ms),
          getDistance: () => telemetryRef.current.distanceCm,
          log: (msg: unknown) => appendLog(`مخرج الكود: ${String(msg)}`, 'info'),
        },
        controller.signal
      );

      if (!controller.signal.aborted) {
        appendLog('اكتمل تنفيذ الكود بنجاح.', 'success');
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        appendLog('تم إيقاف تنفيذ الكود يدوياً.', 'warn');
      } else {
        appendLog(`خطأ برمجي في الكود: ${err?.message || String(err)}`, 'error');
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
        lessonId: 'rover_3d',
        lessonTitle: 'محاكي الروبوت ثلاثي الأبعاد (3D RoverKit & HC-SR04)',
        languageUsed: language,
        lastDistanceCm: telemetryRef.current.distanceCm,
      });

      setLessonCompleted(true);
      setCompletionFeedback(res.message);
      appendLog(res.message, 'success');
      confetti({
        particleCount: 75,
        spread: 65,
        origin: { y: 0.65 },
      });
      onLessonCompleted?.();
    } finally {
      setIsCompleting(false);
    }
  };

  const distanceRatio = Math.max(0, Math.min(100, (telemetry.distanceCm / HCSR04_MAX_CM) * 100));
  const sensorTone = telemetry.isBlocked
    ? {
        badge: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
        bar: 'bg-rose-500',
        text: 'text-rose-400',
        statusLabel: 'عائق قريب جداً — توقف تلقائي',
      }
    : telemetry.distanceCm <= 65
    ? {
        badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
        bar: 'bg-amber-400',
        text: 'text-amber-400',
        statusLabel: 'تحذير: اقتراب من عائق',
      }
    : {
        badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
        bar: 'bg-[#00d2ff]',
        text: 'text-emerald-400',
        statusLabel: 'المسار أمام الروبوت آمن',
      };

  return (
    <section className="rounded-3xl bg-[#050b18] text-slate-100 border border-[#00d2ff]/25 shadow-2xl overflow-hidden flex flex-col">
      {/* Top Simulator Studio Header */}
      <header className="px-4 sm:px-6 py-3.5 bg-[#0a1329] border-b border-[#00d2ff]/20 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#0088ff] to-[#00d2ff] text-[#040915] flex items-center justify-center shrink-0 shadow-lg shadow-[#0088ff]/25">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-black text-white tracking-tight">
                محاكي الروبوت ثلاثي الأبعاد (3D RoverKit)
              </h2>
              <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-[#00d2ff]/15 text-[#00d2ff] border border-[#00d2ff]/30">
                THREE.JS + HC-SR04
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              اكتب كود التحكم أو استخدم لوحة القيادة اليدوية لمحاكاة سيارة روبوتية بأربع عجلات وحساس مسافة حي
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {completionFeedback && (
            <span className="text-[11px] text-emerald-300 bg-emerald-950/70 border border-emerald-500/40 px-2.5 py-1 rounded-xl">
              {completionFeedback}
            </span>
          )}

          <button
            type="button"
            onClick={handleCompleteLesson}
            disabled={isCompleting}
            className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition active:scale-95 shadow-lg ${
              lessonCompleted
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-400/50'
                : 'bg-gradient-to-r from-[#f59e0b] to-[#fbbf24] hover:from-[#fbbf24] hover:to-[#fcd34d] text-[#040915] shadow-[#f59e0b]/25'
            } disabled:opacity-60`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {isCompleting
                ? 'جاري تسجيل التقدم...'
                : lessonCompleted
                ? 'تم إكمال الدرس ✓'
                : 'إكمال الدرس'}
            </span>
          </button>
        </div>
      </header>

      {/* Main Split Workspace: Left Panel (Code + Manual Controls) | Right Panel (3D View) */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* 1. LEFT PANEL: Code Editor + Run + Manual Controls */}
        <div className="lg:col-span-5 bg-[#081022] border-b lg:border-b-0 lg:border-l border-slate-800 flex flex-col">
          {/* Editor Controls Header */}
          <div className="px-4 py-2.5 bg-[#0c1730] border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Code2 className="w-4 h-4 text-[#00d2ff]" />
              <span className="text-xs font-bold text-slate-200">محرر أوامر الروبوت</span>
            </div>

            <div className="flex items-center gap-1.5">
              {/* Preset Selector */}
              <select
                value={selectedPresetId}
                onChange={(e) => handleSelectPreset(e.target.value)}
                className="bg-[#050b18] text-slate-200 text-[11px] font-semibold px-2 py-1 rounded-lg border border-slate-700 focus:outline-none focus:border-[#00d2ff] max-w-[165px]"
                aria-label="اختر نموذج كود جاهز"
              >
                {ROVER_CODE_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>

              {/* Language Switcher */}
              <div className="flex rounded-lg overflow-hidden border border-slate-700 bg-[#050b18] text-[10px] font-mono font-bold">
                <button
                  type="button"
                  onClick={() => setLanguage('javascript')}
                  className={`px-2 py-1 transition ${
                    language === 'javascript'
                      ? 'bg-[#0088ff] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  JS
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('cpp')}
                  className={`px-2 py-1 transition ${
                    language === 'cpp'
                      ? 'bg-[#0088ff] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  C++
                </button>
              </div>
            </div>
          </div>

          {/* CodeMirror Editor (LTR for clean code alignment) */}
          <div ref={editorContainerRef} dir="ltr" className="border-b border-slate-800 bg-[#282c34]">
            <CodeMirror
              value={code}
              height="245px"
              theme={oneDark}
              extensions={[language === 'cpp' ? cpp() : javascript()]}
              onChange={(val) => setCode(val)}
              basicSetup={{
                lineNumbers: true,
                highlightActiveLineGutter: true,
                foldGutter: false,
                autocompletion: true,
              }}
            />
          </div>

          {/* Script Run / Stop / Reset Buttons & API Reference */}
          <div className="px-4 py-3 bg-[#0a1428] border-b border-slate-800 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRunCode}
                disabled={isRunningScript}
                className="flex-1 min-w-[130px] py-2 px-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 disabled:opacity-60 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-md shadow-emerald-900/40 transition active:scale-95"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{isRunningScript ? 'جاري التنفيذ...' : 'تشغيل الكود'}</span>
              </button>

              {isRunningScript && (
                <button
                  type="button"
                  onClick={() => stopAllMotion(true)}
                  className="py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center gap-1.5 transition"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>إيقاف</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleResetArena}
                className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600/70 text-xs font-bold flex items-center gap-1.5 transition"
                title="إعادة الروبوت إلى نقطة الأصل"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#00d2ff]" />
                <span>إعادة ضبط</span>
              </button>
            </div>

            <div className="text-[10px] font-mono text-slate-400 bg-[#050b18] px-2.5 py-1.5 rounded-lg border border-slate-800 overflow-x-auto whitespace-nowrap" dir="ltr">
              API: <span className="text-[#00d2ff]">moveForward(ms)</span> •{' '}
              <span className="text-[#00d2ff]">moveBackward(ms)</span> •{' '}
              <span className="text-[#00d2ff]">turnLeft(ms)</span> •{' '}
              <span className="text-[#00d2ff]">turnRight(ms)</span> •{' '}
              <span className="text-amber-400">getDistance()</span> •{' '}
              <span className="text-emerald-400">stop()</span>
            </div>
          </div>

          {/* Manual Controls D-Pad & Speed Control */}
          <div className="p-4 flex-1 flex flex-col justify-between gap-3 bg-[#081022]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-slate-200 flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-amber-400" />
                <span>التحكم اليدوي المباشر</span>
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                WASD / الأسهم
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              {/* Directional Pad */}
              <div className="grid grid-cols-3 gap-2 w-48 select-none" dir="ltr">
                <div />
                <button
                  type="button"
                  onPointerDown={() => startManualCommand('forward')}
                  onPointerUp={releaseManualCommand}
                  onPointerLeave={releaseManualCommand}
                  onPointerCancel={releaseManualCommand}
                  className={`h-11 rounded-xl border font-bold text-xs flex flex-col items-center justify-center gap-0.5 transition active:scale-95 ${
                    activeManualCmd === 'forward'
                      ? 'bg-[#0088ff] text-white border-[#00d2ff] shadow-lg shadow-[#0088ff]/35'
                      : 'bg-[#0e1b38] hover:bg-[#152852] text-slate-100 border-slate-700'
                  }`}
                >
                  <ArrowUp className="w-4 h-4" />
                  <span className="text-[10px]">أمام</span>
                </button>
                <div />

                <button
                  type="button"
                  onPointerDown={() => startManualCommand('left')}
                  onPointerUp={releaseManualCommand}
                  onPointerLeave={releaseManualCommand}
                  onPointerCancel={releaseManualCommand}
                  className={`h-11 rounded-xl border font-bold text-xs flex flex-col items-center justify-center gap-0.5 transition active:scale-95 ${
                    activeManualCmd === 'left'
                      ? 'bg-[#0088ff] text-white border-[#00d2ff] shadow-lg shadow-[#0088ff]/35'
                      : 'bg-[#0e1b38] hover:bg-[#152852] text-slate-100 border-slate-700'
                  }`}
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span className="text-[10px]">يسار</span>
                </button>

                <button
                  type="button"
                  onClick={() => stopAllMotion(true)}
                  className="h-11 rounded-xl bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/40 font-black text-[10px] flex flex-col items-center justify-center gap-0.5 transition active:scale-95"
                >
                  <OctagonX className="w-4 h-4" />
                  <span>توقف</span>
                </button>

                <button
                  type="button"
                  onPointerDown={() => startManualCommand('right')}
                  onPointerUp={releaseManualCommand}
                  onPointerLeave={releaseManualCommand}
                  onPointerCancel={releaseManualCommand}
                  className={`h-11 rounded-xl border font-bold text-xs flex flex-col items-center justify-center gap-0.5 transition active:scale-95 ${
                    activeManualCmd === 'right'
                      ? 'bg-[#0088ff] text-white border-[#00d2ff] shadow-lg shadow-[#0088ff]/35'
                      : 'bg-[#0e1b38] hover:bg-[#152852] text-slate-100 border-slate-700'
                  }`}
                >
                  <ArrowRight className="w-4 h-4" />
                  <span className="text-[10px]">يمين</span>
                </button>

                <div />
                <button
                  type="button"
                  onPointerDown={() => startManualCommand('backward')}
                  onPointerUp={releaseManualCommand}
                  onPointerLeave={releaseManualCommand}
                  onPointerCancel={releaseManualCommand}
                  className={`h-11 rounded-xl border font-bold text-xs flex flex-col items-center justify-center gap-0.5 transition active:scale-95 ${
                    activeManualCmd === 'backward'
                      ? 'bg-[#0088ff] text-white border-[#00d2ff] shadow-lg shadow-[#0088ff]/35'
                      : 'bg-[#0e1b38] hover:bg-[#152852] text-slate-100 border-slate-700'
                  }`}
                >
                  <ArrowDown className="w-4 h-4" />
                  <span className="text-[10px]">خلف</span>
                </button>
                <div />
              </div>

              {/* Speed & Live Motion Readout */}
              <div className="flex-1 w-full bg-[#050b18] border border-slate-800 rounded-2xl p-3 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300 font-bold flex items-center gap-1.5">
                    <Gauge className="w-3.5 h-3.5 text-[#00d2ff]" />
                    <span>سرعة المحركات</span>
                  </span>
                  <span className="font-mono font-black text-[#00d2ff]">{speedPercent}%</span>
                </div>
                <input
                  type="range"
                  min={40}
                  max={100}
                  step={5}
                  value={speedPercent}
                  onChange={(e) => setSpeedPercent(Number(e.target.value))}
                  className="w-full accent-[#00d2ff] cursor-pointer"
                />
                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-800/80">
                  <span>الموقع (X, Z):</span>
                  <span className="font-mono text-slate-200" dir="ltr">
                    {telemetry.x.toFixed(1)}m, {telemetry.z.toFixed(1)}m
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>زاوية التوجيه:</span>
                  <span className="font-mono text-amber-400" dir="ltr">
                    {telemetry.yawDeg}°
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 2. RIGHT PANEL: 3D View */}
        <div className="lg:col-span-7 relative min-h-[400px] sm:min-h-[460px] lg:min-h-[560px] bg-[#060d1c]">
          <RoverScene3D
            obstacles={DEFAULT_ARENA_OBSTACLES}
            motionRef={motionRef}
            telemetryRef={telemetryRef}
            resetCounter={resetCounter}
            cameraMode={cameraMode}
            onTelemetryUpdate={setTelemetry}
            onObstacleAutoStop={handleObstacleAutoStop}
          />

          {/* Top-Right Camera Mode Bar (Solid background, no backdrop-blur over WebGL) */}
          <div className="absolute top-3 right-3 z-10 flex items-center gap-1 bg-[#0a1329]/95 border border-slate-700 rounded-xl p-1 shadow-lg text-[11px] font-bold">
            <span className="px-2 text-slate-400 hidden sm:inline-flex items-center gap-1">
              <Camera className="w-3.5 h-3.5 text-[#00d2ff]" />
              <span>الكاميرا:</span>
            </span>
            {[
              { id: 'follow', label: 'تتبع السيارة' },
              { id: 'orbit', label: 'منظور حر' },
              { id: 'top', label: 'منظور علوي' },
            ].map((cam) => (
              <button
                key={cam.id}
                type="button"
                onClick={() => setCameraMode(cam.id as RoverCameraMode)}
                className={`px-2.5 py-1 rounded-lg transition ${
                  cameraMode === cam.id
                    ? 'bg-[#0088ff] text-white'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                {cam.label}
              </button>
            ))}
          </div>

          {/* Top-Left Live Auto-Stop Warning / Motion Status Badge */}
          <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5 items-start">
            <div className="bg-[#0a1329]/95 border border-slate-700 rounded-xl px-3 py-1.5 text-[11px] font-mono flex items-center gap-2 shadow-lg">
              <Eye className="w-3.5 h-3.5 text-[#00d2ff]" />
              <span className="text-slate-300">HC-SR04:</span>
              <span className={`font-black ${sensorTone.text}`} dir="ltr">
                {telemetry.distanceCm} cm
              </span>
            </div>

            {telemetry.isBlocked && (
              <div className="bg-rose-950/95 border border-rose-500/70 text-rose-200 rounded-xl px-3 py-1.5 text-[11px] font-black flex items-center gap-1.5 shadow-lg">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>توقف تلقائي — عائق أمام الروبوت</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. BOTTOM PANEL: Console & Live Distance Sensor Telemetry */}
      <div className="border-t border-slate-800 bg-[#050a14] grid grid-cols-1 lg:grid-cols-12">
        {/* Distance Sensor Live Card */}
        <div className="lg:col-span-4 p-4 border-b lg:border-b-0 lg:border-l border-slate-800 flex flex-col justify-between gap-3 bg-[#070e1d]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-black text-slate-200 flex items-center gap-1.5">
              <Radar className="w-4 h-4 text-[#00d2ff]" />
              <span>قراءة حساس المسافة (HC-SR04)</span>
            </span>
            <span className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${sensorTone.badge}`}>
              {telemetry.isBlocked ? 'AUTO-STOP' : 'LIVE'}
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-2">
            <span className={`text-3xl font-black font-mono tabular-nums ${sensorTone.text}`} dir="ltr">
              {telemetry.distanceCm} <span className="text-sm font-bold text-slate-400">cm</span>
            </span>
            <span className="text-[11px] font-bold text-slate-300">{sensorTone.statusLabel}</span>
          </div>

          <div className="space-y-1">
            <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-100 ${sensorTone.bar}`}
                style={{ width: `${distanceRatio}%` }}
              />
            </div>
            <div className="flex justify-between text-[10px] font-mono text-slate-500" dir="ltr">
              <span>0 cm (Stop ≤ {HCSR04_STOP_THRESHOLD_CM} cm)</span>
              <span>{HCSR04_MAX_CM} cm</span>
            </div>
          </div>
        </div>

        {/* Event Log Console */}
        <div className="lg:col-span-8 flex flex-col">
          <div className="px-4 py-2 bg-[#0a1329] border-b border-slate-800 flex items-center justify-between">
            <span className="text-xs font-black text-slate-200 flex items-center gap-1.5">
              <Terminal className="w-4 h-4 text-amber-400" />
              <span>سجل الأحداث (Console)</span>
            </span>
            <button
              type="button"
              onClick={() =>
                setConsoleLogs([
                  { id: `${Date.now()}`, time: nowTimeStr(), text: 'تم مسح سجل الأحداث.', level: 'info' },
                ])
              }
              className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1 px-2 py-0.5 rounded-lg hover:bg-slate-800 transition"
            >
              <Trash2 className="w-3 h-3" />
              <span>مسح السجل</span>
            </button>
          </div>

          <div className="h-32 overflow-y-auto px-4 py-2.5 font-mono text-[11px] space-y-1 bg-[#040812]">
            {consoleLogs.map((entry) => {
              const colorCls =
                entry.level === 'warn'
                  ? 'text-amber-300'
                  : entry.level === 'error'
                  ? 'text-rose-400'
                  : entry.level === 'success'
                  ? 'text-emerald-400'
                  : entry.level === 'action'
                  ? 'text-[#00d2ff]'
                  : 'text-slate-300';
              return (
                <div key={entry.id} className="flex items-start gap-2 leading-relaxed">
                  <span className="text-slate-500 shrink-0" dir="ltr">
                    [{entry.time}]
                  </span>
                  <span className={colorCls}>{entry.text}</span>
                </div>
              );
            })}
            <div ref={consoleEndRef} />
          </div>
        </div>
      </div>
    </section>
  );
};
