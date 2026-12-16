import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Download, Smartphone } from 'lucide-react';
import { LuxuryModal } from './LuxuryModal';
import { IslamicStarEmblem } from './IslamicIcons';
import { isNativePlatform } from '../platform';
import { toArabicDigits } from '../utils/arabicNumbers';

export const PWAInstallButton: React.FC<{ variant?: 'badge' | 'full' }> = ({
  variant = 'badge',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || isNativePlatform()) {
    return null;
  }

  if (isInstallable) {
    if (variant === 'full') {
      return (
        <button
          type="button"
          onClick={install}
          className="w-full min-h-[60px] flex items-center justify-between p-4 bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-deep)] text-white rounded-3xl shadow-md border border-[var(--border-hairline)] transition-all active:scale-[0.99] cursor-pointer"
        >
          <span className="text-xs bg-[var(--accent-gold)] text-white px-3.5 py-1.5 rounded-xl font-bold shadow-xs">
            تثبيت
          </span>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="font-bold text-sm">تثبيت التطبيق على الجهاز</div>
              <div className="text-xs text-white/80">تشغيل أسرع وتصفح بدون إنترنت</div>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-white/12 border border-white/25 flex items-center justify-center shrink-0">
              <Download className="w-5 h-5 text-[var(--accent-gold-soft)]" />
            </div>
          </div>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={install}
        className="min-h-[38px] flex items-center gap-1.5 bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-deep)] text-white border border-[var(--border-hairline)] px-3 py-1.5 rounded-xl text-xs font-bold shadow-xs transition-all duration-150 active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
        title="تثبيت التطبيق"
      >
        <Download className="w-3.5 h-3.5 text-[var(--accent-gold-soft)]" />
        <span>تثبيت</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        {variant === 'full' ? (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="w-full min-h-[60px] flex items-center justify-between p-4 bg-[var(--bg-surface)] text-[var(--accent-primary)] rounded-3xl border border-[var(--border-hairline)] transition shadow-xs cursor-pointer"
          >
            <span className="text-xs text-[var(--accent-primary)] font-bold underline">الخطوات</span>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="font-bold text-sm">تثبيت على آيفون / آيباد</div>
                <div className="text-xs text-[var(--ink-muted)]">إضافة إلى الشاشة الرئيسية</div>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5 text-[var(--accent-primary)]" />
              </div>
            </div>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="min-h-[38px] flex items-center gap-1.5 bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--accent-primary)] px-3 py-1.5 rounded-xl text-xs font-bold shadow-xs transition-all duration-150 active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Smartphone className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
            <span>تثبيت</span>
          </button>
        )}

        <LuxuryModal
          isOpen={showIOSGuide}
          onClose={() => setShowIOSGuide(false)}
          title="تثبيت التطبيق على آيفون وآيباد"
          subtitle="إضافة سريعة إلى الشاشة الرئيسية"
          icon={<IslamicStarEmblem className="w-6 h-6" />}
          maxWidthClass="max-w-md"
          footer={
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-[46px] rounded-2xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-deep)] py-2.5 text-sm font-bold text-white transition cursor-pointer"
            >
              حسنًا، فهمت
            </button>
          }
        >
          <div className="space-y-2.5 text-xs sm:text-sm text-[var(--ink-primary)]">
            {[
              {
                num: toArabicDigits(1),
                text: (
                  <>
                    اضغط على زر <strong>المشاركة (Share)</strong> في شريط متصفح سفاري.
                  </>
                ),
              },
              {
                num: toArabicDigits(2),
                text: (
                  <>
                    مرّر للأسفل واختر <strong>«إضافة إلى الشاشة الرئيسية»</strong>.
                  </>
                ),
              },
              {
                num: toArabicDigits(3),
                text: (
                  <>
                    اضغط على <strong>«إضافة»</strong> في الزاوية العلوية لتثبيت الأيقونة.
                  </>
                ),
              },
            ].map((step) => (
              <div
                key={step.num}
                className="flex items-center gap-3 p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
              >
                <span className="w-8 h-8 rounded-xl bg-[var(--accent-primary)] text-[var(--accent-gold-soft)] border border-[var(--border-hairline)] flex items-center justify-center shrink-0 text-xs font-extrabold">
                  {step.num}
                </span>
                <span className="flex-1 text-right leading-relaxed">{step.text}</span>
              </div>
            ))}
          </div>
        </LuxuryModal>
      </>
    );
  }

  return null;
};
