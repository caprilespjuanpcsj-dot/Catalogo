import { useEffect } from 'react';
import { X } from 'lucide-react';
import { WHATSAPP_DISPLAY, buildBagWhatsAppUrl } from '../data/products';

const CONTACT_EMAIL = 'jpcapristore@gmail.com';

export type LegalTab = 'privacidad' | 'cookies' | 'condiciones' | 'devoluciones';

interface LegalModalProps {
  activeTab: LegalTab | null;
  onChangeTab: (tab: LegalTab) => void;
  onClose: () => void;
  onManageCookies?: () => void;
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
  onManageCookies,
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
      className="fixed inset-0 z-[60] flex items-end justify-center md:items-center md:p-6"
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
            <button
              type="button"
              onClick={() => onChangeTab('devoluciones')}
              className={`min-h-[36px] rounded-md px-3 text-xs whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:outline-none ${
                activeTab === 'devoluciones'
                  ? 'border border-[#EAB308]/35 bg-[#FDE68A] font-semibold text-[#0F172A] dark:border-transparent'
                  : 'font-medium text-[#475569] hover:text-[#0F172A] dark:text-[#CACACA] dark:hover:text-white'
              }`}
            >
              Devoluciones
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
                Política de privacidad
              </h2>
              <p>
                <strong className="text-[#0F172A] dark:text-white">Contacto de privacidad:</strong>{' '}
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="font-medium text-[#A16207] underline underline-offset-4 hover:opacity-80 dark:text-[#FDE68A] dark:hover:text-white"
                >
                  {CONTACT_EMAIL}
                </a>
                .
              </p>
              <p>
                <strong className="text-[#0F172A] dark:text-white">Datos que recopilamos:</strong>{' '}
                Esta página no tiene registro de cuentas ni formularios de captura de datos para visitantes. No recopilamos nombres, correos, teléfonos ni direcciones desde el navegador, ni vendemos información ni enviamos publicidad.
              </p>
              <p>
                <strong className="text-[#0F172A] dark:text-white">Proveedores externos:</strong>{' '}
                El catálogo y el acceso privado de administración operan con{' '}
                <strong className="text-[#0F172A] dark:text-white">Firebase / Google Cloud</strong>. Las tipografías se sirven de forma local desde la propia aplicación (sin conexiones a Google Fonts). Si decides pulsar los enlaces de WhatsApp o llamada al{' '}
                <a
                  href={buildBagWhatsAppUrl(bagItems)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[#A16207] underline underline-offset-4 hover:opacity-80 dark:text-[#FDE68A] dark:hover:text-white"
                >
                  {WHATSAPP_DISPLAY}
                </a>
                , la conversación se rige por las políticas de ese servicio externo.
              </p>
              <p>
                <strong className="text-[#0F172A] dark:text-white">Tus derechos:</strong>{' '}
                Si deseas consultar, corregir o eliminar cualquier dato relacionado con una comunicación previa, escribe a{' '}
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="font-medium text-[#A16207] underline underline-offset-4 hover:opacity-80 dark:text-[#FDE68A] dark:hover:text-white"
                >
                  {CONTACT_EMAIL}
                </a>
                . También puedes borrar tu bolsa local pulsando{' '}
                <strong className="text-[#0F172A] dark:text-white">Vaciar bolsa</strong>.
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
                Esta página <strong className="text-[#0F172A] dark:text-white">no utiliza cookies publicitarias, analítica de terceros ni rastreadores</strong>.
              </p>
              <p>
                Solo emplea almacenamiento local en tu navegador según tu elección:
              </p>
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  <strong className="text-[#0F172A] dark:text-white">Esencial:</strong> guarda tu decisión de consentimiento de cookies para no volver a mostrarte el aviso en cada visita.
                </li>
                <li>
                  <strong className="text-[#0F172A] dark:text-white">Preferencia (si aceptas):</strong> recuerda en <code className="rounded bg-[#F5F5F7] px-1.5 py-0.5 text-[#0F172A] dark:bg-[#0F172A] dark:text-white">localStorage</code> los productos que añades a la bolsa mientras navegas (sin datos personales). Si eliges <em>Solo esenciales</em>, la bolsa funciona solo durante la sesión actual.
                </li>
                <li>
                  Almacenamiento de sesión de <strong className="text-[#0F172A] dark:text-white">Firebase Authentication</strong>{' '}
                  únicamente cuando el administrador inicia sesión en el panel protegido.
                </li>
              </ul>
              <p>
                Las tipografías están alojadas localmente dentro de la propia aplicación, por lo que no se realizan conexiones externas a Google Fonts ni se envía tu IP a servidores de fuentes de terceros.
              </p>
              {onManageCookies && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onManageCookies();
                  }}
                  className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-[#EAB308]/35 bg-[#FDE68A] px-4 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#FCD34D] dark:border-transparent"
                >
                  Cambiar preferencia de cookies
                </button>
              )}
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
                Todos nuestros precios están expresados en dólares estadounidenses (USD) y son calculados a la tasa BCV del día. Pueden actualizarse antes de confirmar un pedido.
              </p>
              <p>
                Estamos ubicados en Maracay, Edo. Aragua, y realizamos envíos nacionales. Esta web no realiza cobros automáticos ni solicita datos bancarios o de tarjetas. La disponibilidad, el método de pago y el punto o modalidad de entrega se confirman antes de pagar mediante WhatsApp o contacto directo.
              </p>
              <p>
                Los productos se entregan sellados y conforme a las fotos reales publicadas. Todas nuestras ventas son finales; consulta los detalles completos en la{' '}
                <button
                  type="button"
                  onClick={() => onChangeTab('devoluciones')}
                  className="font-medium text-[#A16207] underline underline-offset-4 hover:opacity-80 dark:text-[#FDE68A] dark:hover:text-white"
                >
                  Política de Devoluciones y Garantías
                </button>
                . Para consultas antes de comprar, escríbenos por WhatsApp o llama al{' '}
                <a
                  href={buildBagWhatsAppUrl(bagItems)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[#A16207] underline underline-offset-4 hover:opacity-80 dark:text-[#FDE68A] dark:hover:text-white"
                >
                  {WHATSAPP_DISPLAY}
                </a>{' '}
                o envía un correo a{' '}
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="font-medium text-[#A16207] underline underline-offset-4 hover:opacity-80 dark:text-[#FDE68A] dark:hover:text-white"
                >
                  {CONTACT_EMAIL}
                </a>
                .
              </p>
            </div>
          )}

