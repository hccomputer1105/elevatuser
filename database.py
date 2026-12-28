import os
import uuid
from datetime import datetime, timedelta
from sqlalchemy import create_engine, Column, Integer, String, Text, ForeignKey
from sqlalchemy.orm import declarative_base, sessionmaker

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./elevatuvida.db")

if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql+psycopg://", 1)
elif DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace("postgresql://", "postgresql+psycopg://", 1)

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

DEFAULT_PERMISSIONS = (
    '{"wheel": true, "vision": true, "abcd": false, "library": false, '
    '"tool_ikigai": false, "tool_leadership_wheel": false, '
    '"mod_personal": true, "mod_org": false, "mod_couple": false, '
    '"mod_constellations": false, "mod_youth": false, '
    '"ex_circle": false, "ex_levels": false, "ex_focus": false, '
    '"ex_mirror": true}'
)

class Company(Base):
    __tablename__ = "companies"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    industry = Column(String(100), default="General")
    created_at = Column(String(20), default=lambda: datetime.now().strftime("%Y-%m-%d"))

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(120), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(20), default="alumno")  # 'coach', 'empresa_admin', 'alumno'
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=True)
    partner_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    is_active = Column(Integer, default=1)
    subscription_expires_at = Column(
        String(20),
        default=lambda: (datetime.now() + timedelta(days=30)).strftime("%Y-%m-%d")
    )
    token_360 = Column(String(64), unique=True, default=lambda: uuid.uuid4().hex[:16])

class UserProgress(Base):
    __tablename__ = "user_progress"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True)
    permissions = Column(Text, default=DEFAULT_PERMISSIONS)
    wheel_scores = Column(Text, default='{"CRECIMIENTO PERSONAL":0,"NEGOCIO":0,"FAMILIA":0,"SALUD":0,"AMIGOS":0,"RECREACION":0,"AMOR":0,"CONTRIBUCION":0,"FINANZAS":0,"ESPIRITUAL":0}')
    wheel_baseline = Column(Text, default="")
    vision_board = Column(Text, default="[]")
    abcd_tasks = Column(Text, default="[]")
    coaching_modules = Column(Text, default="{}")
    pn_exercises = Column(Text, default="{}")
    completed_activities = Column(Text, default="{}")
    sessions_history = Column(Text, default="[]")
    active_commitments = Column(Text, default="{}")  # { "next_date": "...", "meeting_link": "...", "items": [{"text": "...", "done": false}] }
    feedback_360 = Column(Text, default="[]")  # Lista de evaluaciones anónimas recibidas por su equipo

class DailyActivity(Base):
    __tablename__ = "daily_activities"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    area = Column(String(80), default="CRECIMIENTO PERSONAL")
    instructions = Column(Text, nullable=False)
    target_user_id = Column(Integer, nullable=True)
    target_company_id = Column(Integer, nullable=True)
    scheduled_date = Column(String(20), default=lambda: datetime.now().strftime("%Y-%m-%d"))

class LibraryResource(Base):
    __tablename__ = "library_resources"
    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(200), nullable=False)
    category = Column(String(80), default="Desarrollo Personal")
    description = Column(Text, default="")
    file_url = Column(String(500), nullable=False)
    file_name = Column(String(255), default="")
    allowed_user_ids = Column(Text, default="[]")
    is_public = Column(Integer, default=0)
    created_at = Column(String(20), default=lambda: datetime.now().strftime("%Y-%m-%d"))

def init_db():
    Base.metadata.create_all(bind=engine)