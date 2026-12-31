import { useCallback, useEffect, useState } from 'react';
import {
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  Check,
  Database,
  Lock,
  LogOut,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { formatPrice } from '../data/products';
import { WhatsAppIcon } from './WhatsAppIcon';
import {
  ADMIN_EMAIL,
  auth,
  googleProvider,
  isAuthorizedAdminUser,
} from '../lib/firebase';
import {
  deleteOrderAsAdmin,
  deleteProductAsAdmin,
  fetchAllProductsForAdmin,
  fetchOrdersForAdmin,
  saveProductAsAdmin,
  seedInitialCatalogAsAdmin,
  updateOrderStatusAsAdmin,
  type CustomerOrderRecord,
  type StoredProduct,
} from '../lib/catalogService';
import {
  ORDER_STATUSES,
  ProductFormSchema,
  sanitizeText,
  slugifyProductId,
  type OrderStatus,
} from '../utils/validation';

interface AdminPanelModalProps {
  isOpen: boolean;
  user: User | null;
  authReady: boolean;
  onClose: () => void;
  onCatalogChanged: () => Promise<void>;
}

interface DraftProductForm {
  id: string;
  isExisting: boolean;
  title: string;
  navLabel: string;
  price: string;
  subtitleMeta: string;
  summary: string;
  description: string;
  primaryImage: string;
  primaryFit: 'contain' | 'cover';
  primaryBgClass: string;
  checklistText: string;
  optionsText: string;
  sortOrder: string;
  active: boolean;
}

const EMPTY_FORM: DraftProductForm = {
  id: '',
  isExisting: false,
  title: '',
  navLabel: '',
  price: '',
  subtitleMeta: '',
  summary: '',
  description: '',
  primaryImage: '/assets/aistudio/photo_2026-12-18_12-12-23_1eafc340.jpg',
  primaryFit: 'contain',
  primaryBgClass: 'bg-[#FAFAFB]',
  checklistText: 'Producto sellado\nCertificado',
  optionsText: 'Blanco',
  sortOrder: '5',
  active: true,
};

function productToForm(product: StoredProduct): DraftProductForm {
  return {
    id: product.id,
    isExisting: true,
    title: product.title,
    navLabel: product.navLabel,
    price: String(product.price),
    subtitleMeta: product.subtitleMeta,
    summary: product.summary,
    description: product.description,
    primaryImage: product.primaryImage,
    primaryFit: product.primaryFit,
    primaryBgClass: product.primaryBgClass,
    checklistText: product.checklist.join('\n'),
    optionsText: product.options.map((opt) => opt.label).join(', '),
    sortOrder: String(product.sortOrder),
    active: product.active,
  };
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  pendiente: 'Pendiente',
  confirmado: 'Confirmado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

const STATUS_STYLES: Record<OrderStatus, string> = {
  pendiente: 'bg-[#FEF9C3] text-[#854D0E] border-[#EAB308]/30 dark:bg-[#FDE68A]/15 dark:text-[#FDE68A] dark:border-[#FDE68A]/30',
  confirmado: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-500/15 dark:text-sky-200 dark:border-sky-400/30',
  entregado: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-200 dark:border-emerald-400/30',
  cancelado: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-500/15 dark:text-rose-200 dark:border-rose-400/30',
};

function formatOrderDate(ms: number): string {
  try {
    return new Intl.DateTimeFormat('es-VE', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(ms));
  } catch {
    return '';
  }
}

function buildCustomerWhatsAppUrl(order: CustomerOrderRecord): string | null {
  const digits = order.customerPhone.replace(/\D/g, '');
  if (digits.length < 7) return null;
  const text = encodeURIComponent(
    `Hola ${order.customerName}, te escribo sobre tu pedido #${order.id.slice(0, 6)} por ${formatPrice(order.totalAmount)}.`
  );
  return `https://wa.me/${digits}?text=${text}`;
}

function describeAuthError(error: unknown): string {
  const code =
    error && typeof error === 'object' && 'code' in error ? String((error as { code: unknown }).code) : '';
  if (code === 'auth/popup-blocked') {
    return 'El navegador bloqueó la ventana de Google. Permite ventanas emergentes e intenta de nuevo.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Se cerró la ventana de inicio de sesión antes de completar el acceso.';
  }
  if (code === 'auth/unauthorized-domain') {
    return `Este dominio (${window.location.hostname}) aún no está autorizado en Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (code === 'auth/network-request-failed') {
    return 'Error de conexión al contactar con Google. Revisa tu internet e intenta nuevamente.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'El inicio de sesión con Google no está habilitado en Firebase Authentication.';
  }
  return 'No se pudo completar el inicio de sesión con Google. Intenta nuevamente.';
}

export function AdminPanelModal({
  isOpen,
  user,
  authReady,
  onClose,
  onCatalogChanged,
}: AdminPanelModalProps) {
  const [activeTab, setActiveTab] = useState<'productos' | 'pedidos'>('pedidos');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'todos' | OrderStatus>('todos');
  const [products, setProducts] = useState<StoredProduct[]>([]);
  const [orders, setOrders] = useState<CustomerOrderRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; message: string } | null>(null);
  const [editingForm, setEditingForm] = useState<DraftProductForm | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState<string | null>(null);

  const isAdmin = isAuthorizedAdminUser(user);

  const loadAdminData = useCallback(async () => {
    if (!isAdmin || !auth.currentUser) return;
    setLoading(true);
    setFeedback(null);
    try {
      // Ensure Firebase has a fresh verified token before querying protected collections
      await auth.currentUser.getIdToken();
      const [productsResult, ordersResult] = await Promise.allSettled([
        fetchAllProductsForAdmin(),
        fetchOrdersForAdmin(),
      ]);

      if (productsResult.status === 'fulfilled') {
        setProducts(productsResult.value);
      }
      if (ordersResult.status === 'fulfilled') {
        setOrders(ordersResult.value);
      }

      const errors: string[] = [];
      if (ordersResult.status === 'rejected') {
        errors.push('No se pudieron cargar los pedidos.');
      }
      if (productsResult.status === 'rejected') {
        errors.push('No se pudieron cargar los productos.');
      }
      if (errors.length > 0) {
        setFeedback({
          type: 'error',
          message: `${errors.join(' ')} Verifica que las reglas de Firestore estén activas y que tu correo esté verificado.`,
        });
      }
    } catch {
      setFeedback({
        type: 'error',
        message: 'No se pudo validar tu sesión de administrador. Vuelve a iniciar sesión.',
      });
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen && authReady && isAdmin) {
      void loadAdminData();
    }
  }, [isOpen, authReady, isAdmin, loadAdminData]);

  if (!isOpen) return null;

  const handleGoogleLogin = async () => {
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!isAuthorizedAdminUser(cred.user)) {
        setProducts([]);
        setOrders([]);
        setAuthError(
          `La cuenta ${cred.user.email ?? ''} no está autorizada. Solo puede ingresar ${ADMIN_EMAIL}.`
        );
        await signOut(auth);
      }
    } catch (error) {
      setAuthError(describeAuthError(error));
    }
  };

  const handleLogout = async () => {
    setAuthError(null);
    setFeedback(null);
    setEditingForm(null);
    setConfirmDeleteId(null);
    setConfirmDeleteOrderId(null);
    setProducts([]);
    setOrders([]);
    await signOut(auth);
  };

  const handleSeedInitial = async () => {
    setSubmitting(true);
    setFeedback(null);
    try {
      const count = await seedInitialCatalogAsAdmin();
      await loadAdminData();
      await onCatalogChanged();
      setFeedback({ type: 'ok', message: `Se cargaron ${count} productos iniciales de forma segura.` });
    } catch {
      setFeedback({ type: 'error', message: 'No se pudo inicializar el catálogo base.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveProduct = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editingForm) return;
    setFeedback(null);

    const parsedPrice = Number(editingForm.price.replace(',', '.'));
    const parsedOrder = Number.parseInt(editingForm.sortOrder, 10);
    const checklist = editingForm.checklistText
      .split('\n')
      .map((line) => sanitizeText(line, 120))
      .filter(Boolean)
      .slice(0, 12);

    const rawOptions = editingForm.optionsText
      .split(',')
      .map((opt) => sanitizeText(opt, 40))
      .filter(Boolean)
      .slice(0, 10);

    const options = (rawOptions.length > 0 ? rawOptions : ['Estándar']).map((label, idx) => ({
      id: `${slugifyProductId(label)}-${idx}`,
      label,
    }));

    const finalId = editingForm.isExisting
      ? editingForm.id
      : editingForm.id.trim()
        ? editingForm.id.trim()
        : slugifyProductId(editingForm.title);

    const candidate = {
      id: finalId,
      title: editingForm.title,
      navLabel: editingForm.navLabel.trim() || editingForm.title.slice(0, 28),
      price: parsedPrice,
      subtitleMeta: editingForm.subtitleMeta,
      summary: editingForm.summary,
      description: editingForm.description,
      primaryImage: editingForm.primaryImage,
      primaryFit: editingForm.primaryFit,
      primaryBgClass: editingForm.primaryBgClass.trim() || 'bg-[#FAFAFB]',
      checklist,
      options,
      highlights: checklist.slice(0, 3).map((item, idx) => ({
        label: `Detalle ${idx + 1}`,
        value: item.slice(0, 100),
      })),
      sortOrder: Number.isFinite(parsedOrder) ? parsedOrder : 0,
      active: editingForm.active,
    };

    const validation = ProductFormSchema.safeParse(candidate);
    if (!validation.success) {
      const firstIssue = validation.error.issues[0];
      setFeedback({
        type: 'error',
        message: firstIssue?.message ?? 'Revisa los datos del producto antes de guardar.',
      });
      return;
    }

    setSubmitting(true);
    try {
      await saveProductAsAdmin(validation.data, editingForm.isExisting);
      setEditingForm(null);
      await loadAdminData();
      await onCatalogChanged();
      setFeedback({
        type: 'ok',
        message: editingForm.isExisting ? 'Producto actualizado.' : 'Producto creado.',
      });
    } catch {
      setFeedback({
        type: 'error',
        message: 'No se pudo guardar el producto. Verifica permisos y formato de campos.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async (productId: string) => {
    setSubmitting(true);
    setFeedback(null);
    try {
      await deleteProductAsAdmin(productId);
      setConfirmDeleteId(null);
      await loadAdminData();
      await onCatalogChanged();
      setFeedback({ type: 'ok', message: 'Producto eliminado del catálogo.' });
    } catch {
      setFeedback({ type: 'error', message: 'No se pudo eliminar el producto.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    setFeedback(null);
    try {
      await updateOrderStatusAsAdmin(orderId, newStatus);
      setOrders((prev) => prev.map((ord) => (ord.id === orderId ? { ...ord, status: newStatus } : ord)));
      setFeedback({ type: 'ok', message: 'Estado del pedido actualizado.' });
    } catch {
      setFeedback({ type: 'error', message: 'No se pudo actualizar el estado del pedido.' });
    }
  };

  const handleConfirmDeleteOrder = async (orderId: string) => {
    setSubmitting(true);
    setFeedback(null);
    try {
      await deleteOrderAsAdmin(orderId);
      setOrders((prev) => prev.filter((ord) => ord.id !== orderId));
      setConfirmDeleteOrderId(null);
      setFeedback({ type: 'ok', message: 'Pedido eliminado.' });
    } catch {
      setFeedback({ type: 'error', message: 'No se pudo eliminar el pedido.' });
    } finally {
      setSubmitting(false);
    }
  };

  const filteredOrders =
    orderStatusFilter === 'todos'
      ? orders
      : orders.filter((order) => order.status === orderStatusFilter);

  const pendingCount = orders.filter((o) => o.status === 'pendiente').length;
  const confirmedCount = orders.filter((o) => o.status === 'confirmado').length;
  const deliveredCount = orders.filter((o) => o.status === 'entregado').length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
    >
      <div
        className="animate-backdrop fixed inset-0 bg-black/50 backdrop-blur-[3px] dark:bg-black/70"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="animate-sheet-up relative z-10 flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-black/[0.08] bg-white text-[#0F172A] shadow-2xl md:max-h-[88vh] md:max-w-4xl md:rounded-2xl dark:border-white/10 dark:bg-[#1E293B] dark:text-white">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-black/[0.08] px-6 py-4 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#EAB308]/35 bg-[#FEF9C3] text-[#A16207] dark:border-[#FDE68A]/25 dark:bg-[#0F172A] dark:text-[#FDE68A]">
              <ShieldCheck className="h-4.5 w-4.5 stroke-[2]" aria-hidden="true" />
            </span>
            <div>
              <h2 id="admin-modal-title" className="text-base font-semibold tracking-tight">
                Panel de administración
              </h2>
              <p className="text-xs text-[#475569] dark:text-[#CACACA]">
                {isAdmin && user?.email
                  ? `Sesión verificada: ${user.email}`
                  : `Acceso exclusivo para ${ADMIN_EMAIL}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {user && (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-black/[0.08] bg-[#F5F5F7] px-3 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#E2E8F0] dark:border-white/10 dark:bg-[#0F172A] dark:text-white dark:hover:bg-[#334155]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Salir</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar panel"
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#0F172A] transition-colors hover:bg-[#F5F5F7] dark:text-white dark:hover:bg-[#0F172A]"
            >
              <X className="h-5 w-5 stroke-[1.75]" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 pb-safe">
          {!authReady ? (
            <div className="py-16 text-center text-sm text-[#475569] dark:text-[#CACACA]">
              Verificando sesión...
            </div>
          ) : !user ? (
            <div className="mx-auto flex max-w-sm flex-col items-center py-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#EAB308]/35 bg-[#FEF9C3] text-[#A16207] dark:border-[#FDE68A]/20 dark:bg-[#0F172A] dark:text-[#FDE68A]">
                <Lock className="h-6 w-6 stroke-[1.8]" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-lg font-semibold">Inicia sesión como administrador</h3>
              <p className="mt-2 text-sm text-[#475569] dark:text-[#CACACA]">
                Solo el correo autorizado (<span className="font-medium text-[#0F172A] dark:text-white">{ADMIN_EMAIL}</span>) puede administrar productos, precios y pedidos privados.
              </p>

              {authError && (
                <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800 dark:border-rose-400/30 dark:bg-rose-500/15 dark:text-rose-200">
                  {authError}
                </p>
              )}

              <button
                type="button"
                onClick={handleGoogleLogin}
                className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-xl border border-[#EAB308]/35 bg-[#FDE68A] px-5 text-sm font-semibold text-[#0F172A] transition-all hover:bg-[#FCD34D] active:scale-[0.98] dark:border-transparent"
              >
                <ShieldCheck className="h-4.5 w-4.5" aria-hidden="true" />
                <span>Continuar con Google</span>
              </button>
            </div>
          ) : !isAdmin ? (
            <div className="mx-auto flex max-w-md flex-col items-center py-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-400/30 dark:bg-rose-500/15 dark:text-rose-200">
                <Lock className="h-6 w-6 stroke-[1.8]" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-lg font-semibold">Acceso no autorizado</h3>
              <p className="mt-2 text-sm text-[#475569] dark:text-[#CACACA]">
                La cuenta <span className="font-medium text-[#0F172A] dark:text-white">{user.email}</span> no tiene permisos de administración sobre este catálogo ni puede leer pedidos de clientes.
              </p>
              <button
                type="button"
                onClick={handleLogout}
                className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-black/[0.08] bg-[#F5F5F7] px-5 text-sm font-medium text-[#0F172A] hover:bg-[#E2E8F0] dark:border-white/10 dark:bg-[#0F172A] dark:text-white dark:hover:bg-[#334155]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Cambiar de cuenta</span>
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Tabs + Refresh */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-xl bg-[#F5F5F7] p-1 dark:bg-[#0F172A]">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('pedidos');
                      setEditingForm(null);
                    }}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium transition-colors ${
                      activeTab === 'pedidos'
                        ? 'border border-[#EAB308]/35 bg-[#FDE68A] font-semibold text-[#0F172A] dark:border-transparent'
                        : 'text-[#475569] hover:text-[#0F172A] dark:text-[#CACACA] dark:hover:text-white'
                    }`}
                  >
                    <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Pedidos ({orders.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('productos');
                      setEditingForm(null);
                    }}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium transition-colors ${
                      activeTab === 'productos'
                        ? 'border border-[#EAB308]/35 bg-[#FDE68A] font-semibold text-[#0F172A] dark:border-transparent'
                        : 'text-[#475569] hover:text-[#0F172A] dark:text-[#CACACA] dark:hover:text-white'
                    }`}
                  >
                    <Package className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Productos ({products.length})</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void loadAdminData()}
                    disabled={loading}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-black/[0.08] bg-[#F5F5F7] px-3 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#E2E8F0] disabled:opacity-60 dark:border-white/10 dark:bg-[#0F172A] dark:text-white dark:hover:bg-[#334155]"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                    <span>Actualizar</span>
                  </button>
                  {activeTab === 'productos' && !editingForm && (
                    <button
                      type="button"
                      onClick={() =>
                        setEditingForm({
                          ...EMPTY_FORM,
                          sortOrder: String(products.length),
                        })
                      }
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#EAB308]/35 bg-[#FDE68A] px-3.5 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#FCD34D] dark:border-transparent"
                    >
                      <Plus className="h-3.5 w-3.5 stroke-[2.4]" aria-hidden="true" />
                      <span>Nuevo producto</span>
                    </button>
                  )}
                </div>
              </div>

              {feedback && (
                <div
                  role="status"
                  className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
                    feedback.type === 'ok'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-200'
                      : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-400/30 dark:bg-rose-500/15 dark:text-rose-200'
                  }`}
                >
                  {feedback.type === 'ok' && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                  <span>{feedback.message}</span>
                </div>
              )}

              {activeTab === 'productos' ? (
                editingForm ? (
                  <form onSubmit={handleSaveProduct} className="space-y-4 rounded-2xl border border-black/[0.08] bg-[#F5F5F7] p-5 dark:border-white/10 dark:bg-[#0F172A]">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold">
                        {editingForm.isExisting ? `Editar: ${editingForm.title}` : 'Crear producto'}
                      </h3>
                      <button
                        type="button"
                        onClick={() => setEditingForm(null)}
                        className="text-xs font-medium text-[#475569] hover:text-[#0F172A] dark:text-[#CACACA] dark:hover:text-white"
                      >
                        Cancelar
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <label className="block text-xs font-medium">
                        Nombre del producto
                        <input
                          type="text"
                          required
                          maxLength={80}
                          value={editingForm.title}
                          onChange={(e) => setEditingForm({ ...editingForm, title: e.target.value })}
                          className="mt-1.5 h-10 w-full rounded-lg border border-black/[0.12] bg-white px-3 text-sm text-[#0F172A] focus:border-[#EAB308] focus:outline-none dark:border-white/15 dark:bg-[#1E293B] dark:text-white"
                        />
                      </label>

                      <label className="block text-xs font-medium">
                        Precio (USD)
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          max="100000"
                          required
                          value={editingForm.price}
                          onChange={(e) => setEditingForm({ ...editingForm, price: e.target.value })}
                          className="mt-1.5 h-10 w-full rounded-lg border border-black/[0.12] bg-white px-3 text-sm text-[#0F172A] focus:border-[#EAB308] focus:outline-none dark:border-white/15 dark:bg-[#1E293B] dark:text-white"
                        />
                      </label>

                      <label className="block text-xs font-medium">
                        Etiqueta corta (menú)
                        <input
                          type="text"
                          maxLength={32}
                          value={editingForm.navLabel}
                          onChange={(e) => setEditingForm({ ...editingForm, navLabel: e.target.value })}
                          className="mt-1.5 h-10 w-full rounded-lg border border-black/[0.12] bg-white px-3 text-sm text-[#0F172A] focus:border-[#EAB308] focus:outline-none dark:border-white/15 dark:bg-[#1E293B] dark:text-white"
                        />
                      </label>

                      <label className="block text-xs font-medium">
                        Subtítulo corto
                        <input
                          type="text"
                          required
                          maxLength={120}
                          value={editingForm.subtitleMeta}
                          onChange={(e) => setEditingForm({ ...editingForm, subtitleMeta: e.target.value })}
                          className="mt-1.5 h-10 w-full rounded-lg border border-black/[0.12] bg-white px-3 text-sm text-[#0F172A] focus:border-[#EAB308] focus:outline-none dark:border-white/15 dark:bg-[#1E293B] dark:text-white"
                        />
                      </label>

                      <label className="block text-xs font-medium sm:col-span-2">
                        Resumen corto
                        <input
                          type="text"
                          required
                          maxLength={220}
                          value={editingForm.summary}
                          onChange={(e) => setEditingForm({ ...editingForm, summary: e.target.value })}
                          className="mt-1.5 h-10 w-full rounded-lg border border-black/[0.12] bg-white px-3 text-sm text-[#0F172A] focus:border-[#EAB308] focus:outline-none dark:border-white/15 dark:bg-[#1E293B] dark:text-white"
                        />
                      </label>

                      <label className="block text-xs font-medium sm:col-span-2">
                        Descripción completa
                        <textarea
                          rows={3}
                          required
                          maxLength={1000}
                          value={editingForm.description}
                          onChange={(e) => setEditingForm({ ...editingForm, description: e.target.value })}
                          className="mt-1.5 w-full rounded-lg border border-black/[0.12] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#EAB308] focus:outline-none dark:border-white/15 dark:bg-[#1E293B] dark:text-white"
                        />
                      </label>

                      <label className="block text-xs font-medium sm:col-span-2">
                        Imagen (/assets/... o https://...)
                        <input
                          type="text"
                          required
                          maxLength={500}
                          value={editingForm.primaryImage}
                          onChange={(e) => setEditingForm({ ...editingForm, primaryImage: e.target.value })}
                          className="mt-1.5 h-10 w-full rounded-lg border border-black/[0.12] bg-white px-3 text-sm text-[#0F172A] focus:border-[#EAB308] focus:outline-none dark:border-white/15 dark:bg-[#1E293B] dark:text-white"
                        />
                      </label>

                      <label className="block text-xs font-medium">
                        Opciones (separadas por coma)
                        <input
                          type="text"
                          value={editingForm.optionsText}
                          onChange={(e) => setEditingForm({ ...editingForm, optionsText: e.target.value })}
                          className="mt-1.5 h-10 w-full rounded-lg border border-black/[0.12] bg-white px-3 text-sm text-[#0F172A] focus:border-[#EAB308] focus:outline-none dark:border-white/15 dark:bg-[#1E293B] dark:text-white"
                        />
                      </label>

                      <div className="grid grid-cols-2 gap-3">
                        <label className="block text-xs font-medium">
                          Ajuste
                          <select
                            value={editingForm.primaryFit}
                            onChange={(e) =>
                              setEditingForm({
                                ...editingForm,
                                primaryFit: e.target.value === 'cover' ? 'cover' : 'contain',
                              })
                            }
                            className="mt-1.5 h-10 w-full rounded-lg border border-black/[0.12] bg-white px-3 text-sm text-[#0F172A] dark:border-white/15 dark:bg-[#1E293B] dark:text-white"
                          >
                            <option value="contain">Contain</option>
                            <option value="cover">Cover</option>
                          </select>
                        </label>
                        <label className="block text-xs font-medium">
                          Orden
                          <input
                            type="number"
                            min="0"
                            max="1000"
                            value={editingForm.sortOrder}
                            onChange={(e) => setEditingForm({ ...editingForm, sortOrder: e.target.value })}
                            className="mt-1.5 h-10 w-full rounded-lg border border-black/[0.12] bg-white px-3 text-sm text-[#0F172A] dark:border-white/15 dark:bg-[#1E293B] dark:text-white"
                          />
                        </label>
                      </div>

                      <label className="block text-xs font-medium sm:col-span-2">
                        Características (una por línea)
                        <textarea
                          rows={3}
                          value={editingForm.checklistText}
                          onChange={(e) => setEditingForm({ ...editingForm, checklistText: e.target.value })}
                          className="mt-1.5 w-full rounded-lg border border-black/[0.12] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#EAB308] focus:outline-none dark:border-white/15 dark:bg-[#1E293B] dark:text-white"
                        />
                      </label>

                      <label className="flex items-center gap-2 text-xs font-medium sm:col-span-2">
                        <input
                          type="checkbox"
                          checked={editingForm.active}
                          onChange={(e) => setEditingForm({ ...editingForm, active: e.target.checked })}
                          className="h-4 w-4 accent-[#EAB308]"
                        />
                        <span>Visible en el catálogo público</span>
                      </label>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setEditingForm(null)}
                        className="min-h-[40px] rounded-xl border border-black/[0.08] bg-white px-4 text-xs font-medium text-[#0F172A] hover:bg-[#E2E8F0] dark:border-white/10 dark:bg-[#1E293B] dark:text-white dark:hover:bg-[#334155]"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="min-h-[40px] rounded-xl border border-[#EAB308]/35 bg-[#FDE68A] px-5 text-xs font-semibold text-[#0F172A] hover:bg-[#FCD34D] disabled:opacity-60 dark:border-transparent"
                      >
                        {submitting ? 'Guardando...' : 'Guardar cambios'}
                      </button>
                    </div>
                  </form>
                ) : products.length === 0 ? (
                  <div className="flex flex-col items-center rounded-2xl border border-dashed border-black/15 px-6 py-12 text-center dark:border-white/15">
                    <Database className="h-7 w-7 text-[#475569] dark:text-[#CACACA]" aria-hidden="true" />
                    <p className="mt-3 text-sm font-medium">Aún no hay productos guardados en la base de datos</p>
                    <p className="mt-1 max-w-sm text-xs text-[#475569] dark:text-[#CACACA]">
                      Puedes importar los 5 productos actuales del catálogo con un clic para empezar a editar precios y detalles desde aquí.
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleSeedInitial()}
                      disabled={submitting || loading}
                      className="mt-5 inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#EAB308]/35 bg-[#FDE68A] px-4 text-xs font-semibold text-[#0F172A] hover:bg-[#FCD34D] disabled:opacity-60 dark:border-transparent"
                    >
                      <Database className="h-4 w-4" aria-hidden="true" />
                      <span>{submitting ? 'Cargando...' : 'Cargar 5 productos base'}</span>
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-black/[0.07] rounded-2xl border border-black/[0.08] bg-[#F5F5F7]/60 dark:divide-white/10 dark:border-white/10 dark:bg-[#0F172A]/60">
                    {products.map((product) => (
                      <div key={product.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-semibold">{product.title}</p>
                            {!product.active && (
                              <span className="rounded bg-black/10 px-1.5 py-0.5 text-[10px] font-medium text-[#475569] dark:bg-white/10 dark:text-[#CACACA]">
                                Oculto
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-[#475569] tabular-nums dark:text-[#CACACA]">
                            {formatPrice(product.price)} · {product.subtitleMeta}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingForm(productToForm(product))}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-black/[0.08] bg-white px-3 text-xs font-medium text-[#0F172A] hover:bg-[#E2E8F0] dark:border-white/10 dark:bg-[#1E293B] dark:text-white dark:hover:bg-[#334155]"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Editar</span>
                          </button>

                          {confirmDeleteId === product.id ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={submitting}
                                onClick={() => void handleConfirmDelete(product.id)}
                                className="inline-flex min-h-[36px] items-center rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-700"
                              >
                                Confirmar
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="inline-flex min-h-[36px] items-center rounded-lg border border-black/[0.08] bg-white px-2.5 text-xs dark:border-white/10 dark:bg-[#1E293B]"
                              >
                                No
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(product.id)}
                              aria-label={`Eliminar ${product.title}`}
                              className="flex h-9 w-9 items-center justify-center rounded-lg border border-black/[0.08] bg-white text-rose-700 hover:bg-rose-50 dark:border-white/10 dark:bg-[#1E293B] dark:text-rose-300 dark:hover:bg-rose-500/20"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : (
                <div className="space-y-4">
                  {/* Compact summary counters */}
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    <div className="rounded-xl border border-black/[0.08] bg-[#F5F5F7]/70 px-3.5 py-2.5 dark:border-white/10 dark:bg-[#0F172A]/70">
                      <p className="text-[11px] text-[#475569] dark:text-[#CACACA]">Total</p>
                      <p className="mt-0.5 text-lg font-semibold tabular-nums">{orders.length}</p>
                    </div>
                    <div className="rounded-xl border border-[#EAB308]/30 bg-[#FEF9C3]/60 px-3.5 py-2.5 dark:border-[#FDE68A]/25 dark:bg-[#FDE68A]/10">
                      <p className="text-[11px] text-[#854D0E] dark:text-[#FDE68A]">Pendientes</p>
                      <p className="mt-0.5 text-lg font-semibold text-[#854D0E] tabular-nums dark:text-[#FDE68A]">
                        {pendingCount}
                      </p>
                    </div>
                    <div className="rounded-xl border border-sky-200 bg-sky-50/70 px-3.5 py-2.5 dark:border-sky-400/25 dark:bg-sky-500/10">
                      <p className="text-[11px] text-sky-800 dark:text-sky-200">Confirmados</p>
                      <p className="mt-0.5 text-lg font-semibold text-sky-800 tabular-nums dark:text-sky-200">
                        {confirmedCount}
                      </p>
                    </div>
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 dark:border-emerald-400/25 dark:bg-emerald-500/10">
                      <p className="text-[11px] text-emerald-800 dark:text-emerald-200">Entregados</p>
                      <p className="mt-0.5 text-lg font-semibold text-emerald-800 tabular-nums dark:text-emerald-200">
                        {deliveredCount}
                      </p>
                    </div>
                  </div>

                  {/* Status filter pills */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {(['todos', ...ORDER_STATUSES] as const).map((filter) => {
                      const active = orderStatusFilter === filter;
                      return (
                        <button
                          key={filter}
                          type="button"
                          onClick={() => setOrderStatusFilter(filter)}
                          className={`min-h-[34px] rounded-lg px-3 text-xs whitespace-nowrap transition-colors ${
                            active
                              ? 'border border-[#EAB308]/35 bg-[#FDE68A] font-semibold text-[#0F172A] dark:border-transparent'
                              : 'border border-black/[0.08] bg-[#F5F5F7] font-medium text-[#475569] hover:text-[#0F172A] dark:border-white/10 dark:bg-[#0F172A] dark:text-[#CACACA] dark:hover:text-white'
                          }`}
                        >
                          {filter === 'todos' ? 'Todos' : STATUS_LABELS[filter]}
                        </button>
                      );
                    })}
                  </div>

                  {loading ? (
                    <div className="rounded-2xl border border-dashed border-black/15 px-6 py-12 text-center text-sm text-[#475569] dark:border-white/15 dark:text-[#CACACA]">
                      Cargando pedidos...
                    </div>
                  ) : filteredOrders.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-black/15 px-6 py-12 text-center text-sm text-[#475569] dark:border-white/15 dark:text-[#CACACA]">
                      {orders.length === 0
                        ? 'Aún no hay pedidos registrados.'
                        : 'No hay pedidos en este estado.'}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredOrders.map((order) => {
                        const waUrl = buildCustomerWhatsAppUrl(order);
                        return (
                          <div
                            key={order.id}
                            className="rounded-2xl border border-black/[0.08] bg-[#F5F5F7]/70 p-4 dark:border-white/10 dark:bg-[#0F172A]/70"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="text-sm font-semibold">{order.customerName}</p>
                                  <span className="rounded bg-black/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-[#475569] dark:bg-white/10 dark:text-[#CACACA]">
                                    #{order.id.slice(0, 6)}
                                  </span>
                                </div>
                                <p className="mt-0.5 text-[11px] text-[#475569] dark:text-[#CACACA]">
                                  {formatOrderDate(order.createdAtMs)}
                                </p>
                                <p className="mt-1.5 text-xs text-[#475569] dark:text-[#CACACA]">
                                  {order.customerEmail} · {order.customerPhone}
                                </p>
                                <p className="mt-1 text-xs text-[#475569] dark:text-[#CACACA]">
                                  Entrega: {order.customerAddress}
                                </p>
                                {order.notes && (
                                  <p className="mt-1 text-xs italic text-[#475569] dark:text-[#CACACA]">
                                    Nota: {order.notes}
                                  </p>
                                )}
                              </div>

                              <div className="flex flex-col items-end gap-2">
                                <span className="text-base font-semibold tabular-nums">
                                  {formatPrice(order.totalAmount)}
                                </span>
                                <select
                                  aria-label={`Estado del pedido de ${order.customerName}`}
                                  value={order.status}
                                  onChange={(e) => void handleStatusChange(order.id, e.target.value as OrderStatus)}
                                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${STATUS_STYLES[order.status]}`}
                                >
                                  {ORDER_STATUSES.map((status) => (
                                    <option key={status} value={status} className="bg-white text-[#0F172A]">
                                      {STATUS_LABELS[status]}
                                    </option>
                                  ))}
                                </select>

                                <div className="flex items-center gap-1.5">
                                  {waUrl && (
                                    <a
                                      href={waUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg bg-[#15803D] px-2.5 text-[11px] font-medium text-white transition-colors hover:bg-[#166534]"
                                    >
                                      <WhatsAppIcon className="h-3.5 w-3.5" />
                                      <span>Responder</span>
                                    </a>
                                  )}

                                  {confirmDeleteOrderId === order.id ? (
                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        disabled={submitting}
                                        onClick={() => void handleConfirmDeleteOrder(order.id)}
                                        className="inline-flex min-h-[32px] items-center rounded-lg bg-rose-600 px-2.5 text-[11px] font-semibold text-white hover:bg-rose-700"
                                      >
                                        Borrar
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteOrderId(null)}
                                        className="inline-flex min-h-[32px] items-center rounded-lg border border-black/[0.08] bg-white px-2 text-[11px] dark:border-white/10 dark:bg-[#1E293B]"
                                      >
                                        No
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteOrderId(order.id)}
                                      aria-label={`Eliminar pedido de ${order.customerName}`}
                                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-black/[0.08] bg-white text-rose-700 hover:bg-rose-50 dark:border-white/10 dark:bg-[#1E293B] dark:text-rose-300 dark:hover:bg-rose-500/20"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>

                            <ul className="mt-3 space-y-1 border-t border-black/[0.07] pt-2.5 text-xs text-[#475569] dark:border-white/10 dark:text-[#CACACA]">
                              {order.items.map((item, idx) => (
                                <li key={`${order.id}-${idx}`} className="flex justify-between">
                                  <span>
                                    {item.quantity} × {item.title} ({item.optionLabel})
                                  </span>
                                  <span className="tabular-nums">{formatPrice(item.price * item.quantity)}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