          {activeTab === 'devoluciones' && (
            <div className="space-y-4">
              <h2
                id="legal-modal-title"
                className="text-xl font-semibold tracking-tight text-[#0F172A] dark:text-white"
              >
                Política de Devoluciones y Garantías (Venta Final)
              </h2>
              <p>
                Todos los productos son revisados cuidadosamente antes de ser despachados para asegurar su correcto estado. Por esta razón,{' '}
                <strong className="text-[#0F172A] dark:text-white">todas nuestras ventas son finales</strong>: no ofrecemos cambios, devoluciones, reembolsos de dinero ni garantía posterior a la entrega.
              </p>
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                  Antes de comprar
                </h3>
                <p>
                  Te recomendamos leer detalladamente la descripción, medidas y especificaciones de cada producto. Si tienes alguna duda, contáctanos a través de WhatsApp al{' '}
                  <a
                    href={buildBagWhatsAppUrl(bagItems)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[#A16207] underline underline-offset-4 hover:opacity-80 dark:text-[#FDE68A] dark:hover:text-white"
                  >
                    {WHATSAPP_DISPLAY}
                  </a>{' '}
                  o al correo{' '}
                  <a
                    href={`mailto:${CONTACT_EMAIL}`}
                    className="font-medium text-[#A16207] underline underline-offset-4 hover:opacity-80 dark:text-[#FDE68A] dark:hover:text-white"
                  >
                    {CONTACT_EMAIL}
                  </a>{' '}
                  antes de realizar tu pago; con gusto te asesoraremos para que estés 100% seguro de tu compra.
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                  Excepciones por error de despacho o defecto de origen
                </h3>
                <p>
                  Únicamente se evaluarán reclamos en caso de recibir un artículo equivocado o con un defecto de fábrica visible al momento de recibirlo. Para procesar este reporte, debes comunicarte con nosotros en un plazo máximo de{' '}
                  <strong className="text-[#0F172A] dark:text-white">24 horas</strong> luego de recibir el paquete, enviando tu número de pedido junto con fotografías o video claro del producto y su empaque. Pasado este tiempo, no se aceptarán reclamos.
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[#0F172A] dark:text-white">
                  Envíos y encomiendas
                </h3>
                <p>
                  Una vez que el pedido es entregado a la empresa de transporte y se te envía el comprobante o número de guía, la responsabilidad del traslado recae exclusivamente en la agencia de envíos. No nos hacemos responsables por retrasos, extravíos o daños ocurridos durante el transporte.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
