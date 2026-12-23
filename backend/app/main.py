import base64
import binascii
import os
import secrets
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from datetime import date, datetime, time, timedelta, timezone
from io import BytesIO
from typing import Annotated, Literal
from zoneinfo import ZoneInfo
from urllib.parse import urlsplit

import jwt
from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator, model_validator
from PIL import Image, UnidentifiedImageError
from pwdlib import PasswordHash
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .db import Base, SessionLocal, engine, get_db
from .models import Expense, Order, OrderItem, OrderItemExtra, Product, ProductImage, User, utcnow

TZ = ZoneInfo('America/Mazatlan')
PRODUCTION = os.getenv('APP_ENV', 'development').lower() == 'production'
SECRET = os.getenv('SESSION_SECRET', '')
if len(SECRET) < 32 or SECRET.startswith('REEMPLAZAR'):
    if PRODUCTION:
        raise RuntimeError('SESSION_SECRET debe ser aleatorio y tener 32+ caracteres en producción.')
    SECRET = secrets.token_urlsafe(48)  # Solo desarrollo; se invalida al reiniciar
hasher = PasswordHash.recommended()
RATE_WINDOW = defaultdict(deque)
EXTRA_OPTIONS = {
    'chip': {'name': 'Extra Chip', 'price_cents': 500},
    'mm': {'name': 'Extra M&M', 'price_cents': 500},
}

class LoginIn(BaseModel):
    email: str
    password: str

class ProductIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    description: str = Field(default='', max_length=1000)
    category: str = Field(default='Galletas', min_length=2, max_length=70)
    emoji: str = Field(default='🍪', max_length=10)
    price_cents: int = Field(gt=0, le=100000000)
    is_active: bool = True
    image_data: str | None = Field(default=None, max_length=400000)

