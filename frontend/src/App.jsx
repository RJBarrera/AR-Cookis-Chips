import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CalendarDays,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Cookie,
  CreditCard,
  Heart,
  Home,
  Instagram,
  LayoutDashboard,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  Minus,
  Package,
  Pencil,
  Plus,
  Receipt,
  Search,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Truck,
  Users,
  Wallet,
  X,
} from "lucide-react";

const TZ = "America/Mazatlan";
const INSTAGRAM_URL = "https://www.instagram.com/arcookieschip/";
const money = (cents = 0) =>
  new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 2,
  }).format(cents / 100);
const today = () => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (type) => parts.find((p) => p.type === type).value;
  return `${get("year")}-${get("month")}-${get("day")}`;
};
const humanDate = (s, opts = { day: "numeric", month: "long" }) => {
  if (!s) return "—";
  const [y, m, d] = s.split("-").map(Number);
  return new Intl.DateTimeFormat("es-MX", opts).format(
    new Date(y, m - 1, d, 12),
  );
};
const orderItemName = (item) =>
  item.name + (item.extras?.length ? ` (${item.extras.map((extra) => extra.name).join(", ")})` : "");
const unitPrice = (product, extras) =>
  product.price_cents + extras.reduce(
    (total, id) => total + product.extra_options.find((option) => option.id === id).price_cents,
    0,
  );
const cartTotal = (products, cart) =>
  products.reduce(
    (total, product) => total + (cart[product.id] || []).reduce(
      (sum, extras) => sum + unitPrice(product, extras),
      0,
    ),
    0,
  );
const cartItems = (cart) =>
  Object.entries(cart)
    .filter(([, units]) => units.length > 0)
    .map(([id, units]) => ({
      product_id: Number(id),
      quantity: units.length,
      extra_choices: units,
    }));
function changeCartQuantity(setCart, id, delta) {
  setCart((old) => {
    const units = old[id] || [];
    if ((delta > 0 && units.length >= 100) || (delta < 0 && units.length === 0)) return old;
    return { ...old, [id]: delta > 0 ? [...units, []] : units.slice(0, -1) };
  });
}
const whatsappOrderUrl = (order, ready = false) => {
  const digits = order.customer_phone.replace(/\D/g, "");
  const phone =
    digits.length === 10
      ? `52${digits}`
      : digits;
  const items = order.items
    .map((item) => `• ${item.quantity}× ${orderItemName(item)}`)
    .join("\n");
  const message = (ready ? [
    `¡Hola, ${order.customer_name}! 🌷`,
    "",
    "¡Tenemos una noticia muy dulce! 🍪💕",
    `Tu pedido *${order.code}* de *AR cookies chip* ya está listo para entregar. ✨`,
    "",
    "🎀 *Detalles de entrega*",
    `📅 Fecha: ${humanDate(order.requested_date)}`,
    `📍 Lugar: ${order.delivery_place || "Por acordar"}`,
    "",
    "Si tienes alguna pregunta sobre la entrega, escríbenos por aquí 💌",
    "",
    "¡Gracias por apoyar este dulce sueño! 🫶",
    "_Horneadas con amor_ ♡",
  ] : [
    `¡Hola, ${order.customer_name}! 🌷`,
    "",
    "Gracias por elegir *AR cookies chip* 🍪💕",
    "Recibimos tu pedido y queremos asegurarnos de que todo esté perfecto para ti.",
    "",
    "✨ *Tu pedido*",
    `Folio: *${order.code}*`,
    items,
    "",
    "🎀 *Detalles de entrega*",
    `📅 Fecha: ${humanDate(order.requested_date)}`,
    `📍 Lugar: ${order.delivery_place || "Por acordar"}`,
    `💰 Total: *${money(order.total_cents)}*`,
    "",
    "¿Nos confirmas si todos los datos son correctos? Si necesitas cambiar algo, cuéntanos por aquí 💌",
    "",
    "¡Gracias por apoyar este dulce sueño! 🫶",
    "_Horneadas con amor_ ♡",
  ]).join("\n");
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
};
const statuses = {
  pending: "Por confirmar",
  confirmed: "Confirmado",
  preparing: "Preparando",
  ready: "Listo para entregar",
  delivered: "Entregado",
  canceled: "Cancelado",
};
const sources = {
  catalogo: "Catálogo",
  instagram: "Instagram",
  escuela: "Escuela",
  otro: "Otro",
};
const expenseCategories = {
  insumos: "Ingredientes",
  empaque: "Empaques",
  transporte: "Transporte",
  equipo: "Equipo / inversión",
  otros: "Otros",
};
const blankOrder = {
  customer_name: "",
  customer_phone: "",
  requested_date: today(),
  delivery_place: "Escuela",
  notes: "",
  source: "instagram",
};

async function api(endpoint, { method = "GET", data } = {}) {
  let res;
  try {
    res = await fetch("/api" + endpoint, {
      method,
      credentials: "same-origin",
      headers: data !== undefined ? { "Content-Type": "application/json" } : {},
      body: data !== undefined ? JSON.stringify(data) : undefined,
    });
  } catch {
    throw new Error("No se pudo conectar al servidor. Revisa tu conexión.");
  }
  if (res.status === 204) return null;
  const result = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof result.detail === "string"
        ? result.detail
        : Array.isArray(result.detail)
          ? result.detail.map((e) => e.msg).join(" · ")
          : "No se pudo completar la operación.";
    throw new Error(message);
  }
  return result;
}

