import React, { useEffect, useMemo, useRef, useState } from "react";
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
function ProductPicture({ product, className = "" }) {
  return product.image_url ? (
    <img className={className} src={product.image_url} alt={`Foto de ${product.name}`} loading="lazy" decoding="async" />
  ) : (
    <span className={className}>{product.emoji || "🍪"}</span>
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
  const qty = Object.values(cart).reduce((a, b) => a + b, 0);
  const total = products.reduce(
    (sum, p) => sum + p.price_cents * (cart[p.id] || 0),
    0,
  );
  const change = (id, delta) =>
    setCart((old) => ({
      ...old,
      [id]: Math.min(100, Math.max(0, (old[id] || 0) + delta)),
    }));
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const result = await api("/public/orders", {
        method: "POST",
        data: {
          ...form,
          items: Object.entries(cart)
            .filter(([, q]) => q > 0)
            .map(([id, quantity]) => ({ product_id: Number(id), quantity })),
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
                        {cart[p.id] > 0 && (
                          <>
                            <button
                              onClick={() => change(p.id, -1)}
                              aria-label={"Quitar " + p.name}
                            >
                              <Minus size={15} />
                            </button>
                            <b>{cart[p.id]}</b>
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
                .filter((p) => cart[p.id] > 0)
                .map((p) => (
                  <div className="cart-line" key={p.id}>
                    <span className="cart-line-emoji"><ProductPicture product={p} /></span>
                    <div>
                      <strong>{p.name}</strong>
                      <small>
                        {cart[p.id]} × {money(p.price_cents)}
                      </small>
                    </div>
                    <b>{money(p.price_cents * cart[p.id])}</b>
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
              <Input
                required
                label="Fecha que lo necesitas"
                fieldClassName="checkout-date"
                type="date"
                min={today()}
                value={form.requested_date}
                onChange={(e) =>
                  setForm({ ...form, requested_date: e.target.value })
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
                        .map((x) => `${x.quantity} ${x.name}`)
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
  const add = (id, delta) =>
    setCart((old) => ({
      ...old,
      [id]: Math.max(0, Math.min(100, (old[id] || 0) + delta)),
    }));
  const sum = products.reduce(
    (s, p) => s + (cart[p.id] || 0) * p.price_cents,
    0,
  );
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/orders", {
        method: "POST",
        data: {
          ...form,
          items: Object.entries(cart)
            .filter(([, qty]) => qty > 0)
            .map(([product_id, quantity]) => ({
              product_id: Number(product_id),
              quantity,
            })),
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
          <Input
            required
            label="Fecha de entrega"
            fieldClassName="manual-order-date"
            type="date"
            min={today()}
            value={form.requested_date}
            onChange={(e) =>
              setForm({ ...form, requested_date: e.target.value })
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
                <div key={p.id}>
                  <span>
                    <ProductPicture product={p} className="order-product-image" /> {p.name} <small>{money(p.price_cents)}</small>
                  </span>
                  <div className="counter">
                    <button type="button" onClick={() => add(p.id, -1)}>
                      <Minus size={16} />
                    </button>
                    <b>{cart[p.id] || 0}</b>
                    <button type="button" onClick={() => add(p.id, 1)}>
                      <Plus size={16} />
                    </button>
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
function Orders({ orders, products, onRefresh, onToast }) {
  const [filter, setFilter] = useState("all");
  const [newOrder, setNewOrder] = useState(false);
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
                <div className="order-detail">
                  <small>Pedido</small>
                  <strong>
                    {o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
                  </strong>
                </div>
                <div className="order-detail">
                  <small>Total</small>
                  <strong>{money(o.total_cents)}</strong>
                </div>
                <div className="order-actions">
                  <Status value={o.status} />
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
                      onClick={() => {
                        if (window.confirm("¿Cancelar este pedido?"))
                          change(o, "canceled");
                      }}
                    >
                      <X size={15} />
                    </button>
                  )}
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
          <label className="date-control">
            <CalendarDays size={17} />
            <input
              aria-label="Fecha de producción"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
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
          <label className="date-control">
            <CalendarDays size={17} />
            <input
              type="date"
              aria-label="Fecha de entregas"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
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
                    {item.quantity} × {item.name}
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
            className={"admin-product " + (!p.is_active ? "inactive" : "")}
            key={p.id}
          >
            <div className={"admin-prod-cover color-" + (i % 4)}>
              <ProductPicture product={p} className={p.image_url ? "product-photo" : ""} />
            </div>
            <div className="admin-prod-body">
              <div>
                <Pill tone={p.is_active ? "mint" : "gray"}>
                  {p.is_active ? "En el menú" : "Oculto"}
                </Pill>
                <span className="admin-prod-cat">{p.category}</span>
              </div>
              <h3>{p.name}</h3>
              <p>{p.description}</p>
              <div className="admin-prod-bottom">
                <strong>{money(p.price_cents)}</strong>
                <div>
                  <button onClick={() => open(p)}>Editar</button>
                  <button onClick={() => toggle(p)}>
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
            <Input
              label="Fecha del gasto"
              type="date"
              required
              value={form.spent_on}
              onChange={(e) => setForm({ ...form, spent_on: e.target.value })}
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
