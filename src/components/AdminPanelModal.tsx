import { AnimatePresence, motion } from 'motion/react';
import { FileSpreadsheet, Key, Shield, X } from 'lucide-react';
import type { FormEvent } from 'react';
import { AuditLog, UserAccount } from '../types/user';
import { Language, translations } from '../utils/translations';
import { formatDisplayDate } from '../utils/jalali';

type TranslationSet = typeof translations.fa;

interface AdminPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
  t: TranslationSet;
  lang: Language;
  users: UserAccount[];
  auditLogs: AuditLog[];
  adminApiKeyInput: string;
  setAdminApiKeyInput: (value: string) => void;
  adminApiKeyStatus: string | null;
  onSaveAdminApiKey: (event: FormEvent) => void;
}

export function AdminPanelModal({
  isOpen,
  onClose,
  t,
  lang,
  users,
  auditLogs,
  adminApiKeyInput,
  setAdminApiKeyInput,
  adminApiKeyStatus,
  onSaveAdminApiKey
}: AdminPanelModalProps) {
  const handleExportExcel = async () => {
    const { exportAuditLogsToExcel } = await import('../utils/excel');
    exportAuditLogsToExcel(auditLogs);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-slate-900 border border-slate-700 rounded-2xl max-w-3xl w-full p-6 space-y-5 text-xs overflow-y-auto max-h-[90vh]"
          >
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-purple-400" />
                <h3 className="text-base font-bold text-slate-100">{t.adminPanel}</h3>
              </div>
              <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
              <h4 className="font-bold text-purple-300 flex items-center gap-2">
                <Key className="w-4 h-4" />
                <span>{t.adminApiKey}</span>
              </h4>
              {adminApiKeyStatus && <p className="text-[11px] text-slate-400 font-mono">{adminApiKeyStatus}</p>}
              <form onSubmit={onSaveAdminApiKey} className="flex gap-2">
                <input
                  type="password"
                  value={adminApiKeyInput}
                  onChange={event => setAdminApiKeyInput(event.target.value)}
                  placeholder={t.apiKeyPlaceholder}
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 font-mono focus:outline-none focus:border-purple-500"
                />
                <button type="submit" className="px-4 py-2 bg-purple-600 text-white font-bold rounded-xl cursor-pointer hover:bg-purple-500 transition-colors">
                  {t.saveApiKey}
                </button>
              </form>
            </div>

            <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 flex justify-between items-center">
              <div>
                <h4 className="font-bold text-emerald-300 flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>{t.exportExcel}</span>
                </h4>
                <p className="text-[11px] text-slate-400">دریافت فایل اکسل تمام ورود و خروج‌های ثبت‌شده در سیستم ({auditLogs.length} رکورد)</p>
              </div>
              <button type="button" onClick={handleExportExcel} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl flex items-center gap-2 cursor-pointer">
                <FileSpreadsheet className="w-4 h-4" />
                <span>دانلود خروجی Excel</span>
              </button>
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-slate-200">لیست کاربران ثبت شده ({users.length}):</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-right border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-950 text-slate-400 border-b border-slate-800">
                      <th className="p-2.5">کاربر</th>
                      <th className="p-2.5">نام کاربری</th>
                      <th className="p-2.5">نقش</th>
                      <th className="p-2.5">تعداد ورود</th>
                      <th className="p-2.5">تاریخ ثبت‌نام</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {users.filter(user => user && (user.id || user.username)).map(user => (
                      <tr key={user.id || user.username} className="hover:bg-slate-800/50">
                        <td className="p-2.5 font-bold text-slate-200">{user.displayName || user.username || 'کاربر'}</td>
                        <td className="p-2.5 font-mono text-cyan-400">@{user.username || '—'}</td>
                        <td className="p-2.5">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${user.role === 'admin' ? 'bg-purple-500/20 text-purple-300' : 'bg-slate-800 text-slate-400'}`}>
                            {user.role === 'admin' ? 'مدیر' : 'کاربر عادی'}
                          </span>
                        </td>
                        <td className="p-2.5 font-mono">{user.loginCount || 1}</td>
                        <td className="p-2.5 font-mono text-slate-400">{formatDisplayDate(user.createdAt, lang)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