function Brand({ small = false }) {
  return (
    <div className={"brand " + (small ? "brand-small" : "")}>
      <span className="brand-mark">
        <img src="/logo-instagram.png" alt="" />
      </span>
      <span className="brand-words">
        <strong>
          AR <em>cookies</em> chip
        </strong>
        <small>HORNEADAS CON AMOR</small>
      </span>
    </div>
  );
}
function Pill({ children, tone = "lilac" }) {
  return <span className={"pill pill-" + tone}>{children}</span>;
}
function Status({ value }) {
  const tones = {
    pending: "peach",
    confirmed: "lilac",
    preparing: "peach",
    ready: "mint",
    delivered: "mint",
    canceled: "gray",
  };
  return <Pill tone={tones[value] || "gray"}>{statuses[value] || value}</Pill>;
}
function Empty({ icon: Icon = Package, title, subtitle }) {
  return (
    <div className="empty">
      <span>
        <Icon size={28} />
      </span>
      <h3>{title}</h3>
      <p>{subtitle}</p>
    </div>
  );
}
function Modal({ title, onClose, children, wide = false, className = "" }) {
  useEffect(() => {
    const key = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);
  useEffect(() => {
    const scrollY = window.scrollY;
    const body = document.body;
    const previous = {
      position: body.style.position,
      top: body.style.top,
      width: body.style.width,
    };
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";
    return () => {
      Object.assign(body.style, previous);
      const scrollBehavior = document.documentElement.style.scrollBehavior;
      document.documentElement.style.scrollBehavior = "auto";
      window.scrollTo(window.scrollX, scrollY);
      document.documentElement.style.scrollBehavior = scrollBehavior;
    };
  }, []);
  return (
    <div
      className={"modal-backdrop " + className}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={"modal " + (wide ? "modal-wide" : "")}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="modal-top">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Cerrar">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
function Btn({ children, variant = "primary", icon: Icon, ...props }) {
  return (
    <button className={"btn btn-" + variant} {...props}>
      {Icon && <Icon size={18} />} {children}
    </button>
  );
}
function Input({ label, fieldClassName = "", ...props }) {
  return (
    <label className={"field " + fieldClassName}>
      <span>{label}</span>
      <input {...props} />
    </label>
  );
}
function dateFromISO(value) {
  const [year, month, day] = value.split("-").map(Number);
  const result = new Date(0);
  result.setFullYear(year, month - 1, day);
  result.setHours(12, 0, 0, 0);
  return result;
}
function dateToISO(date) {
  return [
    String(date.getFullYear()).padStart(4, "0"),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
function useDialogFocus(open, setOpen, triggerRef, dialogRef, initialSelector) {
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      dialogRef.current?.querySelector(initialSelector)?.focus();
    });
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
      } else if (event.key === "Tab") {
        const controls = Array.from(dialogRef.current?.querySelectorAll('button:not(:disabled):not([tabindex="-1"]), input:not(:disabled):not([tabindex="-1"])') || []);
        if (!controls.length) return;
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (!dialogRef.current?.contains(document.activeElement) || document.activeElement.disabled) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        } else if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", handleKeyDown, true);
      triggerRef.current?.focus();
    };
  }, [open, setOpen, triggerRef, dialogRef, initialSelector]);
}
function DatePicker({ label, value, onChange, min, required = false, fieldClassName = "", compact = false }) {
  const [open, setOpen] = useState(false);
  const [focusedDate, setFocusedDate] = useState(value || today());
  const [visibleMonth, setVisibleMonth] = useState((value || today()).slice(0, 7));
  const triggerRef = useRef(null);
  const dialogRef = useRef(null);
  const helpId = useId();
  useDialogFocus(open, setOpen, triggerRef, dialogRef, '[tabindex="0"][data-date]');

  function showCalendar() {
    const initial = value && (!min || value >= min) ? value : min || today();
    setFocusedDate(initial);
    setVisibleMonth(initial.slice(0, 7));
    setOpen(true);
  }

  const [year, month] = visibleMonth.split("-").map(Number);
  const firstDay = dateFromISO(`${visibleMonth}-01`);
  const offset = (firstDay.getDay() + 6) % 7;
  const lastDay = new Date(firstDay);
  lastDay.setMonth(lastDay.getMonth() + 1, 0);
  const daysInMonth = lastDay.getDate();
  const monthLabel = new Intl.DateTimeFormat("es-MX", { month: "long", year: "numeric" }).format(firstDay);
  const fullDate = (date) => new Intl.DateTimeFormat("es-MX", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  }).format(date);
  const monthStart = (step) => {
    const next = new Date(firstDay);
    next.setMonth(next.getMonth() + step, 1);
    return dateToISO(next).slice(0, 7);
  };
  const previousMonth = year === 1 && month === 1 ? null : monthStart(-1);
  const nextMonth = year === 9999 && month === 12 ? null : monthStart(1);
  const moveMonth = (next) => {
    setVisibleMonth(next);
    setFocusedDate(min && next === min.slice(0, 7) ? min : `${next}-01`);
  };
  const moveYear = (step) => {
    const next = new Date(firstDay);
    next.setFullYear(year + step);
    const nextMonth = dateToISO(next).slice(0, 7);
    moveMonth(min && nextMonth < min.slice(0, 7) ? min.slice(0, 7) : nextMonth);
  };
  const moveDay = (event, day) => {
    const shifts = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (!(event.key in shifts)) return;
    event.preventDefault();
    const next = dateFromISO(day);
    next.setDate(next.getDate() + shifts[event.key]);
    if (next.getFullYear() < 1 || next.getFullYear() > 9999) return;
    const nextDate = dateToISO(next);
    if (min && nextDate < min) return;
    setFocusedDate(nextDate);
    setVisibleMonth(nextDate.slice(0, 7));
    requestAnimationFrame(() => dialogRef.current?.querySelector(`[data-date="${nextDate}"]`)?.focus());
  };
  const selectDate = (date) => {
    onChange(date);
    setOpen(false);
  };

  return (
    <div className={compact ? "date-picker-compact" : `field date-picker-field ${fieldClassName}`}>
      {!compact && <span>{label}</span>}
      <div className="date-picker-input">
        {required && (
          <input
            className="date-validation"
            type="date"
            value={value}
            min={min}
            required
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => onChange(event.target.value)}
            onInvalid={showCalendar}
          />
        )}
        <button
          ref={triggerRef}
          type="button"
          className={compact ? "date-picker-trigger date-picker-trigger-compact" : "date-picker-trigger"}
          aria-label={`${label}: ${value ? fullDate(dateFromISO(value)) : "seleccionar fecha"}${required ? ", obligatorio" : ""}`}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={showCalendar}
        >
          <CalendarDays size={18} aria-hidden="true" />
          <span>{value ? humanDate(value, { day: "numeric", month: "long", year: "numeric" }) : "Seleccionar fecha"}</span>
          <ChevronDown size={16} aria-hidden="true" />
        </button>
      </div>
      {open && createPortal(
        <div className="calendar-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}>
          <div ref={dialogRef} className="calendar-dialog" role="dialog" aria-modal="true" aria-label={`Seleccionar ${label.toLowerCase()}`} aria-describedby={helpId}>
            <p id={helpId} className="calendar-screen-reader">Usa las flechas del teclado para cambiar de día y Escape para cerrar el calendario.</p>
            <div className="calendar-heading">
              <div>
                <span className="calendar-eyebrow">ELIGE UNA FECHA</span>
                <h2>{label}</h2>
              </div>
              <button type="button" className="calendar-close" aria-label="Cerrar calendario" onClick={() => setOpen(false)}><X size={19} /></button>
            </div>
            <div className="calendar-month">
              <button type="button" aria-label="Año anterior" disabled={year === 1 || Boolean(min && visibleMonth <= min.slice(0, 7))} onClick={() => moveYear(-1)}>«</button>
              <button type="button" aria-label="Mes anterior" disabled={!previousMonth || Boolean(min && previousMonth < min.slice(0, 7))} onClick={() => moveMonth(previousMonth)}><ChevronLeft size={18} /></button>
              <strong aria-live="polite">{monthLabel}</strong>
              <button type="button" aria-label="Mes siguiente" disabled={!nextMonth} onClick={() => moveMonth(nextMonth)}><ChevronRight size={18} /></button>
              <button type="button" aria-label="Año siguiente" disabled={year === 9999} onClick={() => moveYear(1)}>»</button>
            </div>
            <div className="calendar-weekdays" aria-hidden="true">
              {["L", "M", "M", "J", "V", "S", "D"].map((day, index) => <span key={index}>{day}</span>)}
            </div>
            <div className="calendar-days">
              {Array.from({ length: offset }, (_, index) => <span key={`empty-${index}`} />)}
              {Array.from({ length: daysInMonth }, (_, index) => {
                const day = `${visibleMonth}-${String(index + 1).padStart(2, "0")}`;
                return (
                  <button
                    key={day}
                    type="button"
                    data-date={day}
                    tabIndex={day === focusedDate ? 0 : -1}
                    disabled={Boolean(min && day < min)}
                    aria-label={fullDate(dateFromISO(day))}
                    aria-pressed={day === value}
                    aria-current={day === today() ? "date" : undefined}
                    className={`${day === value ? "selected" : ""} ${day === today() ? "today" : ""}`}
                    onKeyDown={(event) => moveDay(event, day)}
                    onClick={() => selectDate(day)}
                  >{index + 1}</button>
                );
              })}
            </div>
            <div className="calendar-footer">
              <button type="button" disabled={Boolean(min && today() < min)} onClick={() => selectDate(today())}>Hoy</button>
              <button type="button" onClick={() => setOpen(false)}>Cancelar</button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
function ProductPicture({ product, className = "" }) {
  return product.image_url ? (
    <img className={className} src={product.image_url} alt={`Foto de ${product.name}`} loading="lazy" decoding="async" />
  ) : (
    <span className={className}>{product.emoji || "🍪"}</span>
  );
}
function ExtraIngredients({ product, units, setCart, className, children, initialExtras = [], disabled = false }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState([]);
  const triggerRef = useRef(null);
  const dialogRef = useRef(null);
  const titleId = useId();
  useDialogFocus(open, setOpen, triggerRef, dialogRef, ".calendar-close");

  const summary = product.extra_options.flatMap((extra) => {
    const count = units.filter((selected) => selected.includes(extra.id)).length;
    return count ? [`${extra.name} ×${count}`] : [];
  }).join(" · ");

  function showExtras() {
    setDraft(units.length ? units.map((selected) => [...selected]) : [[...initialExtras]]);
    setOpen(true);
  }
  function toggleExtra(index, id, checked) {
    setDraft((current) => current.map((selected, unitIndex) =>
      unitIndex !== index ? selected : checked
        ? [...selected, id]
        : selected.filter((extra) => extra !== id),
    ));
  }
  function save() {
    setCart((current) => ({ ...current, [product.id]: draft }));
    setOpen(false);
  }
  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={className}
        aria-label={`Elegir ingredientes extras para ${product.name}${summary ? `, ${summary}` : ""}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        disabled={disabled}
        onClick={showExtras}
      >
        {children}
        <span className="product-extra-summary">{summary || "Elegir extras"}</span>
      </button>
      {open && createPortal(
        <div className="calendar-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}>
          <div ref={dialogRef} className="calendar-dialog extras-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}>
            <div className="calendar-heading">
              <div>
                <span className="calendar-eyebrow">PERSONALIZA TU PEDIDO</span>
                <h2 id={titleId}>{product.name}</h2>
              </div>
              <button type="button" className="calendar-close" aria-label="Cerrar ingredientes extras" onClick={() => setOpen(false)}><X size={19} /></button>
            </div>
            <p className="extras-dialog-intro">Elige ingredientes extras para cada unidad. Puedes combinar ambos.</p>
            <div className="extras-dialog-list">
              {draft.map((selected, index) => (
                <fieldset className="extras-selector" key={index}>
                  <legend>Unidad {index + 1} · {money(unitPrice(product, selected))}</legend>
                  <div className="extras-options">
                    {product.extra_options.map((extra) => (
                      <label className="extras-option" key={extra.id}>
                        <input
                          type="checkbox"
                          checked={selected.includes(extra.id)}
                          onChange={(event) => toggleExtra(index, extra.id, event.target.checked)}
                        />
                        <span>{extra.name} <strong>+{money(extra.price_cents)}</strong></span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>
            <div className="extras-dialog-footer">
              <div className="extras-dialog-total">
                <span>Total del producto</span>
                <strong>{money(draft.reduce((total, selected) => total + unitPrice(product, selected), 0))}</strong>
              </div>
              <div className="extras-dialog-actions">
                <button type="button" className="btn btn-outline" onClick={() => setOpen(false)}>Cancelar</button>
                <button type="button" className="btn btn-primary" onClick={save}>
                  {units.length ? "Guardar extras" : "Agregar producto"}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
function productionProduct(products, item, index) {
  return products.find((product) => product.id === item.product_id) ||
    { name: item.name, emoji: index % 3 === 1 ? "🍫" : "🍪" };
}

async function prepareProductImage(file) {
  if ((file.type && !file.type.startsWith("image/")) || file.size > 20 * 1024 * 1024) {
    throw new Error("Selecciona una imagen de máximo 20 MB.");
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error("No se pudo abrir la imagen. Prueba con otra foto."));
      image.src = url;
    });
    if (!image.naturalWidth || !image.naturalHeight) {
      throw new Error("La imagen no tiene dimensiones válidas.");
    }
    let scale = Math.min(1, 800 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) throw new Error("No se pudo preparar la imagen en este dispositivo.");
    for (let attempt = 0; attempt < 4; attempt++) {
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.82, 0.7, 0.55]) {
        const encoded = canvas.toDataURL("image/jpeg", quality);
        const prefix = "data:image/jpeg;base64,";
        if (!encoded.startsWith(prefix)) throw new Error("Este dispositivo no puede guardar la imagen en JPEG.");
        const data = encoded.slice(prefix.length);
        if (data.length <= 400000) return data;
      }
      scale *= 0.75;
    }
    throw new Error("No se pudo reducir la imagen. Prueba con otra foto.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
function Select({ label, children, ...props }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select {...props}>{children}</select>
    </label>
  );
}
function PageTitle({ eyebrow, title, desc, action }) {
  return (
    <div className="page-title">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        {desc && <p>{desc}</p>}
      </div>
      {action && <div className="page-title-action">{action}</div>}
    </div>
  );
}

function CookieArt({ emoji = "🍪", image, large = false }) {
  return (
    <div className={"cookie-art " + (large ? "cookie-art-large" : "")}>
      {image ? <img src={image} alt="Galleta combinada con chispas y chocolates" /> : <span>{emoji}</span>}
      <i className="sparkle a">✦</i>
      <i className="sparkle b">✷</i>
      <i className="sparkle c">✧</i>
    </div>
  );
}

function Shop({ products, onToast }) {
  const [cart, setCart] = useState({});
  const [filter, setFilter] = useState("Todos");
  const [checkout, setCheckout] = useState(false);
  const [form, setForm] = useState({
    ...blankOrder,
    source: "catalogo",
    delivery_place: "Por acordar",
  });
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const categories = ["Todos", ...new Set(products.map((p) => p.category))];
  const visible =
    filter === "Todos"
      ? products
      : products.filter((p) => p.category === filter);
  const qty = Object.values(cart).reduce((sum, units) => sum + units.length, 0);
  const total = cartTotal(products, cart);
  const change = (id, delta) => changeCartQuantity(setCart, id, delta);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const result = await api("/public/orders", {
        method: "POST",
        data: {
          ...form,
          items: cartItems(cart),
        },
      });
      setReceipt(result);
      setCheckout(false);
      setCart({});
    } catch (err) {
      onToast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="shop-wrap">
      <header className="shop-nav">
        <Brand />
        <nav>
          <a href="#menu">Menú</a>
          <a href="#como-pedir">Cómo pedir</a>
        </nav>
        <div className="shop-tools">
          <a
            className="shop-instagram"
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Visitar Instagram de AR cookies chip"
          >
            <Instagram size={20} />
          </a>
          <button
            className="cart-toggle"
            onClick={() => qty && setCheckout(true)}
            aria-label="Ver pedido"
          >
            <ShoppingBag size={20} />
            {qty > 0 && <b>{qty}</b>}
          </button>
        </div>
      </header>
      <main>
        <section className="shop-hero">
          <div className="hero-copy">
            <Pill tone="pink">✦ Hecho en casa, con mucho cariño</Pill>
            <h1>
              Un antojito
              <br />
              <em>más dulce</em>
              <br />
              para tu día.
            </h1>
            <p>
              Galletitas deliciosas, recién preparadas para ti. Elige tus
              favoritas y haz tu pedido en unos clics.
            </p>
            <a className="btn btn-primary hero-btn" href="#menu">
              Explorar delicias <ArrowRight size={19} />
            </a>
            <div className="hero-note">
              <span>♡</span> Cada galletita tiene una historia bonita
            </div>
          </div>
          <div className="hero-art">
            <div className="hero-art-bg"></div>
            <div className="hero-floating floating-top">
              horneadas
              <br />
              <strong>con amor ♡</strong>
            </div>
            <CookieArt image="/combinada.png" large />
            <div className="hero-floating floating-bottom">
              100% hecho en casa ✨
            </div>
          </div>
        </section>
        <section className="shop-section" id="menu">
          <div className="shop-section-head">
            <span className="eyebrow">NUESTRO RINCONCITO DULCE</span>
            <h2>
              Delicias para enamorarte <span>♡</span>
            </h2>
            <p>Escoge tus favoritos, aquí todo está hecho con amor.</p>
          </div>
          <div className="category-strip">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setFilter(c)}
                className={"category-chip " + (filter === c ? "active" : "")}
              >
                {c}
              </button>
            ))}
          </div>
          {visible.length ? (
            <div className="shop-grid">
              {visible.map((p, i) => (
                <article className="product-card" key={p.id}>
                  <div className={"product-visual product-visual-" + (i % 4) + (p.image_url ? " has-photo" : "")}>
                    <ProductPicture product={p} className={p.image_url ? "product-photo" : "product-emoji"} />
                    <span className="mini-star">✳</span>
                  </div>
                  <div className="product-info">
                    <div className="product-category">{p.category}</div>
                    <h3>{p.name}</h3>
                    <p>
                      {p.description ||
                        "Una delicia hecha especialmente para ti."}
                    </p>
                    <div className="product-bottom">
                      <strong>{money(p.price_cents)}</strong>
                      <div className="mini-stepper">
                        {cart[p.id]?.length > 0 && (
                          <>
                            <button
                              onClick={() => change(p.id, -1)}
                              aria-label={"Quitar " + p.name}
                            >
                              <Minus size={15} />
                            </button>
                            <b>{cart[p.id].length}</b>
                          </>
                        )}
                        <button
                          className="add-product"
                          onClick={() => change(p.id, 1)}
                          aria-label={"Agregar " + p.name}
                        >
                          <Plus size={18} />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <Empty
              icon={Cookie}
              title="Muy pronto nuevas delicias"
              subtitle="Estamos preparando más cositas bonitas para ti."
            />
          )}
        </section>
        <section className="how-section" id="como-pedir">
          <div className="how-intro">
            <span className="eyebrow">ASÍ DE FÁCIL</span>
            <h2>
              Un poquito de dulzura
              <br />
              en <em>3 pasitos</em>
            </h2>
          </div>
          <div className="how-steps">
            <div>
              <span>01</span>
              <strong>Elige</strong>
              <small>Agrega al pedido tus productos favoritos.</small>
            </div>
            <div>
              <span>02</span>
              <strong>Encarga</strong>
              <small>Cuéntanos cuándo y dónde los necesitas.</small>
            </div>
            <div>
              <span>03</span>
              <strong>Disfruta</strong>
              <small>Confirmaremos tu pedido antes de prepararlo.</small>
            </div>
          </div>
        </section>
      </main>
      <footer className="shop-footer">
        <Brand small />
        <span>Un emprendimiento hecho con mucho amor ♡</span>
        <a
          className="shop-footer-instagram"
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Instagram size={18} /> @arcookieschip
        </a>
      </footer>
      {qty > 0 && (
        <div className="cart-bar">
          <div>
            <span>
              {qty} {qty === 1 ? "delicia" : "delicias"} en tu pedido
            </span>
            <strong>{money(total)}</strong>
          </div>
          <Btn onClick={() => setCheckout(true)} icon={ShoppingBag}>
            Hacer pedido
          </Btn>
        </div>
      )}
      {checkout && (
        <Modal
          title="Tu pedido dulce ♡"
          className="checkout-backdrop"
          onClose={() => setCheckout(false)}
        >
          <form onSubmit={submit} className="modal-content">
            <div className="cart-items">
              {products
                .filter((p) => cart[p.id]?.length > 0)
                .map((p) => (
                  <div className="cart-item" key={p.id}>
                    <div className="cart-line">
                      <ExtraIngredients product={p} units={cart[p.id]} setCart={setCart} className="product-extra-trigger">
                        <span className="cart-line-emoji"><ProductPicture product={p} /></span>
                        <span className="product-extra-info">
                          <strong>{p.name}</strong>
                          <small>{cart[p.id].length} × {money(p.price_cents)} base</small>
                        </span>
                      </ExtraIngredients>
                      <b>{money(cart[p.id].reduce((sum, extras) => sum + unitPrice(p, extras), 0))}</b>
                    </div>
                  </div>
                ))}
            </div>
            <div className="total-line">
              <span>Total estimado</span>
              <strong>{money(total)}</strong>
            </div>
            <div className="form-grid">
              <Input
                required
                label="Tu nombre"
                value={form.customer_name}
                onChange={(e) =>
                  setForm({ ...form, customer_name: e.target.value })
                }
                placeholder="¿Cómo te llamas?"
              />
              <Input
                required
                label="Tu WhatsApp / teléfono"
                type="tel"
                value={form.customer_phone}
                onChange={(e) =>
                  setForm({ ...form, customer_phone: e.target.value })
                }
                placeholder="10 dígitos"
              />
              <DatePicker
                required
                label="Fecha que lo necesitas"
                fieldClassName="checkout-date"
                min={today()}
                value={form.requested_date}
                onChange={(date) =>
                  setForm({ ...form, requested_date: date })
                }
              />
            </div>
            <Input
              label="¿Dónde te entregamos?"
              value={form.delivery_place}
              onChange={(e) =>
                setForm({ ...form, delivery_place: e.target.value })
              }
              placeholder="Escuela, punto de encuentro..."
            />
            <label className="field">
              <span>Notas (opcional)</span>
              <textarea
                rows="2"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Algo especial que debamos saber..."
              />
            </label>
            <p className="disclaimer">
              Al enviar, compartes tus datos para coordinar este pedido. La
              administradora deberá confirmarlo; no se realiza ningún cobro en
              línea.
            </p>
            <Btn disabled={busy || qty === 0} type="submit">
              {busy ? "Enviando…" : "Enviar pedido"} <ArrowRight size={16} />
            </Btn>
          </form>
        </Modal>
      )}
      {receipt && (
        <Modal title="¡Pedido recibido!" className="receipt-backdrop" onClose={() => setReceipt(null)}>
          <div className="receipt-success">
            <div className="success-icon">
              <Check size={42} />
            </div>
            <h2>¡Qué emoción! ♡</h2>
            <p>
              Recibimos tu pedido. Lo revisaremos para confirmar la entrega.
            </p>
            <div className="receipt-code">
              Tu número de pedido <strong>{receipt.code}</strong>
            </div>
            <strong>Total estimado: {money(receipt.total_cents)}</strong>
            <Btn onClick={() => setReceipt(null)}>Seguir viendo el menú</Btn>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Login({ onSuccess, onClose, onToast }) {
  const [form, setForm] = useState({ email: "", password: "" });
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const user = await api("/auth/login", { method: "POST", data: form });
      onSuccess(user);
    } catch (err) {
      onToast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="login-page">
      <button className="back-shop" onClick={onClose}>
        <ArrowLeft size={17} /> Volver al menú
      </button>
      <div className="login-card">
        <div className="login-icon">
          <Cookie size={39} />
        </div>
        <span className="eyebrow">MI PEQUEÑO NEGOCIO</span>
        <h1>
          Hola, ¡qué gusto
          <br />
          <em>tenerte aquí!</em>
        </h1>
        <p>Entra a tu espacio para organizar la magia detrás de cada pedido.</p>
        <form onSubmit={submit}>
          <Input
            required
            label="Correo electrónico"
            type="email"
            autoComplete="username"
            placeholder="tu@correo.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <Input
            required
            label="Contraseña"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          <Btn type="submit" disabled={busy} icon={LogIn}>
            {busy ? "Ingresando…" : "Entrar a mi negocio"}
          </Btn>
        </form>
        <small>
          Acceso exclusivo para la administradora de AR cookies chip.
        </small>
      </div>
    </div>
  );
}
const nav = [
  { id: "dashboard", text: "Inicio", icon: LayoutDashboard },
  { id: "orders", text: "Pedidos", icon: ClipboardList },
  { id: "production", text: "Producción", icon: Cookie },
  { id: "deliveries", text: "Entregas", icon: Truck },
  { id: "products", text: "Productos", icon: Package },
  { id: "finances", text: "Finanzas", icon: Wallet },
];
function Sidebar({ page, setPage, logout, user }) {
  return (
    <aside className="sidebar">
      <div className="side-logo">
        <Brand />
      </div>
      <div className="side-overline">MI NEGOCIO</div>
      <nav className="side-links">
        {nav.map(({ id, text, icon: Icon }) => (
          <button
            key={id}
            className={"side-link " + (page === id ? "selected" : "")}
            onClick={() => setPage(id)}
          >
            <Icon size={20} strokeWidth={1.9} />
            {text}
            {id === "deliveries" && <span className="side-dot" />}
          </button>
        ))}
      </nav>
      <div className="side-bottom">
        <div className="side-inspire">
          <span>✧</span>
          <strong>Un sueño que crece</strong>
          <small>Un pedido a la vez, construyes algo increíble.</small>
        </div>
        <div className="side-user">
          <div className="avatar">AR</div>
          <div>
            <strong>Administradora</strong>
            <small>{user.email}</small>
          </div>
          <button
            className="icon-btn"
            onClick={logout}
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </aside>
  );
}
function BottomNav({ page, setPage }) {
  const mobileNav = [nav[0], nav[1], nav[3], nav[4], nav[5]];
  return (
    <div className="bottom-nav">
      {mobileNav.map(({ id, text, icon: Icon }) => (
        <button
          className={page === id ? "on" : ""}
          key={id}
          onClick={() => setPage(id)}
        >
          <Icon size={21} />
          <small>{text}</small>
        </button>
      ))}
    </div>
  );
}
function Metric({ label, value, sub, icon: Icon, tone = "pink" }) {
  return (
    <div className={"metric metric-" + tone}>
      <div className="metric-top">
        <span>{label}</span>
        <div className="metric-icon">
          <Icon size={20} />
        </div>
      </div>
      <strong>{value}</strong>
      <small>{sub}</small>
    </div>
  );
}
function Dashboard({ orders, expenses, production, products, report, setPage, setDate }) {
  const dt = today();
  const todayOrders = orders.filter(
    (o) => o.requested_date === dt && o.status !== "canceled",
  );
  const due = todayOrders.filter(
    (o) => o.status !== "delivered" && o.status !== "pending",
  ).length;
  const pending = orders.filter((o) => o.status === "pending");
  const making = production.reduce((s, p) => s + p.confirmed, 0);
  const max = Math.max(
    ...(report?.series || []).map((x) => x.revenue_cents),
    1,
  );
  return (
    <>
      <div className="dashboard-hero">
        <div>
          <Pill tone="pink">✧ TU RINCONCITO DULCE</Pill>
          <h1>
            ¡Hola, artista
            <br />
            de las <em>galletitas!</em> <span>♡</span>
          </h1>
          <p>
            Hoy es otro gran día para hacer crecer tu sueño. Aquí está todo lo
            que necesitas.
          </p>
          <Btn
            onClick={() => {
              setDate(dt);
              setPage("deliveries");
            }}
            icon={Truck}
          >
            Iniciar entregas de hoy <ArrowRight size={16} />
          </Btn>
        </div>
        <CookieArt image="/clasica.png" large />
      </div>
      <div className="section-heading">
        <div>
          <span className="eyebrow">UN VISTAZO A TU NEGOCIO</span>
          <h2>
            Así va la semana <span className="title-star">✦</span>
          </h2>
        </div>
        <span className="soft-date">
          <CalendarDays size={15} />{" "}
          {humanDate(dt, { day: "numeric", month: "long", year: "numeric" })}
        </span>
      </div>
      <div className="metrics-grid">
        <Metric
          label="Ventas cobradas"
          value={money(report?.revenue_cents)}
          sub="Ingresos de la semana"
          icon={TrendingUp}
          tone="pink"
        />
        <Metric
          label="Por entregar hoy"
          value={due}
          sub="Pedidos confirmados"
          icon={Truck}
          tone="peach"
        />
        <Metric
          label="Unidades comprometidas"
          value={making}
          sub="Para las entregas de hoy"
          icon={Cookie}
          tone="mint"
        />
        <Metric
          label="Gastos de la semana"
          value={money(report?.expenses_cents)}
          sub="Incluye inversión en equipo"
          icon={Wallet}
          tone="lilac"
        />
      </div>
      <div className="dashboard-columns">
        <section className="panel">
          <div className="panel-head">
            <div>
              <span className="eyebrow">TU HORNO EN ACCIÓN</span>
              <h3>Preparar para hoy</h3>
            </div>
            <button
              className="link-btn"
              onClick={() => {
                setDate(dt);
                setPage("production");
              }}
            >
              Ver producción <ArrowRight size={16} />
            </button>
          </div>
          {production.length ? (
            <div className="production-mini">
              {production.map((p, i) => (
                <div key={p.name}>
                  <span className={"prod-icon color-" + (i % 4)}>
                    <ProductPicture product={productionProduct(products, p, i)} />
                  </span>
                  <div>
                    <strong>{p.name}</strong>
                    <small>
                      {p.pending > 0
                        ? `+ ${p.pending} por confirmar`
                        : "Pedido confirmado"}
                    </small>
                  </div>
                  <b>
                    {p.confirmed} <small>pzas</small>
                  </b>
                </div>
              ))}
            </div>
          ) : (
            <Empty
              icon={Cookie}
              title="Aún no hay producción"
              subtitle="Los pedidos confirmados aparecerán aquí."
            />
          )}
        </section>
        <section className="panel">
          <div className="panel-head">
            <div>
              <span className="eyebrow">NO TE PIERDAS NINGUNO</span>
              <h3>Pedidos recientes</h3>
            </div>
            <button className="link-btn" onClick={() => setPage("orders")}>
              Ver todos <ArrowRight size={16} />
            </button>
          </div>
          {orders.length ? (
            <div className="orders-mini">
              {orders.slice(0, 4).map((o) => (
                <div key={o.id}>
                  <div className="round-avatar">
                    {o.customer_name[0]?.toUpperCase()}
                  </div>
                  <div>
                    <strong>{o.customer_name}</strong>
                    <small>
                      {o.items
                        .map((x) => `${x.quantity} ${orderItemName(x)}`)
                        .join(", ")
                        .slice(0, 54)}
                    </small>
                  </div>
                  <div className="mini-meta">
                    <strong>{money(o.total_cents)}</strong>
                    <Status value={o.status} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Empty
              icon={ClipboardList}
              title="Sin pedidos por ahora"
              subtitle="Comparte el menú para recibir los primeros."
            />
          )}
        </section>
      </div>
      {pending.length > 0 && (
        <div className="attention">
          <div>
            <Sparkles size={20} />
            <span>
              <strong>Tienes {pending.length} pedidos por confirmar</strong>
              <small>Revísalos antes de iniciar la producción.</small>
            </span>
          </div>
          <Btn variant="secondary" onClick={() => setPage("orders")}>
            Revisar pedidos
          </Btn>
        </div>
      )}
      <div className="dashboard-bottom">
        <div>
          <h3>Un poquito de amor en cada pedido ♡</h3>
          <p>Tu esfuerzo de hoy es la semillita de algo muy grande.</p>
        </div>
        <span>✽</span>
      </div>
    </>
  );
}

function OrderForm({ products, onClose, onSave, onToast }) {
  const [form, setForm] = useState(blankOrder);
  const [cart, setCart] = useState({});
  const [busy, setBusy] = useState(false);
  const add = (id, delta) => changeCartQuantity(setCart, id, delta);
  const sum = cartTotal(products, cart);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/orders", {
        method: "POST",
        data: {
          ...form,
          items: cartItems(cart),
        },
      });
      onSave();
    } catch (err) {
      onToast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title="Nuevo pedido manual" className="manual-order-backdrop" wide onClose={onClose}>
      <form onSubmit={submit} className="modal-content">
        <div className="form-grid">
          <Input
            required
            label="Nombre de cliente"
            value={form.customer_name}
            onChange={(e) =>
              setForm({ ...form, customer_name: e.target.value })
            }
            placeholder="Nombre completo"
          />
          <Input
            required
            label="Teléfono"
            type="tel"
            value={form.customer_phone}
            onChange={(e) =>
              setForm({ ...form, customer_phone: e.target.value })
            }
            placeholder="10 dígitos"
          />
          <DatePicker
            required
            label="Fecha de entrega"
            fieldClassName="manual-order-date"
            min={today()}
            value={form.requested_date}
            onChange={(date) =>
              setForm({ ...form, requested_date: date })
            }
          />
          <Select
            label="Origen del pedido"
            value={form.source}
            onChange={(e) => setForm({ ...form, source: e.target.value })}
          >
            <option value="instagram">Instagram</option>
            <option value="escuela">Escuela</option>
            <option value="otro">Otro</option>
          </Select>
          <Input
            label="Lugar de entrega"
            value={form.delivery_place}
            onChange={(e) =>
              setForm({ ...form, delivery_place: e.target.value })
            }
          />
        </div>
        <label className="field">
          <span>Notas adicionales</span>
          <textarea
            rows="2"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
        </label>
        <div className="order-products">
          <strong>¿Qué productos pidió?</strong>
          <div className="order-products-list" role="region" aria-label="Productos disponibles" tabIndex={0}>
            {products
              .filter((p) => p.is_active)
              .map((p) => (
                <div className="order-product-entry" key={p.id}>
                  <div className="order-product-row">
                    <ExtraIngredients product={p} units={cart[p.id] || []} setCart={setCart} className="product-extra-trigger">
                      <ProductPicture product={p} className="order-product-image" />
                      <span className="product-extra-info">
                        <strong>{p.name}</strong>
                        <small>{money(p.price_cents)}</small>
                      </span>
                    </ExtraIngredients>
                    <div className="counter">
                      <button type="button" onClick={() => add(p.id, -1)} aria-label={`Quitar ${p.name}`}>
                        <Minus size={16} />
                      </button>
                      <b>{cart[p.id]?.length || 0}</b>
                      <button type="button" onClick={() => add(p.id, 1)} aria-label={`Agregar ${p.name}`}>
                        <Plus size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
        <div className="total-line">
          <span>Total del pedido</span>
          <strong>{money(sum)}</strong>
        </div>
        <Btn type="submit" disabled={busy || sum === 0}>
          {busy ? "Guardando…" : "Registrar pedido"}
        </Btn>
      </form>
    </Modal>
  );
}
function editOrderRows(order, products) {
  const catalogExtras = products.find((product) => product.extra_options?.length)?.extra_options || [];
  const existing = order.items.map((item) => {
    const catalogProduct = products.find((product) => product.id === item.product_id);
    const historicalExtras = item.extras || [];
    const currentOptions = catalogProduct?.extra_options || catalogExtras;
    const options = currentOptions.map((option) => {
      const historical = historicalExtras.find((extra) => extra.name === option.name);
      return historical
        ? { id: `old:${historical.id}`, name: historical.name, price_cents: historical.price_cents }
        : { ...option, id: `new:${option.id}` };
    });
    historicalExtras.forEach((extra) => {
      if (!options.some((option) => option.id === `old:${extra.id}`)) {
        options.push({ id: `old:${extra.id}`, name: extra.name, price_cents: extra.price_cents });
      }
    });
    return {
      key: `old:${item.id}`,
      itemId: item.id,
      productId: item.product_id,
      originalQuantity: item.quantity,
      initialExtras: historicalExtras.map((extra) => `old:${extra.id}`),
      product: {
        id: `old:${item.id}`,
        name: item.name,
        image_url: catalogProduct?.image_url,
        emoji: catalogProduct?.emoji || "🍪",
        price_cents: item.unit_price_cents - historicalExtras.reduce((sum, extra) => sum + extra.price_cents, 0),
        extra_options: options,
      },
    };
  });
  const added = products.filter((product) => product.is_active).map((product) => ({
    key: `new:${product.id}`,
    productId: product.id,
    initialExtras: [],
    product: {
      ...product,
      id: `new:${product.id}`,
      extra_options: product.extra_options.map((option) => ({ ...option, id: `new:${option.id}` })),
    },
  }));
  return { existing, added };
}
function EditOrderForm({ order, products, onClose, onSave, onRefresh, onToast }) {
  const [catalog] = useState(products);
  const [rows] = useState(() => editOrderRows(order, products));
  const allRows = [...rows.existing, ...rows.added];
  const [form, setForm] = useState({
    customer_name: order.customer_name,
    customer_phone: order.customer_phone,
    requested_date: order.requested_date,
    delivery_place: order.delivery_place,
    notes: order.notes,
    source: order.source,
  });
  const [cart, setCart] = useState(() => Object.fromEntries(rows.existing.map((row) => [
    row.key,
    Array.from({ length: row.originalQuantity }, () => [...row.initialExtras]),
  ])));
  const [busy, setBusy] = useState(false);
  const sum = cartTotal(allRows.map((row) => row.product), cart);
  const extraPrices = Object.fromEntries(
    (catalog.find((product) => product.extra_options?.length)?.extra_options || [])
      .map((option) => [option.id, option.price_cents]),
  );
  const quantityFor = (row) => allRows.reduce((count, other) =>
    count + ((row.productId !== null && row.productId === other.productId) || row.key === other.key
      ? (cart[other.key]?.length || 0)
      : 0), 0);
  function changeQuantity(row, delta) {
    setCart((current) => {
      const units = current[row.key] || [];
      const total = allRows.reduce((count, other) =>
        count + ((row.productId !== null && row.productId === other.productId) || row.key === other.key
          ? (current[other.key]?.length || 0)
          : 0), 0);
      if ((delta < 0 && !units.length) ||
          (delta > 0 && (total >= 100 || (row.itemId && units.length >= row.originalQuantity)))) return current;
      return { ...current, [row.key]: delta > 0 ? [...units, [...row.initialExtras]] : units.slice(0, -1) };
    });
  }
  async function submit(event) {
    event.preventDefault();
    if (form.requested_date !== order.requested_date && form.requested_date < today()) {
      onToast("La nueva fecha de entrega no puede estar en el pasado.", "error");
      return;
    }
    setBusy(true);
    try {
      await api(`/orders/${order.id}`, {
        method: "PATCH",
        data: {
          ...form,
          expected_order: order,
          expected_extra_prices: extraPrices,
          items: allRows.filter((row) => cart[row.key]?.length).map((row) => ({
            item_id: row.itemId || null,
            product_id: row.itemId ? null : row.productId,
            expected_price_cents: row.itemId ? null : row.product.price_cents,
            quantity: cart[row.key].length,
            extra_choices: cart[row.key],
          })),
        },
      });
      onSave();
    } catch (error) {
      onToast(error.message, "error");
      onRefresh();
    } finally {
      setBusy(false);
    }
  }
  function renderRow(row) {
    const units = cart[row.key] || [];
    const canAdd = quantityFor(row) < 100 && (!row.itemId || units.length < row.originalQuantity);
    return (
      <div className="order-product-entry" key={row.key}>
        <div className="order-product-row">
          <ExtraIngredients
            product={row.product}
            units={units}
            setCart={setCart}
            className="product-extra-trigger"
            initialExtras={row.initialExtras}
            disabled={!units.length && !canAdd}
          >
            <ProductPicture product={row.product} className="order-product-image" />
            <span className="product-extra-info">
              <strong>{row.product.name}</strong>
              <small>{money(row.product.price_cents)} · {row.itemId ? "precio original" : "precio actual"}</small>
            </span>
          </ExtraIngredients>
          <div className="counter">
            <button type="button" disabled={!units.length} onClick={() => changeQuantity(row, -1)} aria-label={`Quitar ${row.product.name}`}>
              <Minus size={16} />
            </button>
            <b>{units.length}</b>
            <button type="button" disabled={!canAdd} onClick={() => changeQuantity(row, 1)} aria-label={`Agregar ${row.product.name}`}>
              <Plus size={16} />
            </button>
          </div>
        </div>
      </div>
    );
  }
  return (
    <Modal title={`Editar pedido ${order.code}`} className="manual-order-backdrop edit-order-backdrop" wide onClose={onClose}>
      <form onSubmit={submit} className="modal-content">
        <div className="form-grid">
          <Input required label="Nombre de cliente" value={form.customer_name} onChange={(event) => setForm({ ...form, customer_name: event.target.value })} />
          <Input required label="Teléfono" type="tel" value={form.customer_phone} onChange={(event) => setForm({ ...form, customer_phone: event.target.value })} />
          <DatePicker required label="Fecha de entrega" fieldClassName="manual-order-date" min={order.requested_date < today() ? order.requested_date : today()} value={form.requested_date} onChange={(date) => setForm({ ...form, requested_date: date })} />
          <Select label="Origen del pedido" value={form.source} onChange={(event) => setForm({ ...form, source: event.target.value })}>
            <option value="catalogo">Catálogo</option>
            <option value="instagram">Instagram</option>
            <option value="escuela">Escuela</option>
            <option value="otro">Otro</option>
          </Select>
          <Input label="Lugar de entrega" value={form.delivery_place} onChange={(event) => setForm({ ...form, delivery_place: event.target.value })} />
        </div>
        <label className="field">
          <span>Notas adicionales</span>
          <textarea rows="2" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />
        </label>
        <div className="order-products">
          <strong>Productos del pedido</strong>
          <p className="edit-order-hint">Conservan su precio original. Los extras nuevos usan el precio actual. Para agregar unidades, usa la lista de abajo.</p>
          <div className="order-products-list" role="region" aria-label="Productos originales del pedido" tabIndex={0}>
            {rows.existing.map(renderRow)}
          </div>
        </div>
        <div className="order-products">
          <strong>Agregar productos</strong>
          <p className="edit-order-hint">Las unidades nuevas usan el precio actual.</p>
          {rows.added.length ? (
            <div className="order-products-list" role="region" aria-label="Productos disponibles para agregar" tabIndex={0}>
              {rows.added.map(renderRow)}
            </div>
          ) : <p className="edit-order-hint">No hay productos disponibles para agregar.</p>}
        </div>
        <div className="total-line">
          <span>Total del pedido</span>
          <strong>{money(sum)}</strong>
        </div>
        <p className="edit-order-hint">Guardar los cambios no envía un mensaje al cliente ni confirma el pedido.</p>
        <Btn type="submit" disabled={busy || sum <= 0}>
          {busy ? "Guardando…" : "Guardar cambios"}
        </Btn>
      </form>
    </Modal>
  );
}
function OrderItems({ items }) {
  const quantity = items.reduce((total, item) => total + item.quantity, 0);
  return (
    <div className="order-detail order-items-detail">
      <small>Pedido · {quantity} {quantity === 1 ? "pieza" : "piezas"}</small>
      <ul className="order-items-list">
        {items.map((item) => (
          <li key={item.id}>
            <span className="order-item-quantity">{item.quantity}×</span>
            <div className="order-item-info">
              <strong>{item.name}</strong>
              {item.extras?.length > 0 && (
                <span className="order-item-extras">
                  + {item.extras.map((extra) => extra.name).join(" · ")}
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
function Orders({ orders, products, onRefresh, onToast }) {
  const [filter, setFilter] = useState("all");
  const [newOrder, setNewOrder] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(null);
  const list = orders.filter(
    (o) =>
      (filter === "all" || o.status === filter) &&
      (!search ||
        [o.customer_name, o.code, o.customer_phone]
          .join(" ")
          .toLowerCase()
          .includes(search.toLowerCase())),
  );
  async function change(o, status) {
    setBusy(o.id);
    try {
      await api(`/orders/${o.id}/status`, {
        method: "PATCH",
        data: { status },
      });
      await onRefresh();
      onToast("Pedido actualizado.");
    } catch (err) {
      onToast(err.message, "error");
    } finally {
      setBusy(null);
    }
  }
  async function paid(o) {
    setBusy(o.id);
    try {
      await api(`/orders/${o.id}/pay`, { method: "POST" });
      await onRefresh();
      onToast("Pago registrado.");
    } catch (err) {
      onToast(err.message, "error");
    } finally {
      setBusy(null);
    }
  }
  return (
    <>
      <PageTitle
        eyebrow="LA MAGIA DETRÁS DE CADA PEDIDO"
        title="Mis pedidos ♡"
        desc="Aquí viven todos los encargos de la escuela, Instagram y tu menú digital."
        action={
          <Btn onClick={() => setNewOrder(true)} icon={Plus}>
            Nuevo pedido
          </Btn>
        }
      />
      <div className="panel orders-panel">
        <div className="orders-toolbar">
          <div className="tab-strip">
            {[
              ["all", "Todos"],
              ["pending", "Por confirmar"],
              ["confirmed", "Confirmados"],
              ["ready", "Listos"],
              ["delivered", "Entregados"],
            ].map(([id, label]) => (
              <button
                key={id}
                onClick={() => setFilter(id)}
                className={filter === id ? "active" : ""}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="searchbox">
            <Search size={17} />
            <input
              placeholder="Buscar nombre o folio..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        {list.length ? (
          <div className="order-list">
            {list.map((o) => (
              <article className="order-row" key={o.id}>
                <div className="order-main">
                  <div className="round-avatar">
                    {o.customer_name[0]?.toUpperCase()}
                  </div>
                  <div>
                    <strong>{o.customer_name}</strong>
                    <small>
                      {o.code} · {sources[o.source] || o.source}
                    </small>
                  </div>
                </div>
                <div className="order-detail">
                  <small>Entrega</small>
                  <strong>
                    {humanDate(o.requested_date)}
                  </strong>
                </div>
                <OrderItems items={o.items} />
                <div className="order-detail">
                  <small>Total</small>
                  <strong>{money(o.total_cents)}</strong>
                </div>
                <div className="order-actions">
                  <div className="order-action-header">
                    <Status value={o.status} />
                    {o.status === "pending" && o.payment_status === "unpaid" && (
                      <button
                        type="button"
                        className="order-edit-action"
                        disabled={busy === o.id}
                        onClick={() => setEditingOrder(o)}
                        aria-label={`Editar pedido ${o.code}`}
                      >
                        <Pencil size={14} /> Editar
                      </button>
                    )}
                  </div>
                  <div
                    className={`order-action-buttons${["pending", "preparing"].includes(o.status) ? " order-action-buttons-pending" : ""}`}
                  >
                    {["pending", "preparing", "ready"].includes(o.status) && (
                      <a
                        className="small-action whatsapp-action"
                        href={whatsappOrderUrl(o, o.status !== "pending")}
                        target="_blank"
                        rel="noreferrer"
                        title={
                          o.status === "pending"
                            ? "Consultar al cliente si los datos del pedido son correctos"
                            : "Avisar al cliente que su pedido está listo"
                        }
                        aria-label={
                          o.status === "pending"
                            ? `Consultar al cliente por WhatsApp sobre el pedido ${o.code}`
                            : `Avisar por WhatsApp que el pedido ${o.code} está listo`
                        }
                      >
                        <svg
                          width="19"
                          height="19"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                        </svg>
                        {o.status === "pending" ? "Consultar al cliente" : "Avisar que está listo"}
                      </a>
                    )}
                    {o.status === "pending" && (
                      <button
                        disabled={busy === o.id}
                        className="small-action"
                        onClick={() => change(o, "confirmed")}
                      >
                        Confirmar <Check size={14} />
                      </button>
                    )}
                    {o.status === "confirmed" && (
                      <button
                        disabled={busy === o.id}
                        className="small-action"
                        onClick={() => change(o, "preparing")}
                      >
                        Preparar <ArrowRight size={14} />
                      </button>
                    )}
                    {o.status === "preparing" && (
                      <button
                        disabled={busy === o.id}
                        className="small-action"
                        onClick={() => change(o, "ready")}
                      >
                        Marcar listo <Check size={14} />
                      </button>
                    )}
                    {o.status === "delivered" &&
                      o.payment_status === "unpaid" && (
                        <button
                          disabled={busy === o.id}
                          className="small-action"
                          onClick={() => paid(o)}
                        >
                          Marcar pagado
                        </button>
                      )}
                    {o.status === "delivered" && o.payment_status === "paid" && (
                      <small className="paid-indicator">
                        <BadgeCheck size={14} /> Pagado
                      </small>
                    )}
                    {["pending", "confirmed", "preparing", "ready"].includes(
                      o.status,
                    ) && (
                      <button
                        disabled={busy === o.id}
                        className="quiet-action"
                        title="Cancelar pedido"
                        aria-label={`Cancelar pedido ${o.code}`}
                        onClick={() => {
                          if (window.confirm("¿Cancelar este pedido?"))
                            change(o, "canceled");
                        }}
                      >
                        <X size={15} />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <Empty
            icon={ClipboardList}
            title="No hay pedidos aquí todavía"
            subtitle="Los nuevos encargos aparecerán en cuanto los registren."
          />
        )}
      </div>
      {newOrder && (
        <OrderForm
          products={products}
          onClose={() => setNewOrder(false)}
          onToast={onToast}
          onSave={() => {
            setNewOrder(false);
            onRefresh();
            onToast("Pedido guardado.");
          }}
        />
      )}
      {editingOrder && (
        <EditOrderForm
          order={editingOrder}
          products={products}
          onClose={() => setEditingOrder(null)}
          onRefresh={onRefresh}
          onToast={onToast}
          onSave={() => {
            setEditingOrder(null);
            onRefresh();
            onToast("Pedido actualizado. Sigue pendiente de confirmar.");
          }}
        />
      )}
    </>
  );
}
function Production({ date, setDate, production, orders, products }) {
  const units = production.reduce((sum, x) => sum + x.confirmed, 0);
  const pending = production.reduce((sum, x) => sum + x.pending, 0);
  return (
    <>
      <PageTitle
        eyebrow="PLAN DE HORNEADO"
        title="Mi producción 🍪"
        desc="Calcula lo que necesitas preparar según los pedidos y su fecha de entrega."
        action={
          <DatePicker compact label="Fecha de producción" value={date} onChange={setDate} />
        }
      />
      <div className="production-banner">
        <div>
          <span>
            PARA ENTREGAR EL{" "}
            {humanDate(date, {
              day: "numeric",
              month: "long",
              year: "numeric",
            }).toUpperCase()}
          </span>
          <h2>
            {units} <small>unidades confirmadas</small>
          </h2>
          <p>
            Además, {pending} unidades de pedidos que aún requieren
            confirmación.
          </p>
        </div>
        <div className="production-banner-emoji">🥣</div>
      </div>
      <div className="section-heading">
        <div>
          <span className="eyebrow">ORDEN DE PREPARACIÓN</span>
          <h2>Tu lista de horneado</h2>
        </div>
        <Pill tone="mint">{production.length} productos</Pill>
      </div>
      <div className="prod-grid">
        {production.length ? (
          production.map((p, i) => (
            <div className="prod-card" key={p.name}>
              <div className={"prod-card-art color-" + (i % 4)}>
                <ProductPicture product={productionProduct(products, p, i)} />
              </div>
              <div>
                <small>{p.name}</small>
                <h3>
                  {p.confirmed} <span>piezas</span>
                </h3>
                {p.pending > 0 ? (
                  <div className="prod-pending">
                    + {p.pending} por confirmar
                  </div>
                ) : (
                  <div className="prod-ok">
                    <CheckCircle2 size={14} /> Sin pendientes extra
                  </div>
                )}
                {p.extras?.length > 0 && (
                  <div className="prod-extras">
                    {p.extras.map((extra) => (
                      <div key={extra.name}>
                        {extra.name}: {extra.confirmed} confirmadas
                        {extra.pending > 0 && ` (+${extra.pending} por confirmar)`}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="panel">
            <Empty
              icon={Cookie}
              title="Tu horno tiene un respiro"
              subtitle="No hay pedidos registrados para esta fecha."
            />
          </div>
        )}
      </div>
      <div className="hint-panel">
        <Sparkles size={22} />
        <div>
          <strong>¿Cómo se calcula?</strong>
          <p>
            Se suman las unidades de los pedidos confirmados, en preparación,
            listos y entregados para esa fecha. Los pedidos nuevos todavía sin
            confirmar aparecen por separado. No descuenta inventario elaborado.
          </p>
        </div>
      </div>
    </>
  );
}
function Deliveries({ date, setDate, onRefresh, onToast }) {
  const [queue, setQueue] = useState([]);
  const [started, setStarted] = useState(false);
  const [done, setDone] = useState(0);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  async function load() {
    setLoading(true);
    try {
      setQueue(await api("/deliveries?delivery_date=" + date));
      setStarted(false);
      setDone(0);
    } catch (err) {
      onToast(err.message, "error");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, [date]);
  async function finish(paid) {
    if (!queue[0]) return;
    setBusy(true);
    try {
      await api(`/orders/${queue[0].id}/deliver`, {
        method: "POST",
        data: { paid },
      });
      setQueue((list) => list.slice(1));
      setDone((n) => n + 1);
      onRefresh();
      onToast(
        paid
          ? "Entrega y cobro registrados."
          : "Entrega registrada; cobro pendiente.",
      );
    } catch (err) {
      onToast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }
  const order = queue[0];
  return (
    <>
      <PageTitle
        eyebrow="RECORRIDO DULCE"
        title="Mis entregas 🚲"
        desc="Una entrega a la vez, sin perderte ningún pedido."
        action={
          <DatePicker compact label="Fecha de entregas" value={date} onChange={setDate} />
        }
      />
      {!started ? (
        <div className="delivery-start">
          <div className="delivery-orbit">
            <Truck size={64} />
            <span>♡</span>
          </div>
          <Pill tone="pink">TU RUTA DE {humanDate(date).toUpperCase()}</Pill>
          <h2>
            ¡Vamos a repartir
            <br />
            <em>momentos felices!</em>
          </h2>
          <p>
            {loading
              ? "Consultando tus pedidos…"
              : queue.length
                ? `Tienes ${queue.length} ${queue.length === 1 ? "pedido confirmado" : "pedidos confirmados"} para entregar. Te mostraremos cada uno con nombre, contacto, productos y cobro.`
                : "No tienes entregas pendientes para esta fecha. Confirma pedidos y aparecerán aquí."}
          </p>
          <Btn
            icon={Truck}
            onClick={() => setStarted(true)}
            disabled={loading || queue.length === 0}
          >
            Iniciar entregas <ArrowRight size={16} />
          </Btn>
        </div>
      ) : queue.length > 0 ? (
        <div className="delivery-flow">
          <div className="flow-progress">
            <span>
              <strong>Entrega {done + 1}</strong> · quedan {queue.length}{" "}
              pendientes
            </span>
            <div className="flow-track">
              <div
                style={{
                  width:
                    Math.max(5, (done / (done + queue.length)) * 100) + "%",
                }}
              />
            </div>
            <button className="link-btn" onClick={() => setStarted(false)}>
              Salir del modo entrega
            </button>
          </div>
          <div className="delivery-card">
            <div className="delivery-card-top">
              <span>PRÓXIMA ENTREGA</span>
              <Pill tone="mint">
                {humanDate(order.requested_date)}
              </Pill>
            </div>
            <div className="delivery-person">
              <div className="delivery-big-avatar">
                {order.customer_name[0]?.toUpperCase()}
              </div>
              <div>
                <small>Entregar a</small>
                <h2>{order.customer_name}</h2>
                <a
                  href={
                    "https://wa.me/" +
                    order.customer_phone
                      .replace(/\D/g, "")
                      .replace(/^(?=\d{10}$)/, "52")
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  {order.customer_phone} <ArrowUpRight size={14} />
                </a>
              </div>
            </div>
            <div className="delivery-place">
              <MapPin size={19} />
              <div>
                <small>Lugar de entrega</small>
                <strong>{order.delivery_place}</strong>
              </div>
            </div>
            <div className="delivery-items">
              <h3>Detalle del pedido</h3>
              {order.items.map((item) => (
                <div key={item.id}>
                  <span>
                    {item.quantity} × {orderItemName(item)}
                  </span>
                  <strong>
                    {money(item.unit_price_cents * item.quantity)}
                  </strong>
                </div>
              ))}
            </div>
            {order.notes && (
              <p className="delivery-note">
                <strong>Nota:</strong> {order.notes}
              </p>
            )}
            <div className="delivery-total">
              <span>Total a cobrar</span>
              <strong>{money(order.total_cents)}</strong>
            </div>
          </div>
          <div className="delivery-buttons">
            <Btn
              disabled={busy}
              onClick={() => finish(true)}
              icon={CheckCircle2}
            >
              Entregado y pagado
            </Btn>
            <Btn
              disabled={busy}
              variant="secondary"
              onClick={() => finish(false)}
              icon={Truck}
            >
              Entregado, cobro pendiente
            </Btn>
            <button
              disabled={busy}
              className="skip"
              onClick={() =>
                setQueue((old) =>
                  old.length > 1 ? [...old.slice(1), old[0]] : old,
                )
              }
            >
              Saltar por ahora <ArrowRight size={14} />
            </button>
          </div>
        </div>
      ) : (
        <div className="delivery-start done">
          <span className="done-emoji">🎀</span>
          <h2>¡Ruta completada!</h2>
          <p>
            Registraste {done} {done === 1 ? "entrega" : "entregas"}. Cada una
            cuenta para hacer crecer tu sueño.
          </p>
          <Btn
            onClick={() => {
              load();
            }}
            icon={Check}
          >
            Verificar entregas restantes
          </Btn>
        </div>
      )}
    </>
  );
}
function Products({ products, onRefresh, onToast }) {
  const [edit, setEdit] = useState(null);
  const [form, setForm] = useState({
    name: "",
    description: "",
    category: "Galletas",
    emoji: "🍪",
    price: "",
    is_active: true,
  });
  const [busy, setBusy] = useState(false);
  const [imageData, setImageData] = useState(undefined);
  const [imagePreview, setImagePreview] = useState(null);
  const [preparingImage, setPreparingImage] = useState(false);
  const imageSelection = useRef(0);
  function open(p) {
    imageSelection.current++;
    setPreparingImage(false);
    setImageData(undefined);
    setImagePreview(p?.image_url || null);
    setEdit(p || "new");
    setForm(
      p
        ? { ...p, price: (p.price_cents / 100).toString() }
        : {
            name: "",
            description: "",
            category: "Galletas",
            emoji: "🍪",
            price: "",
            is_active: true,
          },
    );
  }
  function close() {
    imageSelection.current++;
    setEdit(null);
  }
  async function selectImage(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const selection = ++imageSelection.current;
    setPreparingImage(true);
    try {
      const data = await prepareProductImage(file);
      if (selection !== imageSelection.current) return;
      setImageData(data);
      setImagePreview("data:image/jpeg;base64," + data);
    } catch (err) {
      if (selection === imageSelection.current) onToast(err.message, "error");
    } finally {
      if (selection === imageSelection.current) setPreparingImage(false);
    }
  }
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    const data = { ...form, price_cents: Math.round(Number(form.price) * 100) };
    delete data.price;
    delete data.id;
    delete data.image_url;
    if (imageData !== undefined) data.image_data = imageData;
    try {
      await api(edit === "new" ? "/products" : `/products/${edit.id}`, {
        method: edit === "new" ? "POST" : "PATCH",
        data,
      });
      close();
      onRefresh();
      onToast("Producto guardado.");
    } catch (err) {
      onToast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }
  async function toggle(p) {
    try {
      await api(`/products/${p.id}`, {
        method: "PATCH",
        data: { is_active: !p.is_active },
      });
      onRefresh();
      onToast("Visibilidad actualizada.");
    } catch (err) {
      onToast(err.message, "error");
    }
  }
  return (
    <>
      <PageTitle
        eyebrow="CREA, SUEÑA, HORNEA"
        title="Mis productos ♡"
        desc="Tu menú crece contigo. Agrega todas las delicias que quieras."
        action={
          <Btn icon={Plus} onClick={() => open(null)}>
            Agregar producto
          </Btn>
        }
      />
      <div className="prod-admin-grid">
        {products.map((p, i) => (
          <article
            className={"product-card admin-product " + (!p.is_active ? "inactive" : "")}
            key={p.id}
          >
            <div className={"product-visual product-visual-" + (i % 4) + (p.image_url ? " has-photo" : "")}>
              <ProductPicture product={p} className={p.image_url ? "product-photo" : "product-emoji"} />
              <span className="mini-star">✳</span>
            </div>
            <div className="product-info admin-prod-body">
              <div className="admin-product-meta">
                <span className="product-category">{p.category}</span>
                <Pill tone={p.is_active ? "mint" : "gray"}>
                  {p.is_active ? "En el menú" : "Oculto"}
                </Pill>
              </div>
              <h3>{p.name}</h3>
              <p>{p.description || "Una delicia hecha especialmente para ti."}</p>
              <div className="product-bottom admin-prod-bottom">
                <strong>{money(p.price_cents)}</strong>
                <div>
                  <button onClick={() => open(p)} aria-label={`Editar ${p.name}`}>Editar</button>
                  <button onClick={() => toggle(p)} aria-label={`${p.is_active ? "Ocultar" : "Mostrar"} ${p.name}`}>
                    {p.is_active ? "Ocultar" : "Mostrar"}
                  </button>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
      {edit && (
        <Modal
          title={edit === "new" ? "Nueva delicia ♡" : "Editar producto"}
          className="product-form-backdrop"
          onClose={close}
        >
          <form onSubmit={submit} className="modal-content">
            <div className="form-grid">
              <Input
                required
                label="Nombre del producto"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <Input
                required
                label="Categoría"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
              <Input
                required
                label="Precio (MXN)"
                min="0.01"
                step="0.01"
                type="number"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </div>
            <label className="field product-image-picker">
              <span>Foto del producto</span>
              <span className={"product-image-upload" + (preparingImage || busy ? " is-disabled" : "")}>
                <input
                  type="file"
                  accept="image/*"
                  onChange={selectImage}
                  disabled={preparingImage || busy}
                  aria-label="Elegir foto del producto"
                  aria-describedby="product-image-help"
                />
                <span className="product-image-upload-icon"><Camera size={21} /></span>
                <span className="product-image-upload-copy">
                  <strong>{imagePreview ? "Cambiar foto" : "Elegir una foto"}</strong>
                  <small>Galería o cámara</small>
                </span>
                <span className="product-image-upload-action">Seleccionar</span>
              </span>
              <small id="product-image-help">Tu imagen se reducirá automáticamente.</small>
            </label>
            {preparingImage && <p className="product-image-status">Preparando imagen…</p>}
            {imagePreview && (
              <div className="product-image-preview">
                <img src={imagePreview} alt="Vista previa del producto" />
                <button type="button" onClick={() => { setImageData(null); setImagePreview(null); }} disabled={preparingImage || busy}>
                  Quitar foto
                </button>
              </div>
            )}
            <label className="field">
              <span>Descripción para el menú</span>
              <textarea
                rows="3"
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />
            </label>
            <label className="toggle-line">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) =>
                  setForm({ ...form, is_active: e.target.checked })
                }
              />{" "}
              Visible en el menú público
            </label>
            <Btn type="submit" disabled={busy || preparingImage}>
              {busy ? "Guardando…" : "Guardar producto"}
            </Btn>
          </form>
        </Modal>
      )}
    </>
  );
}
function Finances({ expenses, report, period, setPeriod, onRefresh, onToast }) {
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({
    description: "",
    category: "insumos",
    amount: "",
    spent_on: today(),
  });
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/expenses", {
        method: "POST",
        data: { ...form, amount_cents: Math.round(Number(form.amount) * 100) },
      });
      setShow(false);
      setForm({
        description: "",
        category: "insumos",
        amount: "",
        spent_on: today(),
      });
      await onRefresh();
      onToast("Gasto registrado.");
    } catch (err) {
      onToast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }
  async function remove(e) {
    if (!window.confirm("¿Eliminar este gasto?")) return;
    try {
      await api("/expenses/" + e.id, { method: "DELETE" });
      onRefresh();
      onToast("Gasto eliminado.");
    } catch (err) {
      onToast(err.message, "error");
    }
  }
  const max = Math.max(
    1,
    ...(report?.series || []).map((x) => x.revenue_cents),
  );
  return (
    <>
      <PageTitle
        eyebrow="CRECEMOS CON ORDEN"
        title="Mis finanzas ✨"
        desc="Registra lo que cobras y lo que inviertes para conocer tu flujo de dinero."
        action={
          <Btn icon={Plus} onClick={() => setShow(true)}>
            Registrar gasto
          </Btn>
        }
      />
      <div className="report-filter">
        <span>Resumen de</span>
        {[
          ["day", "Hoy"],
          ["week", "Esta semana"],
          ["month", "Este mes"],
        ].map(([value, label]) => (
          <button
            key={value}
            onClick={() => setPeriod(value)}
            className={period === value ? "active" : ""}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="metrics-grid finance-metrics">
        <Metric
          label="Total cobrado"
          value={money(report?.revenue_cents)}
          sub={`${report?.paid_orders || 0} pedidos pagados`}
          icon={TrendingUp}
          tone="mint"
        />
        <Metric
          label="Gastos registrados"
          value={money(report?.expenses_cents)}
          sub="Operativos + inversión"
          icon={Receipt}
          tone="peach"
        />
        <Metric
          label="Saldo operativo"
          value={money(report?.operating_balance_cents)}
          sub="Cobros − gastos sin equipo"
          icon={Wallet}
          tone="pink"
        />
        <Metric
          label="Flujo neto"
          value={money(report?.cash_balance_cents)}
          sub="Cobros − todos los gastos"
          icon={CreditCard}
          tone="lilac"
        />
      </div>
      <div className="finance-columns">
        <section className="panel">
          <div className="panel-head">
            <div>
              <span className="eyebrow">TUS VENTAS</span>
              <h3>Cobros en el periodo</h3>
            </div>
            <Pill tone="mint">{humanDate(report?.start || today())}</Pill>
          </div>
          <div className="bar-chart">
            {(report?.series || []).map((d, i) => (
              <div
                className="bar-col"
                title={humanDate(d.date) + ": " + money(d.revenue_cents)}
                key={d.date}
              >
                <div
                  className="bar"
                  style={{ height: 10 + (85 * d.revenue_cents) / max + "%" }}
                />
                <small>
                  {period === "month"
                    ? Number(d.date.slice(-2))
                    : humanDate(d.date, { weekday: "short" }).replace(".", "")}
                </small>
              </div>
            ))}
          </div>
          <p className="chart-caption">
            Las ventas se registran cuando marcas un pedido como pagado.
          </p>
        </section>
        <section className="panel">
          <div className="panel-head">
            <div>
              <span className="eyebrow">DÓNDE INVIERTES</span>
              <h3>Registro de gastos</h3>
            </div>
          </div>
          {expenses.length ? (
            <div className="expense-list">
              {expenses.slice(0, 8).map((e) => (
                <div key={e.id}>
                  <span className="expense-icon">
                    {e.category === "equipo"
                      ? "🧁"
                      : e.category === "insumos"
                        ? "🥚"
                        : "🧾"}
                  </span>
                  <div>
                    <strong>{e.description}</strong>
                    <small>
                      {expenseCategories[e.category]} · {humanDate(e.spent_on)}
                    </small>
                  </div>
                  <b>{money(e.amount_cents)}</b>
                  <button
                    title="Eliminar gasto"
                    aria-label="Eliminar gasto"
                    onClick={() => remove(e)}
                  >
                    <X size={15} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <Empty
              icon={Receipt}
              title="Sin gastos registrados"
              subtitle="Agrega compras de ingredientes, empaques y más."
            />
          )}
        </section>
      </div>
      <div className="hint-panel">
        <Sparkles size={21} />
        <div>
          <strong>Importante sobre la ganancia</strong>
          <p>
            El “saldo operativo” es un cálculo sencillo de cobros menos gastos
            operativos registrados. El “flujo neto” también resta compras de
            equipo. No equivalen necesariamente a la utilidad contable: para
            obtenerla habrá que calcular costos por receta, inventarios y
            productos vendidos.
          </p>
        </div>
      </div>
      {show && (
        <Modal title="Registrar un gasto" className="expense-form-backdrop" onClose={() => setShow(false)}>
          <form onSubmit={submit} className="modal-content">
            <Input
              label="¿En qué gastaste?"
              required
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              placeholder="Ej. Chispas de chocolate"
            />
            <div className="form-grid">
              <Select
                label="Categoría"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {Object.entries(expenseCategories).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
              <Input
                label="Importe MXN"
                type="number"
                min="0.01"
                step="0.01"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
              />
            </div>
            <DatePicker
              label="Fecha del gasto"
              required
              value={form.spent_on}
              onChange={(date) => setForm({ ...form, spent_on: date })}
            />
            <Btn type="submit" disabled={busy}>
              {busy ? "Guardando…" : "Guardar gasto"}
            </Btn>
          </form>
        </Modal>
      )}
    </>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [page, setPage] = useState(() =>
    window.location.pathname.replace(/\/+$/, "") === "/admin" ? "login" : "shop",
  );
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [production, setProduction] = useState([]);
  const [report, setReport] = useState(null);
  const [period, setPeriod] = useState("week");
  const [date, setDate] = useState(today());
  const [toast, setToast] = useState(null);
  const [reload, setReload] = useState(0);
  function notify(message, type = "ok") {
    setToast({ message, type, id: Date.now() });
  }
  useEffect(() => {
    api("/auth/me")
      .then((u) => {
        setUser(u);
        if (window.location.pathname.replace(/\/+$/, "") === "/admin") {
          setPage("dashboard");
        }
      })
      .catch(() => {})
      .finally(() => setAuthChecked(true));
  }, []);
  useEffect(() => {
    api(user ? "/products" : "/public/products")
      .then(setProducts)
      .catch((e) => {
        if (authChecked) notify(e.message, "error");
      });
  }, [user, reload, authChecked]);
  useEffect(() => {
    if (!user) return;
    Promise.all([api("/orders"), api("/expenses")])
      .then(([o, e]) => {
        setOrders(o);
        setExpenses(e);
      })
      .catch((e) => notify(e.message, "error"));
  }, [user, reload]);
  useEffect(() => {
    if (!user) return;
    api("/production?delivery_date=" + date)
      .then(setProduction)
      .catch((e) => notify(e.message, "error"));
  }, [user, reload, date]);
  useEffect(() => {
    if (!user) return;
    api("/reports?period=" + period)
      .then(setReport)
      .catch((e) => notify(e.message, "error"));
  }, [user, reload, period]);
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(() => setReload((n) => n + 1), 45000);
    return () => clearInterval(interval);
  }, [user]);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(id);
  }, [toast]);
  const refresh = () => setReload((n) => n + 1);
  async function logout() {
    try {
      await api("/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
      window.location.assign("/");
    }
  }
  if (!authChecked)
    return (
      <div className="splash">
        <Cookie size={46} />
        <p>Horneando tu espacio... ♡</p>
      </div>
    );
  if (page === "shop")
    return (
      <>
        <Shop
          products={products.filter((p) => p.is_active)}
          onToast={notify}
        />
        {toast && <div className={"toast " + toast.type}>{toast.message}</div>}
      </>
    );
  if (!user)
    return (
      <>
        <Login
          onSuccess={(u) => {
            setUser(u);
            setPage("dashboard");
            refresh();
          }}
          onClose={() => window.location.assign("/")}
          onToast={notify}
        />
        {toast && <div className={"toast " + toast.type}>{toast.message}</div>}
      </>
    );
  return (
    <div className="admin-app">
      <Sidebar page={page} setPage={setPage} logout={logout} user={user} />
      <div className="admin-main">
        <header className="mobile-header">
          <Brand small />
          <div>
            <button
              className="icon-btn"
              onClick={() => window.location.assign("/")}
              title="Ver menú público"
            >
              <ShoppingBag size={20} />
            </button>
            <button className="icon-btn" onClick={logout} title="Cerrar sesión">
              <LogOut size={19} />
            </button>
          </div>
        </header>
        <header className="admin-top">
          <div>
            <span>
              <span className="top-dot" /> Mi negocio está listo para crecer
            </span>
          </div>
          <div>
            <button className="top-store-link" onClick={() => window.location.assign("/")}>
              <ShoppingBag size={17} /> Ver menú público{" "}
              <ArrowUpRight size={15} />
            </button>
            <div className="avatar">AR
              {/* <img src="/logo-instagram.png" alt="logo-instagram.png" /> */}
            </div>
          </div>
        </header>
        <main className="main-content">
          {page === "dashboard" && (
            <Dashboard
              orders={orders}
              expenses={expenses}
              production={production}
              products={products}
              report={report}
              setPage={setPage}
              setDate={setDate}
            />
          )}
          {page === "orders" && (
            <Orders
              orders={orders}
              products={products}
              onRefresh={refresh}
              onToast={notify}
            />
          )}
          {page === "production" && (
            <Production
              products={products}
              date={date}
              setDate={setDate}
              production={production}
              orders={orders}
            />
          )}
          {page === "deliveries" && (
            <Deliveries
              date={date}
              setDate={setDate}
              onRefresh={refresh}
              onToast={notify}
            />
          )}
          {page === "products" && (
            <Products
              products={products}
              onRefresh={refresh}
              onToast={notify}
            />
          )}
          {page === "finances" && (
            <Finances
              expenses={expenses}
              report={report}
              period={period}
              setPeriod={setPeriod}
              onRefresh={refresh}
              onToast={notify}
            />
          )}
        </main>
        <BottomNav page={page} setPage={setPage} />
      </div>
      {toast && <div className={"toast " + toast.type}>{toast.message}</div>}
    </div>
  );
}
