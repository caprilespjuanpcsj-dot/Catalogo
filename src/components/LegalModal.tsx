import { useEffect } from 'react';
import { X } from 'lucide-react';
import { WHATSAPP_DISPLAY, buildBagWhatsAppUrl } from '../data/products';

export type LegalTab = 'privacidad' | 'cookies' | 'condiciones';

interface LegalModalProps {
  activeTab: LegalTab | null;
  onChangeTab: (tab: LegalTab) => void;
  onClose: () => void;
  bagItems: {
    title: string;
    optionLabel: string;
    price: number;
    quantity: number;
  }[];
}

export function LegalModal({
  activeTab,
  onChangeTab,
  onClose,
  bagItems,
}: LegalModalProps) {
  useEffect(() => {
    if (!activeTab) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeTab, onClose]);

  if (!activeTab) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      <div
        className="animate-backdrop fixed inset-0 bg-black/45 backdrop-blur-[2px] dark:bg-black/65"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="animate-sheet-up relative z-10 flex max-h-[88vh] w-full flex-col overflow-hidden rounded-t-3xl border border-black/[0.08] bg-white text-[#0F172A] shadow-2xl md:max-w-xl md:rounded-2xl dark:border-white/10 dark:bg-[#1E293B] dark:text-white">
        <div className="flex shrink-0 items-center justify-center pt-3 pb-1 md:hidden">
          <div className="h-1 w-10 rounded-full bg-black/15 dark:bg-white/25" aria-hidden="true" />
        </div>

        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-black/[0.08] px-5 py-4 sm:px-6 dark:border-white/10">
          <div className="flex items-center gap-1 overflow-x-auto rounded-lg bg-[#F5F5F7] p-1 dark:bg-[#0F172A]">
            <button
              type="button"
              onClick={() => onChangeTab('privacidad')}
              className={`min-h-[36px] rounded-md px-3 text-xs whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:outline-none ${
                activeTab === 'privacidad'
                  ? 'border border-[#EAB308]/35 bg-[#FDE68A] font-semibold text-[#0F172A] dark:border-transparent'
                  : 'font-medium text-[#475569] hover:text-[#0F172A] dark:text-[#CACACA] dark:hover:text-white'
              }`}
            >
              Privacidad
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('cookies')}
              className={`min-h-[36px] rounded-md px-3 text-xs whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:outline-none ${
                activeTab === 'cookies'
                  ? 'border border-[#EAB308]/35 bg-[#FDE68A] font-semibold text-[#0F172A] dark:border-transparent'
                  : 'font-medium text-[#475569] hover:text-[#0F172A] dark:text-[#CACACA] dark:hover:text-white'
              }`}
            >
              Cookies
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('condiciones')}
              className={`min-h-[36px] rounded-md px-3 text-xs whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:outline-none ${
                activeTab === 'condiciones'
                  ? 'border border-[#EAB308]/35 bg-[#FDE68A] font-semibold text-[#0F172A] dark:border-transparent'
                  : 'font-medium text-[#475569] hover:text-[#0F172A] dark:text-[#CACACA] dark:hover:text-white'
              }`}
            >
              Condiciones
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#0F172A] transition-colors hover:bg-[#F5F5F7] focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:outline-none dark:text-white dark:hover:bg-[#0F172A]"
          >
            <X className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 pb-safe text-sm leading-relaxed text-[#475569] dark:text-[#CACACA]">
          {activeTab === 'privacidad' && (
            <div className="space-y-4">
              <h2
                id="legal-modal-title"
                className="text-xl font-semibold tracking-tight text-[#0F172A] dark:text-white"
              >
                Aviso de privacidad
              </h2>
              <p>
                Los datos que envías al registrar un pedido (nombre, correo, teléfono y dirección) se validan y se almacenan de forma privada: nunca quedan públicos ni visibles para otros visitantes y solo el administrador autorizado puede revisarlos.
              </p>
              <p>
                Cuando decides escribir por WhatsApp o llamar al{' '}
                <a
                  href={buildBagWhatsAppUrl(bagItems)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[#A16207] underline underline-offset-4 hover:opacity-80 dark:text-[#FDE68A] dark:hover:text-white"
                >
                  {WHATSAPP_DISPLAY}
                </a>
                , la comunicación ocurre directamente entre tu dispositivo y ese canal externo.
              </p>
              <p>
                Puedes eliminar la selección guardada en tu bolsa en cualquier momento pulsando <strong className="text-[#0F172A] dark:text-white">Vaciar bolsa</strong> o borrando los datos del sitio en tu navegador.
              </p>
            </div>
          )}

          {activeTab === 'cookies' && (
            <div className="space-y-4">
              <h2
                id="legal-modal-title"
                className="text-xl font-semibold tracking-tight text-[#0F172A] dark:text-white"
              >
                Política de cookies y almacenamiento
              </h2>
              <p>
                Actualmente esta página <strong className="text-[#0F172A] dark:text-white">no instala cookies publicitarias ni rastreadores de terceros</strong>.
              </p>
              <p>
                Solo utilizamos almacenamiento local (<code className="rounded bg-[#F5F5F7] px-1.5 py-0.5 text-[#0F172A] dark:bg-[#0F172A] dark:text-white">localStorage</code>) en tu propio navegador con el único fin de recordar los productos que añades a la bolsa mientras navegas.
              </p>
              <p>
                Si en el futuro se activa una herramienta de analítica externa (como Google Analytics), esta política se actualizará para reflejarlo de forma transparente.
              </p>
            </div>
          )}

          {activeTab === 'condiciones' && (
            <div className="space-y-4">
              <h2
                id="legal-modal-title"
                className="text-xl font-semibold tracking-tight text-[#0F172A] dark:text-white"
              >
                Condiciones de compra y devoluciones
              </h2>
              <p>
                Los precios mostrados corresponden a cada artículo en dólares estadounidenses: <strong className="text-[#0F172A] dark:text-white">AirPods Pro 3 ($20)</strong>, <strong className="text-[#0F172A] dark:text-white">Wallet MagSafe ($5)</strong>, <strong className="text-[#0F172A] dark:text-white">Cables C-Lightning ($5)</strong>, <strong className="text-[#0F172A] dark:text-white">Cable mallado 60W ($5)</strong> y <strong className="text-[#0F172A] dark:text-white">Adaptador de 20W ($6)</strong>.
              </p>
              <p>
                Esta web funciona como catálogo informativo sin cobros automáticos. La disponibilidad, método de pago y punto o modalidad de entrega se confirman directamente por WhatsApp antes de pagar.
              </p>
              <p>
                Los productos se entregan sellados y conforme a las fotos reales publicadas. Cualquier cambio o revisión se coordina directamente por WhatsApp o llamada al{' '}
                <a
                  href={buildBagWhatsAppUrl(bagItems)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[#A16207] underline underline-offset-4 hover:opacity-80 dark:text-[#FDE68A] dark:hover:text-white"
                >
                  {WHATSAPP_DISPLAY}
                </a>
                .
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
