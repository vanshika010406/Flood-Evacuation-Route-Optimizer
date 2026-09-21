import os
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from dotenv import load_dotenv

load_dotenv()

# Check if the user has provided a Supabase URL
SUPABASE_URL = os.getenv("SUPABASE_DATABASE_URL")

if SUPABASE_URL:
    # Supabase / PostgreSQL configuration
    # SQLAlchemy requires 'postgresql://' not 'postgres://' if it's an older string
    if SUPABASE_URL.startswith("postgres://"):
        SUPABASE_URL = SUPABASE_URL.replace("postgres://", "postgresql://", 1)
        
    print("🚀 Connecting to Supabase PostgreSQL Database...")
    engine = create_engine(SUPABASE_URL)
else:
    # Fallback to local SQLite if no Supabase URL is found
    print("⚠️ No SUPABASE_DATABASE_URL found. Falling back to local SQLite.")
    SQLALCHEMY_DATABASE_URL = "sqlite:///./flood_evac.db"
    engine = create_engine(
        SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
    )

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

# Dependency for FastAPI
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
