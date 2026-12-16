import React from 'react';
import { Shield } from 'lucide-react';
import { LuxuryModal } from './LuxuryModal';

interface LegalModalProps {
  isOpen: boolean;
  activeDoc: 'privacy' | 'terms';
  onSwitchDoc: (doc: 'privacy' | 'terms') => void;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({
  isOpen,
  activeDoc,
  onSwitchDoc,
  onClose,
}) => {
  return (
    <LuxuryModal
      isOpen={isOpen}
      onClose={onClose}
      title={activeDoc === 'privacy' ? 'سياسة الخصوصية' : 'شروط الاستخدام'}
      subtitle="تطبيق القارئ فريد حسين — صَنْعَةُ إسلام رمضان © ٢٠٢٦"
      icon={<Shield className="w-5 h-5" />}
      maxWidthClass="max-w-lg"
    >
      <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-bold">
        <button
          type="button"
          onClick={() => onSwitchDoc('privacy')}
          className={`min-h-[38px] rounded-xl cursor-pointer ${
            activeDoc === 'privacy' ? 'bg-[var(--accent-primary)] text-white' : 'text-[var(--ink-muted)]'
          }`}
        >
          سياسة الخصوصية
        </button>
        <button
          type="button"
          onClick={() => onSwitchDoc('terms')}
          className={`min-h-[38px] rounded-xl cursor-pointer ${
            activeDoc === 'terms' ? 'bg-[var(--accent-primary)] text-white' : 'text-[var(--ink-muted)]'
          }`}
        >
          شروط الاستخدام
        </button>
      </div>

      {activeDoc === 'privacy' ? (
        <div className="space-y-3 text-xs sm:text-sm text-[var(--ink-primary)] leading-relaxed">
          <p>
            يحترم تطبيق «القارئ فريد حسين» خصوصية جميع المستمعين والزوار. لا يجمع التطبيق أي بيانات حساسة ولا يبيع أو يشارك بياناتك مع جهات إعلانية.
          </p>
          <p>
            <strong>١. البيانات المحفوظة محليًا:</strong> تُحفظ إعدادات المظهر، حجم الخط، مواضع القراءة، المفضلة، عداد المسبحة، والملفات الصوتية المُنزّلة داخل جهازك فقط عبر localStorage وCacheStorage.
          </p>
          <p>
            <strong>٢. الحساب السحابي (اختياري):</strong> عند تسجيل الدخول عبر البريد أو Google، تُحفظ بيانات حسابك (الاسم، البريد، الدور) في Firebase Authentication وFirestore لتخصيص تجربتك أو إدارة التلاوات المصرح بها.
          </p>
          <p>
            <strong>٣. حذف الحساب:</strong> يمكنك حذف حسابك وملفك الشخصي نهائيًا في أي وقت من قائمة «إدارة الخروج / حذف الحساب» داخل الإعدادات أو الشريط العلوي.
          </p>
        </div>
      ) : (
        <div className="space-y-3 text-xs sm:text-sm text-[var(--ink-primary)] leading-relaxed">
          <p>
            يُتيح هذا التطبيق الاستماع إلى تلاوات القارئ الشيخ فريد حسين وقراءة المصحف الشريف برواية حفص عن عاصم وأذكار حصن المسلم ومواقيت الصلاة لأغراض التعبد والتدبر الشخصي.
          </p>
          <p>
            <strong>١. سلامة النص القرآني:</strong> جميع آيات المصحف الشريف منقولة ومُدقّقة وفق الرسم العثماني لرواية حفص عن عاصم، ولا يجوز تحريفها أو إعادة نشرها بصيغة منقوصة.
          </p>
          <p>
            <strong>٢. حقوق الصنعة والتسجيلات:</strong> تصميم وبرمجة التطبيق © ٢٠٢٦ إسلام رمضان — جميع الحقوق محفوظة. وتعود حقوق التسجيلات الصوتية للقارئ الشيخ فريد حسين.
          </p>
        </div>
      )}
    </LuxuryModal>
  );
};
