import { Cookie, X } from 'lucide-react';

export interface CookieConsentState {
  necessary: true;
  preferences: boolean;
  updatedAt: string;
}

interface CookieBannerProps {
  isOpen: boolean;
  canClose: boolean;
  onAcceptAll: () => void;
  onEssentialOnly: () => void;
  onOpenPolicy: () => void;
  onClose: () => void;
}

export function CookieBanner({
  isOpen,
  canClose,
  onAcceptAll,
  onEssentialOnly,
  onOpenPolicy,
  onClose,
}: CookieBannerProps) {
  if (!isOpen) return null;

  return (
    <aside
      role="dialog"
      aria-live="polite"
      aria-label="Consentimiento de cookies y almacenamiento"
      className="animate-sheet-up fixed right-3 bottom-[134px] left-3 z-40 rounded-2xl border border-black/[0.1] bg-white/98 p-4 text-[#0F172A] shadow-2xl backdrop-blur-md sm:left-auto sm:max-w-sm md:right-6 md:bottom-24 dark:border-white/12 dark:bg-[#1E293B]/98 dark:text-white"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span
            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#EAB308]/35 bg-[#FEF9C3] text-[#A16207] dark:border-[#FDE68A]/25 dark:bg-[#0F172A] dark:text-[#FDE68A]"
            aria-hidden="true"
          >
            <Cookie className="h-4 w-4 stroke-[2]" />
          </span>
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-[#0F172A] dark:text-white">
              Cookies y almacenamiento
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-[#CACACA]">
              No usamos publicidad ni rastreadores. Solo usamos almacenamiento técnico para recordar esta preferencia y, si aceptas, guardar tu bolsa en el navegador.{' '}
              <button
                type="button"
                onClick={onOpenPolicy}
                className="font-medium text-[#A16207] underline underline-offset-2 hover:opacity-80 dark:text-[#FDE68A]"
              >
                Ver política
              </button>
            </p>
          </div>
        </div>

        {canClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar aviso de cookies"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#475569] transition-colors hover:bg-[#F5F5F7] hover:text-[#0F172A] dark:text-[#CACACA] dark:hover:bg-[#0F172A] dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="mt-3.5 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onEssentialOnly}
          className="flex min-h-[38px] items-center justify-center rounded-xl border border-black/[0.1] bg-[#F5F5F7] px-3 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#E2E8F0] focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:outline-none dark:border-white/12 dark:bg-[#0F172A] dark:text-white dark:hover:bg-[#334155]"
        >
          Solo esenciales
        </button>
        <button
          type="button"
          onClick={onAcceptAll}
          className="flex min-h-[38px] items-center justify-center rounded-xl border border-[#EAB308]/35 bg-[#FDE68A] px-3 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#FCD34D] focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:outline-none dark:border-transparent"
        >
          Aceptar
        </button>
      </div>
    </aside>
  );
}
