import React from 'react';
import { Clock, Check } from 'lucide-react';
import { LuxuryModal } from './LuxuryModal';
import { CrescentLanternIcon } from './IslamicIcons';
import { toArabicDigits } from '../utils/arabicNumbers';

interface SleepTimerModalProps {
  currentTimerMinutes: number | null;
  onSelectTimer: (minutes: number | null) => void;
  onClose: () => void;
}

export const SleepTimerModal: React.FC<SleepTimerModalProps> = ({
  currentTimerMinutes,
  onSelectTimer,
  onClose,
}) => {
  const options = [
    { label: 'إيقاف المؤقت', desc: 'استمرار التشغيل دون إيقاف', value: null },
    { label: `بعد ${toArabicDigits(15)} دقيقة`, desc: 'مؤقت قصير للراحة', value: 15 },
    { label: `بعد ${toArabicDigits(30)} دقيقة`, desc: 'نصف ساعة من التلاوة', value: 30 },
    { label: `بعد ${toArabicDigits(45)} دقيقة`, desc: 'تلاوة هادئة مطولة', value: 45 },
    { label: `بعد ${toArabicDigits(60)} دقيقة`, desc: 'ساعة كاملة ثم الإيقاف', value: 60 },
    { label: 'نهاية السورة الحالية', desc: 'يتوقف فور ختام السورة', value: -1 },
  ];

  return (
    <LuxuryModal
      isOpen={true}
      onClose={onClose}
      title="مؤقت النوم الهانئ"
      subtitle="يتوقف التشغيل تلقائيًا بعد المدة المختارة"
      icon={<CrescentLanternIcon className="w-6 h-6" />}
      maxWidthClass="max-w-md sm:max-w-lg"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {options.map((opt, i) => {
          const isSelected = currentTimerMinutes === opt.value;
          return (
            <button
              key={i}
              type="button"
              onClick={() => {
                onSelectTimer(opt.value);
                onClose();
              }}
              className={`w-full min-h-[54px] flex items-center justify-between gap-3 px-3.5 py-3 rounded-2xl border text-right transition-all duration-150 active:scale-[0.98] cursor-pointer ${
                isSelected
                  ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)] shadow-md'
                  : 'bg-[var(--bg-surface)] text-[var(--ink-primary)] border-[var(--border-subtle)] hover:border-[var(--accent-gold)]'
              }`}
            >
              {isSelected ? (
                <span className="w-6 h-6 rounded-full bg-[var(--accent-gold)] text-white flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                </span>
              ) : (
                <span className="w-6 h-6 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--ink-muted)] flex items-center justify-center shrink-0">
                  <Clock className="w-3.5 h-3.5" />
                </span>
              )}

              <div className="text-right min-w-0 flex-1">
                <div className="text-xs sm:text-sm font-bold leading-snug">{opt.label}</div>
                <div className={`text-[10.5px] mt-0.5 ${isSelected ? 'text-amber-100/90' : 'text-[var(--ink-muted)]'}`}>
                  {opt.desc}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </LuxuryModal>
  );
};
