import React, { useEffect, useState } from 'react';
import {
  Database,
  PlusCircle,
  BookOpen,
  Video,
  FileText,
  Cpu,
  Trash2,
  Upload,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ExternalLink,
  Copy,
  Check,
  Loader2,
  Image as ImageIcon,
} from 'lucide-react';
import { LabItem, LabResourceType, LibraryResource } from '../types/mechatronics';
import { supabasePlatformService } from '../services/supabasePlatformService';

interface OwnerSupabaseContentTabProps {
  onDataChanged?: () => void;
}

export const OwnerSupabaseContentTab: React.FC<OwnerSupabaseContentTabProps> = ({
  onDataChanged,
}) => {
  const [diag] = useState(() => supabasePlatformService.getDiagnostics());
  const [connStatus, setConnStatus] = useState<{
    connected: boolean;
    configured: boolean;
    message: string;
    counts?: {
      profiles: number;
      activation_codes: number;
      labs: number;
      library_resources: number;
    };
  } | null>(null);
  const [isTesting, setIsTesting] = useState(false);

  const [labs, setLabs] = useState<LabItem[]>([]);
  const [resources, setResources] = useState<LibraryResource[]>([]);

  // New Lab Form
  const [labName, setLabName] = useState('');
  const [labDesc, setLabDesc] = useState('');
  const [labUrl, setLabUrl] = useState('');
  const [labCategory, setLabCategory] = useState('electronics');
  const [labIcon, setLabIcon] = useState('cpu');
  const [isSavingLab, setIsSavingLab] = useState(false);
  const [labFeedback, setLabFeedback] = useState<{ success: boolean; msg: string } | null>(null);

  // New Library Resource Form
  const [resTitle, setResTitle] = useState('');
  const [resType, setResType] = useState<LabResourceType>('book');
  const [resDesc, setResDesc] = useState('');
  const [resUrl, setResUrl] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [isSavingRes, setIsSavingRes] = useState(false);
  const [resFeedback, setResFeedback] = useState<{ success: boolean; msg: string } | null>(null);

  const [isSyncingCodes, setIsSyncingCodes] = useState(false);
  const [codesSyncMsg, setCodesSyncMsg] = useState<string | null>(null);
  const [copiedEnvHint, setCopiedEnvHint] = useState(false);

  const loadAll = async () => {
    setIsTesting(true);
    try {
      const [status, fetchedLabs, fetchedLib] = await Promise.all([
        supabasePlatformService.testConnection(),
        supabasePlatformService.fetchLabs(),
        supabasePlatformService.fetchLibraryResources(),
      ]);
      setConnStatus(status);
      setLabs(fetchedLabs);
      setResources(fetchedLib);
    } finally {
      setIsTesting(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleAddLab = async (e: React.FormEvent) => {
    e.preventDefault();
    setLabFeedback(null);
    if (!labName.trim() || !labUrl.trim()) {
      setLabFeedback({ success: false, msg: 'يرجى إدخال اسم المختبر والرابط الخاص به' });
      return;
    }

    setIsSavingLab(true);
    try {
      const res = await supabasePlatformService.createLab({
        name: labName,
        description: labDesc || 'مختبر هندسي تفاعلي للمحاكاة والتطبيق العملي.',
        url: labUrl,
        category: labCategory,
        icon: labIcon,
      });
      setLabFeedback({ success: res.success, msg: res.message });
      if (res.success) {
        setLabName('');
        setLabDesc('');
        setLabUrl('');
        await loadAll();
        onDataChanged?.();
      }
    } finally {
      setIsSavingLab(false);
    }
  };

  const handleDeleteLab = async (id: string) => {
    await supabasePlatformService.deleteLab(id);
    await loadAll();
    onDataChanged?.();
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingCover(true);
    try {
      const uploaded = await supabasePlatformService.uploadFileToStorage(file, 'covers');
      if (uploaded) {
        setCoverUrl(uploaded);
        setResFeedback({ success: true, msg: 'تم رفع صورة الغلاف بنجاح!' });
      } else {
        setResFeedback({ success: false, msg: 'تعذر رفع الصورة (الحجم كبير بدون Storage مفعل)' });
      }
    } finally {
      setIsUploadingCover(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingFile(true);
    try {
      const uploaded = await supabasePlatformService.uploadFileToStorage(file, 'files');
      if (uploaded) {
        setFileUrl(uploaded);
        if (!resUrl) setResUrl(uploaded);
        setResFeedback({ success: true, msg: `تم رفع الملف (${file.name}) بنجاح!` });
      } else {
        setResFeedback({
          success: false,
          msg: 'تعذر رفع الملف مباشرة — يرجى تفعيل bucket باسم library-assets في Supabase أو وضع رابط مباشر للملف.',
        });
      }
    } finally {
      setIsUploadingFile(false);
    }
  };

  const handleAddResource = async (e: React.FormEvent) => {
    e.preventDefault();
    setResFeedback(null);
    if (!resTitle.trim() || (!resUrl.trim() && !fileUrl.trim())) {
      setResFeedback({
        success: false,
        msg: 'يرجى كتابة العنوان وإدخال رابط المورد أو رفع ملف.',
      });
      return;
    }

    setIsSavingRes(true);
    try {
      const res = await supabasePlatformService.createLibraryResource({
        title: resTitle,
        resource_type: resType,
        description: resDesc || 'مرجع تعليمي معتمد لطلاب الهندسة.',
        url: resUrl || fileUrl,
        cover_url: coverUrl || null,
        file_url: fileUrl || null,
      });
      setResFeedback({ success: res.success, msg: res.message });
      if (res.success) {
        setResTitle('');
        setResDesc('');
        setResUrl('');
        setCoverUrl('');
        setFileUrl('');
        await loadAll();
        onDataChanged?.();
      }
    } finally {
      setIsSavingRes(false);
    }
  };

  const handleDeleteResource = async (id: string) => {
    await supabasePlatformService.deleteLibraryResource(id);
    await loadAll();
    onDataChanged?.();
  };

  const handleSeedCodes = async () => {
    setIsSyncingCodes(true);
    setCodesSyncMsg(null);
    try {
      const res = await supabasePlatformService.seedAll300CodesToSupabase();
      setCodesSyncMsg(res.message);
      await loadAll();
    } finally {
      setIsSyncingCodes(false);
    }
  };

  return (
    <div className="space-y-6 text-xs">
      {/* 1. Supabase Status & Quick Sync Header */}
      <div
        className={`p-4 sm:p-5 rounded-2xl border space-y-3 ${
          connStatus?.connected
            ? 'bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-500/40'
            : 'bg-blue-50/60 dark:bg-[#08122b] border-blue-200 dark:border-[#00d2ff]/30'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-black text-sm text-slate-900 dark:text-white">
                ربط وإدارة محتوى Supabase الشامل (6 جداول + Storage)
              </h4>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                {connStatus?.message || 'جاري التحقق من اتصال Supabase...'}
              </p>
              <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-1" dir="ltr">
                Endpoint: {diag.maskedUrl} • Key: {diag.hasAnonKey ? 'Configured ✓' : 'Missing'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadAll}
              disabled={isTesting}
              className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-bold flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isTesting ? 'animate-spin' : ''}`} />
              <span>فحص الاتصال</span>
            </button>

            <button
              type="button"
              onClick={handleSeedCodes}
              disabled={isSyncingCodes}
              className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center gap-1.5 transition shadow"
            >
              {isSyncingCodes ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
              <span>مزامنة 300 كود لـ Supabase</span>
            </button>
          </div>
        </div>

        {codesSyncMsg && (
          <div className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-950/70 border border-indigo-300 dark:border-indigo-500/40 text-indigo-800 dark:text-indigo-200 font-bold">
            {codesSyncMsg}
          </div>
        )}

        {!diag.configured && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-500/40 text-amber-900 dark:text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>
              لتفعيل الحفظ السحابي على Supabase: أضف <strong>VITE_SUPABASE_URL</strong> و{' '}
              <strong>VITE_SUPABASE_ANON_KEY</strong> في إعدادات Vercel ونفّذ ملف{' '}
              <code className="font-mono">supabase_schema.sql</code>.
            </span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText('VITE_SUPABASE_URL=\nVITE_SUPABASE_ANON_KEY=\nDATABASE_URL=');
                setCopiedEnvHint(true);
                setTimeout(() => setCopiedEnvHint(false), 2000);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-amber-600 text-white font-bold flex items-center gap-1 shrink-0"
            >
              {copiedEnvHint ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedEnvHint ? 'تم النسخ' : 'نسخ أسماء المتغيرات'}</span>
            </button>
          </div>
        )}
      </div>

      {/* 2. Two-Column Management Grid: Add Lab & Add Library Resource */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* A. Add New Lab to `labs` */}
        <div className="bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5">
            <h5 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#0088ff] dark:text-[#00d2ff]" />
              <span>إضافة مختبر جديد (جدول labs)</span>
            </h5>
            <span className="px-2 py-0.5 rounded-lg bg-blue-500/10 text-blue-700 dark:text-[#00d2ff] font-bold">
              {labs.length} مختبر
            </span>
          </div>

          <form onSubmit={handleAddLab} className="space-y-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">اسم المختبر *</label>
              <input
                type="text"
                value={labName}
                onChange={(e) => setLabName(e.target.value)}
                placeholder="مثال: مختبر الطاقة الشمسية والمتحكمات"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#00d2ff]"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">رابط المختبر (URL أو internal://) *</label>
              <input
                type="text"
                value={labUrl}
                onChange={(e) => setLabUrl(e.target.value)}
                placeholder="https://... أو internal://circuit_wizard"
                dir="ltr"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono focus:outline-none focus:border-[#00d2ff]"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">التصنيف</label>
                <select
                  value={labCategory}
                  onChange={(e) => setLabCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                >
                  <option value="electronics">إلكترونيات</option>
                  <option value="circuits">دوائر كهربائية</option>
                  <option value="control">أنظمة تحكم</option>
                  <option value="robotics">روبوتات</option>
                  <option value="plc">تحكم صناعي PLC</option>
                  <option value="embedded">متحكمات دقيقة</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">الأيقونة</label>
                <select
                  value={labIcon}
                  onChange={(e) => setLabIcon(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                >
                  <option value="cpu">معالج (CPU)</option>
                  <option value="sparkles">تفاعلي (Sparkles)</option>
                  <option value="zap">طاقة (Zap)</option>
                  <option value="gauge">قياس (Gauge)</option>
                  <option value="sliders">تحكم (Sliders)</option>
                  <option value="compass">روبوت (Compass)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">الوصف المختصر</label>
              <textarea
                rows={2}
                value={labDesc}
                onChange={(e) => setLabDesc(e.target.value)}
                placeholder="وصف أهداف المختبر للطلاب..."
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-[#00d2ff]"
              />
            </div>

            <button
              type="submit"
              disabled={isSavingLab}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#0088ff] to-[#0055ea] hover:from-[#0077ee] hover:to-[#0044cc] text-white font-black flex items-center justify-center gap-2 shadow transition"
            >
              {isSavingLab ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlusCircle className="w-4 h-4" />}
              <span>إضافة المختبر وحفظه</span>
            </button>
          </form>

          {labFeedback && (
            <div
              className={`p-3 rounded-xl border flex items-center gap-2 ${
                labFeedback.success
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300'
              }`}
            >
              {labFeedback.success ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
              <span>{labFeedback.msg}</span>
            </div>
          )}

          {/* Existing Labs List */}
          <div className="space-y-2 max-h-60 overflow-y-auto pt-2 border-t border-slate-200 dark:border-slate-800">
            {labs.map((lab) => (
              <div
                key={lab.id}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
              >
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 dark:text-white truncate">{lab.name}</div>
                  <div className="text-[10px] font-mono text-slate-500 truncate" dir="ltr">
                    {lab.url}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteLab(lab.id)}
                  className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition shrink-0"
                  title="حذف المختبر"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* B. Add Book / Video / Reference to `library_resources` with File & Cover Upload */}
        <div className="bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5">
            <h5 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-amber-500" />
              <span>إضافة كتاب أو فيديو للمكتبة (library_resources)</span>
            </h5>
            <span className="px-2 py-0.5 rounded-lg bg-amber-500/10 text-amber-700 dark:text-amber-300 font-bold">
              {resources.length} مورد
            </span>
          </div>

          <form onSubmit={handleAddResource} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">عنوان الكتاب / الفيديو / المرجع *</label>
                <input
                  type="text"
                  value={resTitle}
                  onChange={(e) => setResTitle(e.target.value)}
                  placeholder="مثال: دليل تصميم دوائر الأردوينو PDF"
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">النوع</label>
                <select
                  value={resType}
                  onChange={(e) => setResType(e.target.value as LabResourceType)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                >
                  <option value="book">كتاب (Book)</option>
                  <option value="video">فيديو (Video)</option>
                  <option value="reference">مرجع (Reference)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">رابط المورد أو اليوتيوب (أو ارفع ملفاً أدناه)</label>
              <input
                type="text"
                value={resUrl}
                onChange={(e) => setResUrl(e.target.value)}
                placeholder="https://..."
                dir="ltr"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white font-mono focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* File & Cover Image Uploads */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-dashed border-blue-400/60 hover:bg-blue-50 dark:hover:bg-blue-950/30 cursor-pointer transition">
                {isUploadingCover ? <Loader2 className="w-4 h-4 animate-spin text-blue-500" /> : <ImageIcon className="w-4 h-4 text-blue-500" />}
                <span className="font-bold text-slate-700 dark:text-slate-200 truncate">
                  {coverUrl ? 'تم إرفاق الغلاف ✓' : 'رفع صورة الغلاف'}
                </span>
                <input type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
              </label>

              <label className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-dashed border-amber-400/60 hover:bg-amber-50 dark:hover:bg-amber-950/30 cursor-pointer transition">
                {isUploadingFile ? <Loader2 className="w-4 h-4 animate-spin text-amber-500" /> : <Upload className="w-4 h-4 text-amber-500" />}
                <span className="font-bold text-slate-700 dark:text-slate-200 truncate">
                  {fileUrl ? 'تم رفع الملف ✓' : 'رفع ملف PDF / فيديو'}
                </span>
                <input type="file" accept=".pdf,video/*,.doc,.docx,.ppt,.pptx" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">الوصف</label>
              <textarea
                rows={2}
                value={resDesc}
                onChange={(e) => setResDesc(e.target.value)}
                placeholder="نبذة مختصرة عن الكتاب أو الفيديو..."
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:border-amber-500"
              />
            </div>

            <button
              type="submit"
              disabled={isSavingRes}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#f59e0b] to-[#d97706] hover:from-[#fbbf24] hover:to-[#b45309] text-[#040915] font-black flex items-center justify-center gap-2 shadow transition"
            >
              {isSavingRes ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlusCircle className="w-4 h-4" />}
              <span>إضافة للمكتبة وحفظ في Supabase</span>
            </button>
          </form>

          {resFeedback && (
            <div
              className={`p-3 rounded-xl border flex items-center gap-2 ${
                resFeedback.success
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300'
              }`}
            >
              {resFeedback.success ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
              <span>{resFeedback.msg}</span>
            </div>
          )}

          {/* Existing Resources List */}
          <div className="space-y-2 max-h-60 overflow-y-auto pt-2 border-t border-slate-200 dark:border-slate-800">
            {resources.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {item.resource_type === 'book' ? (
                    <BookOpen className="w-4 h-4 text-blue-500 shrink-0" />
                  ) : item.resource_type === 'video' ? (
                    <Video className="w-4 h-4 text-amber-500 shrink-0" />
                  ) : (
                    <FileText className="w-4 h-4 text-emerald-500 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 dark:text-white truncate">{item.title}</div>
                    <a
                      href={item.file_url || item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] text-blue-600 dark:text-[#00d2ff] hover:underline flex items-center gap-1 truncate"
                    >
                      <span>عرض المورد</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteResource(item.id)}
                  className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition shrink-0"
                  title="حذف المورد"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
