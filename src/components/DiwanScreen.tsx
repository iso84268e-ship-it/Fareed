import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Sliders,
  Trash2,
  UserCheck,
  UserX,
} from 'lucide-react';
import type {
  AppMakerConfig,
  AuditLogEntry,
  MakerChannel,
  MakerPlatform,
  Recitation,
  SettingsState,
  UserProfile,
} from '../types';
import {
  appendAuditLog,
  collection,
  db,
  deleteDoc,
  doc,
  fetchAuditLogs,
  getDocs,
  limit,
  query,
  saveMakerConfig,
  updateDoc,
} from '../services/firebase';
import { toArabicDigits } from '../utils/arabicNumbers';
import { LuxuryModal } from './LuxuryModal';
import { DiwanCrownIcon, MakerPlatformIcon, NobleSealIcon } from './IslamicIcons';
import { SyncTimingModal } from './SyncTimingModal';

interface DiwanScreenProps {
  user: UserProfile | null;
  recitations: Recitation[];
  makerConfig: AppMakerConfig;
  settings: SettingsState;
  onRefreshRecitations: () => void;
  onBack?: () => void;
}

const PLATFORMS: Array<{ id: MakerPlatform; label: string; placeholder: string }> = [
  { id: 'email', label: 'البريد الإلكتروني', placeholder: 'name@example.com' },
  { id: 'telegram', label: 'تيليجرام', placeholder: 'https://t.me/username' },
  { id: 'whatsapp', label: 'واتساب', placeholder: 'https://wa.me/201...' },
  { id: 'youtube', label: 'يوتيوب', placeholder: 'https://youtube.com/@handle' },
  { id: 'instagram', label: 'إنستغرام', placeholder: 'https://instagram.com/handle' },
  { id: 'x', label: 'إكس (تويتر)', placeholder: 'https://x.com/handle' },
  { id: 'facebook', label: 'فيسبوك', placeholder: 'https://facebook.com/page' },
  { id: 'github', label: 'جيت هب', placeholder: 'https://github.com/username' },
  { id: 'website', label: 'موقع شخصي', placeholder: 'https://example.com' },
];

