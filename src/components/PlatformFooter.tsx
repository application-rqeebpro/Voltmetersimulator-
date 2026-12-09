import React from 'react';
import { Globe, ShieldCheck } from 'lucide-react';

interface PlatformFooterProps {
  compact?: boolean;
}

const SOCIAL_LINKS = [
  {
    name: 'Facebook',
    label: 'فيسبوك',
    href: 'https://www.facebook.com/Rqeebpro',
    hoverClass: 'hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-400/50 hover:bg-blue-500/10',
    icon: (
      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06C2 17.08 5.66 21.24 10.44 22v-7.03H7.9v-2.91h2.54V9.84c0-2.52 1.49-3.91 3.78-3.91 1.09 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.77-1.63 1.57v1.89h2.78l-.44 2.91h-2.34V22C18.34 21.24 22 17.08 22 12.06z" />
      </svg>
    ),
  },
  {
    name: 'Instagram',
    label: 'إنستغرام',
    href: 'https://www.instagram.com/Rqeebpro',
    hoverClass: 'hover:text-pink-600 dark:hover:text-pink-400 hover:border-pink-400/50 hover:bg-pink-500/10',
    icon: (
      <svg className="w-4 h-4 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
      </svg>
    ),
  },
  {
    name: 'X',
    label: 'إكس (تويتر)',
    href: 'https://x.com/Rqeebpro',
    hoverClass: 'hover:text-slate-900 dark:hover:text-white hover:border-slate-400/60 hover:bg-slate-500/10',
    icon: (
      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
  {
    name: 'YouTube',
    label: 'يوتيوب',
    href: 'https://www.youtube.com/@Rqeebpro',
    hoverClass: 'hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-400/50 hover:bg-rose-500/10',
    icon: (
      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    ),
  },
  {
    name: 'TikTok',
    label: 'تيك توك',
    href: 'https://www.tiktok.com/@Rqeebpro',
    hoverClass: 'hover:text-cyan-600 dark:hover:text-[#00d2ff] hover:border-cyan-400/50 hover:bg-cyan-500/10',
    icon: (
      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
      </svg>
    ),
  },
  {
    name: 'Telegram',
    label: 'تيليجرام',
    href: 'https://t.me/Rqeebpro',
    hoverClass: 'hover:text-sky-600 dark:hover:text-sky-400 hover:border-sky-400/50 hover:bg-sky-500/10',
    icon: (
      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
      </svg>
    ),
  },
];

export const PlatformFooter: React.FC<PlatformFooterProps> = ({ compact = false }) => {
  return (
    <footer
      className={`bg-white dark:bg-[#081024] border-t border-slate-200 dark:border-[#00d2ff]/20 z-10 text-xs text-slate-600 dark:text-slate-300 ${
        compact ? 'py-4 px-4' : 'mt-12 py-6 px-4'
      }`}
    >
      <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center justify-between gap-4">
        {/* Right side: Ownership & Company Copyright + Website */}
        <div className="flex flex-col sm:flex-row items-center gap-2.5 text-center sm:text-right">
          <div className="flex items-center gap-2 justify-center">
            <img
              src="/assets/aistudio/file_000000000d48821188133d620fdf63d2_8465ede0.png"
              alt="شعار المختبرات والمعامل الذكيه في اليمن"
              className="w-7 h-7 object-contain rounded-full border border-slate-200 dark:border-[#00d2ff]/30 shrink-0"
            />
            <span className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 flex-wrap justify-center">
              <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-[#00d2ff] shrink-0 hidden sm:inline" />
              <span>جميع حقوق الملكية لدى شركة رقيب للبرمجة والتسويق الرقمي</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <a
              href="https://engaseel-lab.online"
              dir="ltr"
              title="المختبرات والمعامل الذكيه في اليمن - engaseel-lab.online"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 dark:bg-[#082421] text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 font-mono font-bold hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>engaseel-lab.online</span>
            </a>

            <a
              href="https://www.rqeebpro.online"
              target="_blank"
              rel="noopener noreferrer"
              dir="ltr"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-blue-50 dark:bg-[#0b1f42] text-blue-700 dark:text-[#00d2ff] border border-blue-200 dark:border-[#00d2ff]/30 font-mono font-bold hover:bg-blue-100 dark:hover:bg-[#112c5c] transition"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>www.rqeebpro.online</span>
            </a>
          </div>
        </div>

        {/* Center/Left: Social Media Icons (@Rqeebpro) + WhatsApp */}
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-[#050b18] px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800">
            <span
              dir="ltr"
              className="text-[11px] font-mono font-black text-slate-800 dark:text-[#00d2ff] px-1.5 border-l border-slate-200 dark:border-slate-700 ml-0.5"
              title="اسم المستخدم على منصات التواصل الاجتماعي"
            >
              @Rqeebpro
            </span>
            {SOCIAL_LINKS.map((item) => (
              <a
                key={item.name}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${item.label} - Rqeebpro`}
                title={`${item.label}: Rqeebpro`}
                className={`p-1.5 rounded-lg border border-transparent text-slate-600 dark:text-slate-300 transition ${item.hoverClass}`}
              >
                {item.icon}
              </a>
            ))}
          </div>

          <a
            href="https://wa.me/967785500075"
            target="_blank"
            rel="noopener noreferrer"
            className="text-emerald-700 dark:text-[#25D366] font-bold hover:underline flex items-center gap-1.5 bg-emerald-50 dark:bg-[#061814] px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-[#25D366]/30 font-mono"
            dir="ltr"
            title="واتساب التفعيل والدعم الفني: 785500075"
          >
            <svg className="w-4 h-4 fill-current text-[#25D366]" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12.031 2c-5.516 0-9.969 4.453-9.969 9.969 0 1.766.469 3.484 1.344 5l-1.406 5.156 5.281-1.375c1.469.797 3.125 1.219 4.75 1.219 5.516 0 9.969-4.453 9.969-9.969s-4.453-10-9.969-10zm5.813 14.125c-.25.703-1.438 1.344-1.984 1.422-.516.078-1.156.109-1.875-.125-.438-.141-1-.328-1.719-.641-3.016-1.297-4.969-4.359-5.125-4.563-.156-.203-1.219-1.625-1.219-3.094s.766-2.188 1.047-2.484c.281-.297.609-.375.813-.375h.594c.188 0 .438-.078.688.516.25.609.859 2.094.938 2.25.078.156.125.344.016.547-.109.203-.156.328-.313.5-.156.172-.328.391-.469.531-.156.141-.313.297-.141.609.172.313.781 1.281 1.672 2.078 1.156 1.031 2.125 1.344 2.438 1.5.313.156.5.125.688-.078.188-.203.797-.938 1.016-1.266.219-.328.438-.266.734-.156.297.109 1.891.891 2.219 1.047.328.156.547.234.625.375.078.141.078.797-.172 1.5z" />
            </svg>
            <span>785500075</span>
          </a>
        </div>
      </div>
    </footer>
  );
};
