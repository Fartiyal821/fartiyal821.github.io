import { ExternalLink, Heart, ShieldCheck, X } from 'lucide-react';

interface SupportUpiModalProps {
  isOpen: boolean;
  onClose: () => void;
  upiId?: string;
  noteTitle?: string;
}

export function SupportUpiModal({
  isOpen,
  onClose,
  upiId = '9315671951@paytm',
  noteTitle
}: SupportUpiModalProps) {
  if (!isOpen) return null;

  const cleanUpiId = (upiId || '9315671951@paytm').trim();
  const upiPayUrl = `upi://pay?pa=${encodeURIComponent(cleanUpiId)}&pn=Short%20Study&cu=INR`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="support-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md overflow-hidden rounded-xl border border-rose-500/30 bg-[#090F1C] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#111827] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-500/15 text-rose-400">
              <Heart className="h-5 w-5 fill-current" />
            </div>
            <div>
              <h3 id="support-modal-title" className="font-display text-base font-bold text-[#F9FAFB]">
                Support Short Study
              </h3>
              <p className="text-xs text-[#9CA3AF]">Voluntary contribution via UPI</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close support dialog"
            className="rounded-lg p-1.5 text-[#9CA3AF] hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5">
          <div className="space-y-2">
            <p className="text-sm leading-relaxed text-[#D1D5DB]">
              Enjoying our free coding notes{noteTitle ? ` (${noteTitle})` : ''}? You can support Short
              Study voluntarily. Your support helps us maintain and improve free learning resources.
            </p>
            <div className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-950/30 px-3 py-1.5 text-xs text-emerald-300">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>All educational notes remain completely free. Payment is optional.</span>
            </div>
          </div>

          {/* Beneficiary Card (Mobile set to NA, UPI ID removed per privacy instruction) */}
          <div className="rounded-lg border border-white/10 bg-[#111827] p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#9CA3AF]">Beneficiary Name:</span>
              <span className="font-semibold text-[#F9FAFB]">Short Study</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#9CA3AF]">Verified Mobile:</span>
              <span className="font-mono font-medium text-[#06B6D4]">NA</span>
            </div>
          </div>

          <p className="text-xs text-[#9CA3AF] leading-relaxed">
            Clicking below opens your device&apos;s UPI payment app (Google Pay, PhonePe, Paytm, BHIM,
            etc.). You can enter any voluntary amount you prefer.
          </p>

          {/* Actions */}
          <div className="flex flex-col gap-2.5 pt-2">
            <a
              href={upiPayUrl}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-3 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-rose-500"
            >
              <Heart className="h-4 w-4 fill-current" />
              <span>Open UPI App to Support</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
