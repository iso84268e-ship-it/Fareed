import React, { useState } from 'react';
import { LogOut, Trash2, AlertTriangle, Loader2 } from 'lucide-react';
import { LuxuryModal } from './LuxuryModal';
import { NobleSealIcon } from './IslamicIcons';
import { deleteCurrentUserAccount, logoutUser } from '../services/firebase';

interface LogoutFlowModalProps {
  isOpen: boolean;
  userName?: string | null;
  userEmail?: string | null;
  onCancel: () => void;
  onCompleteLogout: () => Promise<void> | void;
  onAccountDeleted?: () => void;
}

export const LogoutFlowModal: React.FC<LogoutFlowModalProps> = ({
  isOpen,
  userName,
  userEmail,
  onCancel,
  onCompleteLogout,
  onAccountDeleted,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleLogout = async () => {
    setBusy(true);
    setErrorMsg('');
    try {
      await logoutUser();
      await onCompleteLogout();
      onCancel();
    } catch {
      setErrorMsg('تعذر تسجيل الخروج حاليًا، يرجى المحاولة مجددًا.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAccount = async () => {
    setBusy(true);
    setErrorMsg('');
    try {
      await deleteCurrentUserAccount();
      setConfirmDelete(false);
      onAccountDeleted?.();
      onCancel();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/requires-recent-login') {
        setErrorMsg(
          'لأسباب أمنية، يرجى تسجيل الخروج ثم إعادة الدخول حديثًا قبل طلب حذف الحساب.'
        );
      } else {
        setErrorMsg('تعذر إتمام حذف الحساب حاليًا، يرجى المحاولة لاحقًا.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <LuxuryModal
      isOpen={isOpen}
      onClose={() => {
        setConfirmDelete(false);
        setErrorMsg('');
        onCancel();
      }}
      title={confirmDelete ? 'حذف الحساب نهائيًا' : 'إدارة الحساب الحالي'}
      subtitle={userEmail || userName || 'حساب المستمع'}
      icon={
        <NobleSealIcon
          variant={confirmDelete ? 'danger' : 'gold'}
          className="w-6 h-6"
        />
      }
      tone={confirmDelete ? 'danger' : 'terracotta'}
      maxWidthClass="max-w-md"
      footer={
        confirmDelete ? (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setConfirmDelete(false);
                setErrorMsg('');
              }}
              className="min-h-[46px] py-2.5 px-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-bold text-[var(--ink-primary)] cursor-pointer"
            >
              تراجع
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleDeleteAccount}
              className="min-h-[46px] py-2.5 px-3 rounded-2xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              <span>تأكيد الحذف النهائي</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={onCancel}
              className="min-h-[46px] py-2.5 px-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-bold text-[var(--ink-primary)] cursor-pointer"
            >
              البقاء في الحساب
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleLogout}
              className="min-h-[46px] py-2.5 px-3 rounded-2xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-deep)] text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogOut className="w-4 h-4" />}
              <span>تسجيل الخروج</span>
            </button>
          </div>
        )
      }
    >
      <div className="space-y-4">
        {errorMsg && (
          <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-400/35 text-rose-600 dark:text-rose-300 text-xs leading-relaxed">
            {errorMsg}
          </div>
        )}

        {confirmDelete ? (
          <div className="p-4 rounded-2xl bg-rose-500/8 border border-rose-400/35 space-y-2 text-xs text-[var(--ink-primary)] leading-relaxed">
            <div className="flex items-center gap-2 font-bold text-rose-600 dark:text-rose-300">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>تحذير: لا يمكن التراجع عن حذف الحساب</span>
            </div>
            <p className="text-[var(--ink-muted)]">
              سيؤدي هذا الإجراء إلى مسح بيانات ملفك الشخصي من الخادم وإلغاء ربط حساب المصادقة نهائيًا. تبقى مفضلاتك المحلية وتلاواتك المحفوظة على جهازك فقط.
            </p>
          </div>
        ) : (
          <>
            <p className="text-xs sm:text-sm text-[var(--ink-primary)] leading-relaxed">
              أنت مسجّل الآن باسم <strong>{userName || 'مستخدم كريم'}</strong>
              {userEmail ? ` (${userEmail})` : ''}. يمكنك تسجيل الخروج بأمان في أي وقت.
            </p>

            <div className="pt-2 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => {
                  setConfirmDelete(true);
                  setErrorMsg('');
                }}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl border border-rose-400/35 bg-rose-500/6 hover:bg-rose-500/12 text-rose-600 dark:text-rose-300 text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>حذف الحساب نهائيًا</span>
              </button>
            </div>
          </>
        )}
      </div>
    </LuxuryModal>
  );
};
