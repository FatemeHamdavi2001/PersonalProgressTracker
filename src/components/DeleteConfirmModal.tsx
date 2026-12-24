import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle } from 'lucide-react';
import { translations } from '../utils/translations';

type TranslationSet = typeof translations.fa;

type DeleteConfirmState = {
  isOpen: boolean;
  type: 'activity' | 'goal' | 'category';
  idOrName: string;
  title: string;
};

interface DeleteConfirmModalProps {
  modal: DeleteConfirmState;
  t: TranslationSet;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteConfirmModal({ modal, t, onCancel, onConfirm }: DeleteConfirmModalProps) {
  return (
    <AnimatePresence>
      {modal.isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="bg-slate-900 border border-slate-700 rounded-2xl p-5 max-w-sm w-full space-y-4 text-center text-xs"
          >
            <div className="w-12 h-12 bg-red-500/20 text-red-400 rounded-full flex items-center justify-center mx-auto border border-red-500/30">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-100">{t.confirmDelete}</h3>
              <p className="text-slate-400">
                آیا از حذف «<span className="text-slate-200 font-bold">{modal.title}</span>» اطمینان دارید؟
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className="flex-1 py-2 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl cursor-pointer shadow-lg"
              >
                {t.delete}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