export const DiwanScreen: React.FC<DiwanScreenProps> = ({
  user,
  recitations,
  makerConfig,
  settings,
  onRefreshRecitations,
  onBack,
}) => {
  const isAuthorizedOwner = user?.role === 'owner';

  const [tab, setTab] = useState<'maker' | 'users' | 'recitations' | 'audit'>('maker');
  const [notice, setNotice] = useState<string | null>(null);

  // Maker Editor State
  const [makerDraft, setMakerDraft] = useState<AppMakerConfig>(makerConfig);
  const [savingMaker, setSavingMaker] = useState(false);
  const [newPlatform, setNewPlatform] = useState<MakerPlatform>('telegram');
  const [newLabel, setNewLabel] = useState('');
  const [newValue, setNewValue] = useState('');

  // Users State
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [usersError, setUsersError] = useState<string | null>(null);
  const [userSearch, setUserSearch] = useState('');

  // Recitations State
  const [recFilter, setRecFilter] = useState<'all' | 'published' | 'needs_review' | 'draft'>('all');
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [syncTarget, setSyncTarget] = useState<Recitation | null>(null);

  // Audit Logs State
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  useEffect(() => {
    setMakerDraft(makerConfig);
  }, [makerConfig]);

  const loadUsers = () => {
    setLoadingUsers(true);
    setUsersError(null);
    getDocs(query(collection(db, 'users'), limit(200)))
      .then((snap) => setUsersList(snap.docs.map((d) => d.data() as UserProfile)))
      .catch(() => setUsersError('تعذر جلب قائمة المستخدمين، تحقق من الاتصال أو الصلاحيات.'))
      .finally(() => setLoadingUsers(false));
  };

  useEffect(() => {
    if (!isAuthorizedOwner) return;
    if (tab === 'users' && usersList.length === 0 && !usersError) {
      loadUsers();
    }
    if (tab === 'audit') {
      setLoadingLogs(true);
      fetchAuditLogs(35)
        .then(setAuditLogs)
        .finally(() => setLoadingLogs(false));
    }
  }, [isAuthorizedOwner, tab, usersList.length, usersError]);

  const showToast = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 3200);
  };

  if (!isAuthorizedOwner || !user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-14 text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
        <h2 className="text-lg font-extrabold font-naskh text-[var(--ink-primary)]">
          لوحة «الديوان» حصرية لمالك المشروع
        </h2>
        <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
          هذه اللوحة محمية بصلاحيات المالك المعرفة في الخادم (Firebase Custom Claims / roles).
        </p>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="min-h-[42px] px-5 py-2 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-bold text-[var(--accent-primary)] cursor-pointer"
          >
            رجوع
          </button>
        )}
      </div>
    );
  }

  const handleAddChannel = () => {
    const val = newValue.trim();
    if (!val) return;
    if (newPlatform === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      showToast('يرجى إدخال بريد إلكتروني صحيح.');
      return;
    }
    if (newPlatform !== 'email' && !/^https?:\/\/.+/i.test(val)) {
      showToast('يرجى إدخال رابط يبدأ بـ https:// أو http://');
      return;
    }
    const platformLabel = PLATFORMS.find((p) => p.id === newPlatform)?.label || newPlatform;
    const ch: MakerChannel = {
      id: `ch-${Date.now()}`,
      platform: newPlatform,
      label: newLabel.trim() || platformLabel,
      value: val,
      visible: true,
      order: makerDraft.channels.length,
    };
    setMakerDraft((prev) => ({
      ...prev,
      channels: [...prev.channels, ch],
    }));
    setNewLabel('');
    setNewValue('');
  };

  const handleMoveChannel = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= makerDraft.channels.length) return;
    const copy = [...makerDraft.channels];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setMakerDraft((prev) => ({
      ...prev,
      channels: copy.map((c, i) => ({ ...c, order: i })),
    }));
  };

  const handleSaveMaker = async () => {
    setSavingMaker(true);
    try {
      await saveMakerConfig(makerDraft, user.uid);
      showToast('تم حفظ بطاقة الصانع وقنوات التواصل في السحابة بنجاح.');
    } catch {
      showToast('تعذر حفظ بطاقة الصانع. تحقق من صلاحية المالك في الخادم.');
    } finally {
      setSavingMaker(false);
    }
  };

  const handleSetUserRole = async (target: UserProfile, nextRole: 'reader' | 'listener') => {
    try {
      await updateDoc(doc(db, 'users', target.uid), { role: nextRole });
      await appendAuditLog({
        actorUid: user.uid,
        action: nextRole === 'reader' ? 'GRANT_READER_ROLE' : 'REVOKE_READER_ROLE',
        target: `users/${target.uid}`,
        summary: `${nextRole === 'reader' ? 'منح رتبة قارئ' : 'سحب رتبة القارئ'} من ${target.displayName || target.email}`,
      });
      setUsersList((prev) => prev.map((u) => (u.uid === target.uid ? { ...u, role: nextRole } : u)));
      showToast(`تم تحديث دور ${target.displayName || target.email} بنجاح.`);
    } catch {
      showToast('تعذر تحديث دور المستخدم.');
    }
  };

  const handleUpdateRecStatus = async (rec: Recitation, nextStatus: 'published' | 'needs_review' | 'draft') => {
    try {
      await updateDoc(doc(db, 'recitations', rec.id), { status: nextStatus, updatedAt: Date.now() });
      await appendAuditLog({
        actorUid: user.uid,
        action: 'UPDATE_RECITATION_STATUS',
        target: `recitations/${rec.id}`,
        summary: `تغيير حالة ${rec.surahName} إلى ${nextStatus}`,
      });
      onRefreshRecitations();
      showToast(`تم تحديث حالة ${rec.surahName}.`);
    } catch {
      showToast('تعذر تغيير حالة التلاوة.');
    }
  };

  const confirmDeleteRecitation = async () => {
    if (!deleteTarget) return;
    try {
      await deleteDoc(doc(db, 'recitations', deleteTarget.id));
      await appendAuditLog({
        actorUid: user.uid,
        action: 'DELETE_RECITATION',
        target: `recitations/${deleteTarget.id}`,
        summary: `حذف تلاوة ${deleteTarget.name}`,
      });
      onRefreshRecitations();
      showToast(`تم حذف ${deleteTarget.name} نهائيًا.`);
    } catch {
      showToast('تعذر حذف التلاوة.');
    } finally {
      setDeleteTarget(null);
    }
  };

  const filteredUsers = usersList.filter(
    (u) =>
      (u.displayName || '').toLowerCase().includes(userSearch.toLowerCase()) ||
      (u.email || '').toLowerCase().includes(userSearch.toLowerCase())
  );

  const filteredRecitations = recitations.filter((r) =>
    recFilter === 'all' ? true : (r.status || 'published') === recFilter
  );

  const totalListens = useMemo(
    () => recitations.reduce((acc, r) => acc + (r.listenCount || 0), 0),
    [recitations]
  );

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-28 lg:pb-10 space-y-5 text-right">
      {/* Header */}
      <div className="p-4 sm:p-5 rounded-[28px] bg-[var(--accent-primary)] text-white border border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3 shadow-md">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="min-h-[40px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4 text-[var(--accent-gold-soft)]" />
              <span>رجوع</span>
            </button>
          )}
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold font-naskh">الديوان والإدارة العليا</h2>
            <p className="text-xs text-white/85">
              إدارة هوية الصانع، الأدوار، مراجعة التلاوات، وسجل الرقابة
            </p>
          </div>
        </div>

        <div className="w-11 h-11 rounded-2xl bg-white/15 border border-[var(--accent-gold-soft)]/50 text-[var(--accent-gold-soft)] flex items-center justify-center">
          <DiwanCrownIcon className="w-6 h-6" />
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-2xl bg-emerald-500/12 border border-emerald-500/35 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-bold">
        {[
          { id: 'maker' as const, label: 'بطاقة الصانع وقنواتي' },
          { id: 'users' as const, label: 'المستخدمون والأدوار' },
          { id: 'recitations' as const, label: `التلاوات (${toArabicDigits(recitations.length, settings.digitsMode)})` },
          { id: 'audit' as const, label: 'سجل الرقابة' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`min-h-[42px] px-3 rounded-xl transition cursor-pointer ${
              tab === item.id
                ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: MAKER CONFIG */}
      {tab === 'maker' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-7 p-5 rounded-[28px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-4">
            <h3 className="text-base font-extrabold font-naskh text-[var(--accent-primary)]">
              تحرير هوية الصانع وقنوات التواصل الرسمية
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">العنوان الزخرفي</label>
                <input
                  type="text"
                  value={makerDraft.makerTitle}
                  onChange={(e) => setMakerDraft((p) => ({ ...p, makerTitle: e.target.value }))}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">اسم الصانع</label>
                <input
                  type="text"
                  value={makerDraft.makerName}
                  onChange={(e) => setMakerDraft((p) => ({ ...p, makerName: e.target.value }))}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs sm:text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">النص التوضيحي في الافتتاحية</label>
                <input
                  type="text"
                  value={makerDraft.introCreditSubtext || ''}
                  onChange={(e) => setMakerDraft((p) => ({ ...p, introCreditSubtext: e.target.value }))}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">نص حقوق النشر</label>
                <input
                  type="text"
                  value={makerDraft.copyrightText}
                  onChange={(e) => setMakerDraft((p) => ({ ...p, copyrightText: e.target.value }))}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs sm:text-sm"
                />
              </div>
            </div>

            {/* Add Channel Row */}
            <div className="p-3.5 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] space-y-2.5">
              <div className="text-xs font-extrabold text-[var(--accent-primary)]">إضافة قناة تواصل جديدة</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  value={newPlatform}
                  onChange={(e) => setNewPlatform(e.target.value as MakerPlatform)}
                  className="min-h-[40px] px-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-bold"
                >
                  {PLATFORMS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="الاسم الظاهر (مثال: تيليجرام إسلام)"
                  className="min-h-[40px] px-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
                />
                <input
                  type="text"
                  value={newValue}
                  onChange={(e) => setNewValue(e.target.value)}
                  placeholder={PLATFORMS.find((p) => p.id === newPlatform)?.placeholder}
                  dir="ltr"
                  className="min-h-[40px] px-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs"
                />
              </div>
              <button
                type="button"
                onClick={handleAddChannel}
                className="min-h-[38px] px-4 rounded-xl bg-[var(--hero-badge-bg)] border border-[var(--border-hairline)] text-xs font-bold text-[var(--accent-primary)] flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة القناة للقائمة</span>
              </button>
            </div>

            {/* Channel List */}
            <div className="space-y-2">
              {makerDraft.channels.map((ch, idx) => (
                <div
                  key={ch.id}
                  className="p-3 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <MakerPlatformIcon platform={ch.platform} className="w-4.5 h-4.5 text-[var(--accent-gold)] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{ch.label}</div>
                      <div className="text-[11px] text-[var(--ink-muted)] truncate" dir="ltr">
                        {ch.value}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleMoveChannel(idx, -1)}
                      className="w-8 h-8 rounded-lg border border-[var(--border-subtle)] flex items-center justify-center cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveChannel(idx, 1)}
                      className="w-8 h-8 rounded-lg border border-[var(--border-subtle)] flex items-center justify-center cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setMakerDraft((p) => ({
                          ...p,
                          channels: p.channels.map((c) => (c.id === ch.id ? { ...c, visible: !c.visible } : c)),
                        }))
                      }
                      className="w-8 h-8 rounded-lg border border-[var(--border-subtle)] flex items-center justify-center cursor-pointer"
                    >
                      {ch.visible ? <Eye className="w-3.5 h-3.5 text-emerald-500" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setMakerDraft((p) => ({
                          ...p,
                          channels: p.channels.filter((c) => c.id !== ch.id),
                        }))
                      }
                      className="w-8 h-8 rounded-lg border border-rose-500/30 text-rose-500 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleSaveMaker}
              disabled={savingMaker}
              className="w-full min-h-[46px] rounded-2xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-deep)] text-white text-xs sm:text-sm font-bold cursor-pointer"
            >
              {savingMaker ? 'جاري النشر...' : 'حفظ ونشر بطاقة الصانع للجميع'}
            </button>
          </div>

          {/* Live Preview Card */}
          <aside className="lg:col-span-5 p-5 rounded-[28px] bg-[var(--bg-surface)] border-2 border-[var(--border-hairline)] text-center space-y-3">
            <div className="text-[11px] font-bold text-[var(--ink-muted)]">معاينة حية لبطاقة الصانع</div>
            <h4 className="font-kufi text-lg font-bold text-[var(--accent-primary)]">
              {makerDraft.makerTitle}
            </h4>
            <p className="text-xs text-[var(--ink-muted)]">{makerDraft.introCreditSubtext}</p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {makerDraft.channels
                .filter((c) => c.visible)
                .map((c) => (
                  <span
                    key={c.id}
                    className="px-3 py-1.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <MakerPlatformIcon platform={c.platform} className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                    <span>{c.label}</span>
                  </span>
                ))}
            </div>
            <p className="text-[11px] text-[var(--ink-muted)] pt-2 border-t border-[var(--border-subtle)]">
              {makerDraft.copyrightText}
            </p>
          </aside>
        </div>
      )}

      {/* TAB 2: USERS */}
      {tab === 'users' && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="ابحث بالاسم أو البريد الإلكتروني..."
                className="w-full min-h-[44px] pr-10 pl-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs sm:text-sm"
              />
              <Search className="w-4 h-4 text-[var(--accent-gold)] absolute right-3.5 top-1/2 -translate-y-1/2" />
            </div>
            <button
              type="button"
              onClick={loadUsers}
              disabled={loadingUsers}
              title="تحديث قائمة المستخدمين"
              aria-label="تحديث قائمة المستخدمين"
              className="min-w-[44px] min-h-[44px] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] flex items-center justify-center text-[var(--accent-primary)] cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loadingUsers ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {usersError && (
            <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/35 text-rose-600 dark:text-rose-300 text-xs font-bold">
              {usersError}
            </div>
          )}

          {loadingUsers ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-[var(--ink-muted)]">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>جاري تحميل المستخدمين...</span>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-center text-xs text-[var(--ink-muted)]">
              لا يوجد مستخدمون مطابقون لبحثك.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredUsers.map((u) => (
                <div
                  key={u.uid}
                  className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-bold truncate">{u.displayName || 'مستخدم'}</div>
                      <div className="text-[11px] text-[var(--ink-muted)] truncate" dir="ltr">
                        {u.email}
                      </div>
                    </div>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-[var(--hero-badge-bg)] text-[var(--accent-primary)]">
                      {u.role === 'owner' ? 'مالك' : u.role === 'reader' ? 'قارئ' : 'مستمع'}
                    </span>
                  </div>

                  {u.role !== 'owner' && (
                    <div className="pt-2 border-t border-[var(--border-subtle)] flex justify-end">
                      {u.role === 'reader' ? (
                        <button
                          type="button"
                          onClick={() => handleSetUserRole(u, 'listener')}
                          className="min-h-[36px] px-3 rounded-xl border border-rose-500/35 text-rose-500 text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <UserX className="w-3.5 h-3.5" />
                          <span>سحب رتبة القارئ</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSetUserRole(u, 'reader')}
                          className="min-h-[36px] px-3 rounded-xl border border-emerald-500/35 text-emerald-600 dark:text-emerald-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>ترقية إلى قارئ</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: RECITATIONS MODERATION */}
      {tab === 'recitations' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['all', 'الكل'],
                ['published', 'منشورة'],
                ['needs_review', 'قيد المراجعة'],
                ['draft', 'مسودة'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setRecFilter(k)}
                className={`min-h-[36px] px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                  recFilter === k
                    ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                    : 'bg-[var(--bg-surface)] text-[var(--ink-muted)] border-[var(--border-subtle)]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredRecitations.map((r) => (
              <div
                key={r.id}
                className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-extrabold font-naskh">{r.surahName}</div>
                    <div className="text-[11px] text-[var(--ink-muted)]">
                      {toArabicDigits(r.duration, settings.digitsMode)} ث ·{' '}
                      {toArabicDigits(r.listenCount || 0, settings.digitsMode)} استماع
                    </div>
                  </div>
                  <select
                    value={r.status || 'published'}
                    onChange={(e) =>
                      handleUpdateRecStatus(r, e.target.value as 'published' | 'needs_review' | 'draft')
                    }
                    className="px-2 py-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[11px] font-bold"
                  >
                    <option value="published">منشورة</option>
                    <option value="needs_review">مراجعة</option>
                    <option value="draft">مسودة</option>
                  </select>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => setSyncTarget(r)}
                    className="min-h-[34px] px-3 rounded-xl bg-[var(--hero-badge-bg)] text-[var(--accent-primary)] text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>التزامن</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget({ id: r.id, name: r.surahName })}
                    className="min-h-[34px] px-2.5 rounded-xl border border-rose-500/35 text-rose-500 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: AUDIT LOGS & REAL ANALYTICS */}
      {tab === 'audit' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-bold">
              <ShieldAlert className="w-4 h-4 text-[var(--accent-gold)]" />
              <span>سجل الإجراءات الإدارية والرقابية</span>
            </div>
            <div className="text-xs font-bold text-[var(--accent-primary)]">
              مجموع الاستماع المسجل: {toArabicDigits(totalListens, settings.digitsMode)}
            </div>
          </div>

          {loadingLogs ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-[var(--ink-muted)]">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>جاري جلب السجل...</span>
            </div>
          ) : auditLogs.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-center text-xs text-[var(--ink-muted)]">
              لا توجد عمليات مسجلة في السجل حتى الآن.
            </div>
          ) : (
            <div className="space-y-2">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-bold text-[var(--ink-primary)]">{log.summary}</div>
                    <div className="text-[11px] text-[var(--ink-muted)]" dir="ltr">
                      {log.action} · {log.target}
                    </div>
                  </div>
                  <span className="text-[11px] text-[var(--ink-muted)]">
                    {new Date(log.timestamp).toLocaleString('ar-EG')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <LuxuryModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="تأكيد حذف التلاوة"
        subtitle={deleteTarget?.name}
        icon={<NobleSealIcon variant="danger" className="w-6 h-6" />}
        tone="danger"
        footer={
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="min-h-[44px] rounded-2xl border border-[var(--border-subtle)] text-xs font-bold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={confirmDeleteRecitation}
              className="min-h-[44px] rounded-2xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
            >
              حذف نهائي
            </button>
          </div>
        }
      >
        <p className="text-xs sm:text-sm text-[var(--ink-muted)]">
          هل أنت متأكد من حذف تلاوة <strong>{deleteTarget?.name}</strong> نهائيًا من قاعدة البيانات؟
        </p>
      </LuxuryModal>

      {syncTarget && (
        <SyncTimingModal
          isOpen={true}
          recitation={syncTarget}
          settings={settings}
          currentUserId={user.uid}
          onClose={() => setSyncTarget(null)}
          onSaved={() => onRefreshRecitations()}
        />
      )}
    </div>
  );
};