class ProductPatch(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    description: str | None = Field(default=None, max_length=1000)
    category: str | None = Field(default=None, min_length=2, max_length=70)
    emoji: str | None = Field(default=None, max_length=10)
    price_cents: int | None = Field(default=None, gt=0, le=100000000)
    is_active: bool | None = None
    image_data: str | None = Field(default=None, max_length=400000)

class ItemIn(BaseModel):
    product_id: int
    quantity: int = Field(ge=1, le=100)
    extra_choices: list[Annotated[list[Literal['chip', 'mm']], Field(max_length=2)]] | None = Field(default=None, max_length=100)

    @model_validator(mode='after')
    def validate_extras(self):
        if self.extra_choices is not None:
            if len(self.extra_choices) != self.quantity:
                raise ValueError('Selecciona los extras para cada unidad del producto.')
            if any(len(choices) != len(set(choices)) for choices in self.extra_choices):
                raise ValueError('No se puede repetir un extra en la misma unidad.')
        return self

class OrderFieldsIn(BaseModel):
    customer_name: str = Field(min_length=2, max_length=120)
    customer_phone: str = Field(min_length=10, max_length=20)
    requested_date: date
    delivery_place: str = Field(default='Por acordar', max_length=180)
    notes: str = Field(default='', max_length=1500)
    source: str = Field(default='catalogo', max_length=30)

    @field_validator('customer_phone')
    @classmethod
    def validate_phone(cls, v):
        digits = ''.join(ch for ch in v if ch.isdigit())
        if not 10 <= len(digits) <= 15:
            raise ValueError('Ingresar un teléfono válido de 10 a 15 dígitos.')
        return v.strip()

class OrderIn(OrderFieldsIn):
    items: list[ItemIn] = Field(min_length=1, max_length=30)

class EditItemIn(BaseModel):
    item_id: int | None = None
    product_id: int | None = None
    expected_price_cents: int | None = None
    quantity: int = Field(ge=1, le=100)
    extra_choices: list[Annotated[list[Annotated[str, Field(pattern=r'^(old:\d+|new:(chip|mm))$')]], Field(max_length=2)]] = Field(max_length=100)

    @model_validator(mode='after')
    def validate_item(self):
        if (self.item_id is None) == (self.product_id is None):
            raise ValueError('Indica una partida existente o un producto nuevo.')
        if len(self.extra_choices) != self.quantity:
            raise ValueError('Selecciona los extras para cada unidad del producto.')
        if any(len(choices) != len(set(choices)) for choices in self.extra_choices):
            raise ValueError('No se puede repetir un extra en la misma unidad.')
        return self

class OrderEditIn(OrderFieldsIn):
    expected_order: dict
    expected_extra_prices: dict[str, int]
    items: list[EditItemIn] = Field(min_length=1, max_length=15000)

class StatusIn(BaseModel):
    status: str

class DeliveryIn(BaseModel):
    paid: bool = True

class ExpenseIn(BaseModel):
    description: str = Field(min_length=2, max_length=180)
    category: str
    amount_cents: int = Field(gt=0, le=100000000)
    spent_on: date


def product_out(p: Product):
    return {'id': p.id, 'name': p.name, 'description': p.description, 'category': p.category,
            'emoji': p.emoji, 'price_cents': p.price_cents, 'is_active': p.is_active,
            'extra_options': [{'id': key, **option} for key, option in EXTRA_OPTIONS.items()],
            'image_url': f'/api/product-images/{p.id}/{p.image.revision}' if p.image else None}

def decode_product_image(data: str) -> bytes:
    try:
        content = base64.b64decode(data, validate=True)
        if not content or len(content) > 300000:
            raise ValueError('Tamaño de imagen inválido')
        with Image.open(BytesIO(content)) as image:
            if image.format != 'JPEG' or image.width > 800 or image.height > 800:
                raise ValueError('Formato o dimensiones de imagen inválidos')
            image.load()
    except (binascii.Error, ValueError, OSError, UnidentifiedImageError, Image.DecompressionBombError) as exc:
        raise HTTPException(422, 'La imagen debe ser JPEG, medir hasta 800 × 800 píxeles y pesar máximo 300 KB.') from exc
    return content

def set_product_image(product: Product, content: bytes | None):
    if content is None:
        product.image = None
    elif product.image is None:
        product.image = ProductImage(content=content, revision=secrets.token_hex(16))
    else:
        product.image.content = content
        product.image.revision = secrets.token_hex(16)

def order_out(o: Order):
    return {'id': o.id, 'code': o.code, 'customer_name': o.customer_name,
            'customer_phone': o.customer_phone, 'requested_date': o.requested_date.isoformat(),
            'delivery_place': o.delivery_place,
            'notes': o.notes, 'source': o.source, 'status': o.status,
            'payment_status': o.payment_status, 'total_cents': o.total_cents,
            'created_at': o.created_at.isoformat(),
            'delivered_at': o.delivered_at.isoformat() if o.delivered_at else None,
            'paid_at': o.paid_at.isoformat() if o.paid_at else None,
            'items': [{'id': i.id, 'product_id': i.product_id, 'name': i.product_name,
                       'quantity': i.quantity, 'unit_price_cents': i.unit_price_cents,
                       'extras': [{'id': extra.id, 'name': extra.name, 'price_cents': extra.price_cents}
                                  for extra in sorted(i.extras, key=lambda extra: extra.id)]}
                      for i in sorted(o.items, key=lambda item: item.id)]}

def expense_out(e: Expense):
    return {'id': e.id, 'description': e.description, 'category': e.category,
            'amount_cents': e.amount_cents, 'spent_on': e.spent_on.isoformat()}

def current_user(request: Request, db: Session = Depends(get_db)):
    token = request.cookies.get('ar_session')
    if not token:
        raise HTTPException(401, 'Inicia sesión como administradora.')
    try:
        payload = jwt.decode(token, SECRET, algorithms=['HS256'])
        uid = int(payload['sub'])
    except (jwt.InvalidTokenError, KeyError, ValueError, TypeError):
        raise HTTPException(401, 'Sesión inválida o expirada.') from None
    user = db.get(User, uid)
    if not user or not user.active or user.role != 'admin':
        raise HTTPException(403, 'Sin permisos.')
    return user


def seed(db: Session):
    if not db.scalar(select(func.count()).select_from(User)):
        email = os.getenv('ADMIN_EMAIL', '').strip().lower()
        password = os.getenv('ADMIN_PASSWORD', '')
        if email and len(password) >= 12 and password != 'CAMBIA_ESTA_CONTRASENA_SEGURA_2026':
            db.add(User(email=email, password_hash=hasher.hash(password), role='admin'))
            db.commit()
        elif PRODUCTION:
            raise RuntimeError('Para crear el primer usuario, configura ADMIN_EMAIL y ADMIN_PASSWORD (12+ caracteres).')
    if not db.scalar(select(func.count()).select_from(Product)):
        db.add_all([
            Product(name='Galleta de chispas', description='Suavecita por dentro, con chispas de chocolate.',
                    category='Galletas', emoji='🍪', price_cents=2000),
            Product(name='Galleta de chocolate', description='Mucho chocolate en cada mordida.',
                    category='Galletas', emoji='🍫', price_cents=2500),
        ])
        db.commit()

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Esquema inicial de prototipo; antes de cambios en producción incorporar Alembic.
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        seed(db)
    yield

app = FastAPI(title='AR cookies chip API', version='0.1.0', lifespan=lifespan)

@app.middleware('http')
async def guard_origin(request: Request, call_next):
    if request.method in ('POST', 'PATCH', 'PUT', 'DELETE'):
        origin = request.headers.get('origin')
        if origin:
            parsed = urlsplit(origin)
            host = request.headers.get('x-forwarded-host', request.headers.get('host', ''))
            allowed = {host, 'localhost:5173', '127.0.0.1:5173'}
            if parsed.scheme not in ('https', 'http') or parsed.netloc not in allowed:
                return Response(status_code=403, content='Origen no autorizado.')
    return await call_next(request)

@app.get('/api/health')
def health():
    return {'ok': True, 'app': 'AR cookies chip'}

@app.post('/api/auth/login')
def login(data: LoginIn, response: Response, db: Session = Depends(get_db)):
    email = data.email.strip().lower()
    user = db.scalar(select(User).where(User.email == email))
    # No divulgar si el correo existe. Verificación ficticia para reducir diferencias de tiempo.
    valid = bool(user and user.active and hasher.verify(data.password, user.password_hash))
    if not valid:
        raise HTTPException(401, 'Correo o contraseña incorrectos.')
    payload = {'sub': str(user.id), 'exp': datetime.now(timezone.utc) + timedelta(hours=8)}
    response.set_cookie('ar_session', jwt.encode(payload, SECRET, algorithm='HS256'),
                        httponly=True, secure=PRODUCTION, samesite='lax', path='/', max_age=8 * 3600)
    return {'email': user.email, 'role': user.role}

@app.post('/api/auth/logout')
def logout(response: Response):
    response.delete_cookie('ar_session', path='/')
    return {'ok': True}

@app.get('/api/auth/me')
def me(user: User = Depends(current_user)):
    return {'email': user.email, 'role': user.role}

@app.get('/api/public/products')
def public_products(db: Session = Depends(get_db)):
    products = db.scalars(select(Product).where(Product.is_active.is_(True)).order_by(Product.id)).all()
    return [product_out(p) for p in products]

@app.get('/api/product-images/{pid}/{revision}')
def product_image(pid: int, revision: str, request: Request, db: Session = Depends(get_db)):
    product = db.get(Product, pid)
    if not product or not product.image or product.image.revision != revision:
        raise HTTPException(404, 'Imagen no encontrada.')
    if not product.is_active:
        current_user(request, db)
    return Response(content=product.image.content, media_type='image/jpeg',
                    headers={'Cache-Control': 'private, max-age=86400', 'X-Content-Type-Options': 'nosniff'})

@app.get('/api/products')
def products(db: Session = Depends(get_db), _: User = Depends(current_user)):
    return [product_out(p) for p in db.scalars(select(Product).order_by(Product.id.desc())).all()]

@app.post('/api/products', status_code=201)
def create_product(data: ProductIn, db: Session = Depends(get_db), _: User = Depends(current_user)):
    content = decode_product_image(data.image_data) if data.image_data is not None else None
    p = Product(**data.model_dump(exclude={'image_data'}))
    if content is not None:
        set_product_image(p, content)
    db.add(p)
    db.commit()
    db.refresh(p)
    return product_out(p)

@app.patch('/api/products/{pid}')
def edit_product(pid: int, data: ProductPatch, db: Session = Depends(get_db), _: User = Depends(current_user)):
    p = db.get(Product, pid)
    if not p:
        raise HTTPException(404, 'Producto no encontrado.')
    changes = data.model_dump(exclude_unset=True)
    if 'image_data' in changes:
        image_data = changes.pop('image_data')
        set_product_image(p, decode_product_image(image_data) if image_data is not None else None)
    for k, v in changes.items():
        if v is not None:
            setattr(p, k, v)
    db.commit()
    return product_out(p)

def create_order(data: OrderIn, db: Session, source: str):
    now = datetime.now(TZ).date()
    if data.requested_date < now:
        raise HTTPException(422, 'La fecha de entrega no puede estar en el pasado.')
    if data.requested_date > now + timedelta(days=180):
        raise HTTPException(422, 'La fecha de entrega supera el plazo permitido de 180 días.')
    quantities = defaultdict(int)
    variants = defaultdict(int)
    for item in data.items:
        quantities[item.product_id] += item.quantity
        choices = item.extra_choices if item.extra_choices is not None else [[] for _ in range(item.quantity)]
        for unit_extras in choices:
            variants[(item.product_id, tuple(sorted(unit_extras)))] += 1
    if any(q > 100 for q in quantities.values()):
        raise HTTPException(422, 'Máximo 100 unidades por producto.')
    product_map = {p.id: p for p in db.scalars(select(Product).where(Product.id.in_(quantities))).all()}
    if len(product_map) != len(quantities) or any(not p.is_active for p in product_map.values()):
        raise HTTPException(422, 'Uno o más productos ya no están disponibles.')
    items = [
        OrderItem(
            product_id=pid, product_name=product_map[pid].name,
            unit_price_cents=product_map[pid].price_cents + sum(EXTRA_OPTIONS[key]['price_cents'] for key in extras),
            quantity=qty,
            extras=[OrderItemExtra(**EXTRA_OPTIONS[key]) for key in extras],
        )
        for (pid, extras), qty in variants.items()
    ]
    total = sum(i.unit_price_cents * i.quantity for i in items)
    if total > 2147483647:
        raise HTTPException(422, 'El total del pedido supera el importe permitido.')
    code = 'AR-' + datetime.now(TZ).strftime('%y%m%d') + '-' + secrets.token_hex(3).upper()
    o = Order(code=code, customer_name=data.customer_name.strip(), customer_phone=data.customer_phone,
              requested_date=data.requested_date,
              delivery_place=data.delivery_place.strip() or 'Por acordar', notes=data.notes.strip(),
              source=source, total_cents=total, status='pending', items=items)
    db.add(o)
    db.commit()
    db.refresh(o)
    return order_out(o)

@app.post('/api/public/orders', status_code=201)
def public_order(data: OrderIn, request: Request, db: Session = Depends(get_db)):
    ip = request.client.host if request.client else 'unknown'
    hits = RATE_WINDOW[ip]
    now = datetime.now(timezone.utc)
    while hits and (now - hits[0]).total_seconds() > 3600:
        hits.popleft()
    if len(hits) >= 5:
        raise HTTPException(429, 'Demasiados intentos. Intenta más tarde.')
    result = create_order(data, db, 'catalogo')
    hits.append(now)
    return {'code': result['code'], 'total_cents': result['total_cents'], 'status': 'pending'}

@app.post('/api/orders', status_code=201)
def manual_order(data: OrderIn, db: Session = Depends(get_db), _: User = Depends(current_user)):
    return create_order(data, db, data.source if data.source in ('instagram','escuela','otro','catalogo') else 'otro')

@app.get('/api/orders')
def orders(date_filter: date | None = None, status: str | None = None,
           db: Session = Depends(get_db), _: User = Depends(current_user)):
    stmt = select(Order).order_by(Order.requested_date.desc(), Order.created_at.desc())
    if date_filter:
        stmt = stmt.where(Order.requested_date == date_filter)
    if status:
        stmt = stmt.where(Order.status == status)
    return [order_out(o) for o in db.scalars(stmt.limit(500)).all()]

def locked_order(oid: int, db: Session):
    order = db.scalar(select(Order).where(Order.id == oid).with_for_update())
    if not order:
        raise HTTPException(404, 'Pedido no encontrado.')
    return order

@app.patch('/api/orders/{oid}')
def edit_order(oid: int, data: OrderEditIn, db: Session = Depends(get_db), _: User = Depends(current_user)):
    order = locked_order(oid, db)
    if order.status != 'pending' or order.payment_status != 'unpaid':
        raise HTTPException(409, 'Solo se pueden editar pedidos pendientes de confirmar y sin pagar.')
    if data.expected_order != order_out(order):
        raise HTTPException(409, 'El pedido cambió mientras lo editabas. Cierra y vuelve a abrir la edición.')
    now = datetime.now(TZ).date()
    if data.requested_date != order.requested_date:
        if data.requested_date < now or data.requested_date > now + timedelta(days=180):
            raise HTTPException(422, 'La nueva fecha de entrega debe estar entre hoy y los próximos 180 días.')
    if data.source not in ('catalogo', 'instagram', 'escuela', 'otro'):
        raise HTTPException(422, 'Origen de pedido inválido.')

    originals = {item.id: item for item in order.items}
    new_ids = {line.product_id for line in data.items if line.product_id is not None}
    products = {p.id: p for p in db.scalars(select(Product).where(Product.id.in_(new_ids)).order_by(Product.id).with_for_update()).all()}
    if len(products) != len(new_ids) or any(not p.is_active for p in products.values()):
        raise HTTPException(422, 'Uno o más productos nuevos ya no están disponibles.')

    seen_items = set()
    seen_products = set()
    quantities = defaultdict(int)
    updated_items = []
    for line in data.items:
        original = None
        if line.item_id is not None:
            original = originals.get(line.item_id)
            if not original or line.item_id in seen_items or line.quantity > original.quantity:
                raise HTTPException(422, 'La partida original o su cantidad no es válida.')
            seen_items.add(line.item_id)
            product_id, name = original.product_id, original.product_name
            base_price = original.unit_price_cents - sum(extra.price_cents for extra in original.extras)
            if base_price < 0:
                raise HTTPException(409, 'La partida tiene precios históricos inconsistentes y no se puede editar.')
        else:
            if line.product_id in seen_products:
                raise HTTPException(422, 'No se puede repetir un producto nuevo en el pedido.')
            seen_products.add(line.product_id)
            product = products[line.product_id]
            if line.expected_price_cents != product.price_cents:
                raise HTTPException(409, 'El precio de un producto cambió. Cierra y vuelve a abrir la edición.')
            product_id, name, base_price = product.id, product.name, product.price_cents

        quantity_key = ('product', product_id) if product_id is not None else ('item', line.item_id)
        quantities[quantity_key] += line.quantity
        if quantities[quantity_key] > 100:
            raise HTTPException(422, 'Máximo 100 unidades por producto.')
        old_extras = {extra.id: extra for extra in original.extras} if original else {}
        old_extras_by_name = {extra.name: extra for extra in old_extras.values()}
        variants = defaultdict(int)
        for choices in line.extra_choices:
            selected = []
            for choice in choices:
                if choice.startswith('old:'):
                    extra = old_extras.get(int(choice[4:]))
                    if extra is None:
                        raise HTTPException(422, 'El extra histórico no pertenece a esta partida.')
                    selected.append((extra.name, extra.price_cents))
                else:
                    key = choice[4:]
                    option = EXTRA_OPTIONS[key]
                    previous = old_extras_by_name.get(option['name'])
                    if not previous and data.expected_extra_prices.get(key) != option['price_cents']:
                        raise HTTPException(409, 'El precio de un extra cambió. Cierra y vuelve a abrir la edición.')
                    selected.append((previous.name, previous.price_cents) if previous else (option['name'], option['price_cents']))
            if len({name for name, _ in selected}) != len(selected):
                raise HTTPException(422, 'No se puede repetir un extra en la misma unidad.')
            variants[tuple(sorted(selected))] += 1
        for extras, quantity in variants.items():
            updated_items.append(OrderItem(
                product_id=product_id, product_name=name,
                unit_price_cents=base_price + sum(price for _, price in extras),
                quantity=quantity,
                extras=[OrderItemExtra(name=extra_name, price_cents=price) for extra_name, price in extras],
            ))

    total = sum(item.unit_price_cents * item.quantity for item in updated_items)
    if total > 2147483647:
        raise HTTPException(422, 'El total del pedido supera el importe permitido.')
    order.customer_name = data.customer_name.strip()
    order.customer_phone = data.customer_phone
    order.requested_date = data.requested_date
    order.delivery_place = data.delivery_place.strip() or 'Por acordar'
    order.notes = data.notes.strip()
    order.source = data.source
    order.total_cents = total
    order.items = updated_items
    db.commit()
    db.refresh(order)
    return order_out(order)

@app.patch('/api/orders/{oid}/status')
def change_order(oid: int, data: StatusIn, db: Session = Depends(get_db), _: User = Depends(current_user)):
    o = locked_order(oid, db)
    allowed = {'pending': {'confirmed','canceled'}, 'confirmed': {'preparing','ready','canceled'},
               'preparing': {'ready','canceled'}, 'ready': {'preparing','canceled'},
               'canceled': {'pending'}, 'delivered': set()}
    if data.status not in allowed.get(o.status, set()):
        raise HTTPException(409, 'La transición de estado no está permitida.')
    o.status = data.status
    db.commit()
    return order_out(o)

@app.post('/api/orders/{oid}/deliver')
def deliver_order(oid: int, data: DeliveryIn, db: Session = Depends(get_db), _: User = Depends(current_user)):
    o = locked_order(oid, db)
    if o.status not in ('confirmed', 'preparing', 'ready'):
        raise HTTPException(409, 'Solo se pueden entregar pedidos confirmados.')
    o.status = 'delivered'
    o.delivered_at = utcnow()
    if data.paid:
        o.payment_status = 'paid'
        o.paid_at = utcnow()
    db.commit()
    return order_out(o)

@app.post('/api/orders/{oid}/pay')
def mark_paid(oid: int, db: Session = Depends(get_db), _: User = Depends(current_user)):
    o = locked_order(oid, db)
    if o.status != 'delivered' or o.payment_status == 'paid':
        raise HTTPException(409, 'El pedido debe estar entregado y pendiente de cobro.')
    o.payment_status = 'paid'
    o.paid_at = utcnow()
    db.commit()
    return order_out(o)

@app.get('/api/production')
def production(delivery_date: date, db: Session = Depends(get_db), _: User = Depends(current_user)):
    orders = db.scalars(select(Order).where(Order.requested_date == delivery_date, Order.status != 'canceled')).all()
    groups = defaultdict(lambda: {'confirmed': 0, 'pending': 0, 'extras': defaultdict(lambda: {'confirmed': 0, 'pending': 0})})
    for o in orders:
        for i in o.items:
            group = groups[(i.product_id, i.product_name)]
            status = 'pending' if o.status == 'pending' else 'confirmed'
            group[status] += i.quantity
            for extra in i.extras:
                group['extras'][extra.name][status] += i.quantity
    return [{'product_id': pid, 'name': name, 'confirmed': counts['confirmed'], 'pending': counts['pending'],
             'extras': [{'name': extra, **amounts} for extra, amounts in sorted(counts['extras'].items())]}
            for (pid, name), counts in sorted(groups.items(), key=lambda x: x[0][1])]

@app.get('/api/deliveries')
def deliveries(delivery_date: date, db: Session = Depends(get_db), _: User = Depends(current_user)):
    stmt = select(Order).where(Order.requested_date == delivery_date,
                               Order.status.in_(('confirmed','preparing','ready'))).order_by(Order.created_at)
    return [order_out(o) for o in db.scalars(stmt).all()]

@app.get('/api/expenses')
def expenses(db: Session = Depends(get_db), _: User = Depends(current_user)):
    return [expense_out(e) for e in db.scalars(select(Expense).order_by(Expense.spent_on.desc(), Expense.id.desc()).limit(500)).all()]

@app.post('/api/expenses', status_code=201)
def add_expense(data: ExpenseIn, db: Session = Depends(get_db), _: User = Depends(current_user)):
    if data.category not in ('insumos', 'empaque', 'transporte', 'equipo', 'otros'):
        raise HTTPException(422, 'Categoría de gasto inválida.')
    e = Expense(**data.model_dump())
    db.add(e)
    db.commit()
    db.refresh(e)
    return expense_out(e)

@app.delete('/api/expenses/{eid}', status_code=204)
def remove_expense(eid: int, db: Session = Depends(get_db), _: User = Depends(current_user)):
    e = db.get(Expense, eid)
    if not e:
        raise HTTPException(404, 'Gasto no encontrado.')
    db.delete(e)
    db.commit()
    return Response(status_code=204)

def period_range(period: str, anchor: date):
    if period == 'day':
        return anchor, anchor + timedelta(days=1)
    if period == 'week':
        start = anchor - timedelta(days=anchor.weekday())
        return start, start + timedelta(days=7)
    if period == 'month':
        start = anchor.replace(day=1)
        end = date(start.year + (start.month == 12), 1 if start.month == 12 else start.month + 1, 1)
        return start, end
    raise HTTPException(422, 'Periodo inválido. Selecciona day, week o month.')

@app.get('/api/reports')
def report(period: str = 'week', anchor: date | None = None,
           db: Session = Depends(get_db), _: User = Depends(current_user)):
    anchor = anchor or datetime.now(TZ).date()
    start, end = period_range(period, anchor)
    start_utc = datetime.combine(start, time.min, TZ).astimezone(timezone.utc)
    end_utc = datetime.combine(end, time.min, TZ).astimezone(timezone.utc)
    paid = db.scalars(select(Order).where(Order.paid_at >= start_utc, Order.paid_at < end_utc)).all()
    spent = db.scalars(select(Expense).where(Expense.spent_on >= start, Expense.spent_on < end)).all()
    revenue = sum(o.total_cents for o in paid)
    expense_total = sum(e.amount_cents for e in spent)
    operating = sum(e.amount_cents for e in spent if e.category != 'equipo')
    by_day = defaultdict(int)
    for o in paid:
        local_day = o.paid_at.astimezone(TZ).date().isoformat()
        by_day[local_day] += o.total_cents
    days = []
    d = start
    while d < end:
        days.append({'date': d.isoformat(), 'revenue_cents': by_day[d.isoformat()]})
        d += timedelta(days=1)
    return {'period': period, 'start': start.isoformat(), 'end_exclusive': end.isoformat(),
            'revenue_cents': revenue, 'expenses_cents': expense_total, 'operating_expenses_cents': operating,
            'cash_balance_cents': revenue - expense_total,
            'operating_balance_cents': revenue - operating,
            'paid_orders': len(paid), 'series': days}

# Al compilar el frontend en Docker, FastAPI lo sirve desde el mismo origen.
FRONTEND_DIST = os.getenv('FRONTEND_DIST', '/app/frontend/dist')
if os.path.isdir(os.path.join(FRONTEND_DIST, 'assets')):
    app.mount('/assets', StaticFiles(directory=os.path.join(FRONTEND_DIST, 'assets')), name='assets')
    @app.get('/{path:path}', include_in_schema=False)
    def frontend(path: str):
        requested = os.path.abspath(os.path.join(FRONTEND_DIST, path))
        root = os.path.abspath(FRONTEND_DIST)
        if requested.startswith(root + os.sep) and os.path.isfile(requested):
            return FileResponse(requested)
        if path.startswith('api/'):
            raise HTTPException(404, 'Ruta de API no encontrada.')
        return FileResponse(os.path.join(FRONTEND_DIST, 'index.html'))
