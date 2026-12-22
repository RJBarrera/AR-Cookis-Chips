import os
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

load_dotenv()
raw_url = os.getenv('DATABASE_URL', '')
if not raw_url:
    raise RuntimeError('Falta DATABASE_URL en las variables de entorno.')
if raw_url.startswith('postgres://'):
    raw_url = 'postgresql://' + raw_url[len('postgres://'):]
if raw_url.startswith('postgresql://'):
    raw_url = 'postgresql+psycopg://' + raw_url[len('postgresql://'):]
engine = create_engine(raw_url, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

class Base(DeclarativeBase):
    pass

def get_db():
    with SessionLocal() as db:
        yield db
