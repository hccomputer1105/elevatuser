from fastapi.responses import JSONResponse
import os
import json
import uuid
import shutil
from datetime import datetime, timedelta
from fastapi import FastAPI, Request, Form, Depends, HTTPException, UploadFile, File
from fastapi.responses import HTMLResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from starlette.middleware.sessions import SessionMiddleware
from sqlalchemy.orm import Session
from passlib.context import CryptContext
from database import SessionLocal, init_db, Company, User, UserProgress, DailyActivity, LibraryResource, DEFAULT_PERMISSIONS

os.makedirs("uploads", exist_ok=True)

app = FastAPI(title="ElevaTuVida · Método Cañongo")

app.mount("/static", StaticFiles(directory="static"), name="static")
app.add_middleware(SessionMiddleware, secret_key=os.getenv("SECRET_KEY", "clave-elevatuvida-2026"))
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")
templates = Jinja2Templates(directory="templates")
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

init_db()

LEAD_COMPETENCIES = [
    "Visión Estratégica", "Delegación y Empoderamiento", "Inteligencia Emocional",
    "Comunicación Ejecutiva", "Gestión de Conflictos", "Innovación y Cambio",
    "Ejecución y Resultados", "Desarrollo de Talento"
]

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def get_current_user(request: Request, db: Session = Depends(get_db)):
    user_id = request.session.get("user_id")
    if not user_id:
        return None
    return db.query(User).filter(User.id == user_id).first()

def check_subscription_status(user: User):
    if user.role == "coach":
        return True, 9999, "Ilimitado"
    expires_str = user.subscription_expires_at or datetime.now().strftime("%Y-%m-%d")
    try:
        exp_date = datetime.strptime(expires_str, "%Y-%m-%d").date()
    except ValueError:
        exp_date = datetime.now().date()
    days_left = (exp_date - datetime.now().date()).days
    is_valid = (user.is_active == 1) and (days_left >= 0)
    return is_valid, days_left, expires_str

def seed_initial_content(db: Session):
    if db.query(DailyActivity).count() == 0:
        db.add(
            DailyActivity(
                title="Día 1: Diagnóstico Inicial y Enfoque",
                area="CRECIMIENTO PERSONAL",
                instructions="Explora tus herramientas habilitadas en el menú izquierdo, completa tu autoevaluación y escribe aquí cuál es tu principal objetivo para esta semana."
            )
        )
        db.commit()

@app.get("/", response_class=HTMLResponse)
def home(request: Request, db: Session = Depends(get_db)):
    user = get_current_user(request, db)
    if user:
        return RedirectResponse(url="/dashboard", status_code=303)
    return templates.TemplateResponse(request=request, name="login.html", context={"error": None})

@app.post("/register")
def register(
    request: Request, full_name: str = Form(...), email: str = Form(...),
    password: str = Form(...), phone: str = Form(""), db: Session = Depends(get_db)
):
    if db.query(User).filter(User.email == email).first():
        return templates.TemplateResponse(request=request, name="login.html", context={"error": "Ese correo ya está registrado."})

    seed_initial_content(db)
    is_first = db.query(User).count() == 0
    new_user = User(
        full_name=full_name,
        email=email,
        hashed_password=pwd_context.hash(password),
        role="coach" if is_first else "alumno",
        is_active=1,
        subscription_expires_at=(datetime.now() + timedelta(days=30)).strftime("%Y-%m-%d"),
        token_360=uuid.uuid4().hex[:16]
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    db.add(UserProgress(user_id=new_user.id, permissions=DEFAULT_PERMISSIONS))
    db.commit()

    try:
        dash_url = str(request.base_url).rstrip("/") + "/dashboard"
        _send_welcome_email(new_user.email, new_user.full_name, dash_url)
    except Exception:
        pass

    request.session["user_id"] = new_user.id
    return RedirectResponse(url="/dashboard", status_code=303)

@app.post("/login")
def login(request: Request, email: str = Form(...), password: str = Form(...), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == email).first()
    if not user or not pwd_context.verify(password, user.hashed_password):
        return templates.TemplateResponse(request=request, name="login.html", context={"error": "Correo o contraseña incorrectos."})
    if not user.token_360:
        user.token_360 = uuid.uuid4().hex[:16]
        db.commit()
    request.session["user_id"] = user.id
    return RedirectResponse(url="/dashboard", status_code=303)

# === RECUPERACIÓN DE CONTRASEÑA PARA PARTICIPANTES ===
def _send_email(to_email: str, subject: str, body_text: str, body_html: str = ""):
    import os, smtplib
    from email.mime.text import MIMEText
    from email.mime.multipart import MIMEMultipart

    host = os.environ.get("SMTP_HOST", "").strip()
    user = os.environ.get("SMTP_USER", "").strip()
    pwd = os.environ.get("SMTP_PASS", "").strip()
    port = int(os.environ.get("SMTP_PORT", "587") or 587)
    sender = os.environ.get("SMTP_FROM", "").strip() or user

    if not (host and user and pwd):
        return False

    if body_html:
        msg = MIMEMultipart("alternative")
        msg.attach(MIMEText(body_text, "plain", "utf-8"))
        msg.attach(MIMEText(body_html, "html", "utf-8"))
    else:
        msg = MIMEText(body_text, "plain", "utf-8")

    msg["Subject"] = subject
    msg["From"] = sender
    msg["To"] = to_email

    if port == 465:
        with smtplib.SMTP_SSL(host, port, timeout=12) as server:
            server.login(user, pwd)
            server.sendmail(sender, [to_email], msg.as_string())
    else:
        with smtplib.SMTP(host, port, timeout=12) as server:
            server.starttls()
            server.login(user, pwd)
            server.sendmail(sender, [to_email], msg.as_string())
    return True


def _render_email_template(subject_title: str, content_html: str, footer_note: str = ""):
    import os
    sender_name = os.environ.get("EMAIL_SENDER_NAME", "ElevaTuVida · Método Cañongo").strip()
    sender_subtitle = os.environ.get("EMAIL_SENDER_SUBTITLE", "Plataforma de Coaching y Desarrollo Personal").strip()
    banner_url = os.environ.get("EMAIL_BANNER_URL", "").strip()
    sig_name = os.environ.get("EMAIL_SIGNATURE_NAME", "Héctor Cañongo").strip()
    sig_role = os.environ.get("EMAIL_SIGNATURE_ROLE", "Coach y Fundador · ElevaTuVida").strip()
    sig_contact = os.environ.get("EMAIL_SIGNATURE_CONTACT", "elevatuser.onrender.com").strip()

    banner_html = ""
    if banner_url:
        banner_html = f"""
        <div style="width:100%;overflow:hidden;border-bottom:1px solid #d5e2de;background:#0f2429;">
          <img src="{banner_url}" alt="{sender_name}" style="display:block;width:100%;max-height:190px;object-fit:cover;border:0;" />
        </div>
        """

    note_html = f'<p style="font-size:12px;color:#627a7d;margin:14px 0 0 0;">{footer_note}</p>' if footer_note else ""

    return f"""
    <div style="background:#f2f6f5;padding:24px 12px;font-family:Arial,Helvetica,sans-serif;color:#13282c;">
      <div style="max-width:580px;margin:0 auto;background:#ffffff;border:1px solid #d5e2de;border-radius:14px;overflow:hidden;box-shadow:0 6px 20px rgba(19,40,44,0.06);">
        <!-- CABECERA DEL REMITENTE -->
        <div style="background:linear-gradient(135deg,#13282c 0%,#1d6f8a 100%);padding:18px 24px;color:#ffffff;">
          <div style="font-size:11px;font-weight:bold;letter-spacing:1.2px;text-transform:uppercase;color:#a8dcd2;">
            {sender_subtitle}
          </div>
          <div style="font-size:20px;font-weight:bold;margin-top:4px;">
            {sender_name}
          </div>
        </div>

        <!-- IMAGEN / BANNER OPCIONAL -->
        {banner_html}

        <!-- CUERPO DEL CORREO -->
        <div style="padding:26px 24px;line-height:1.55;font-size:14px;color:#1c363e;">
          <h2 style="margin:0 0 14px 0;font-size:18px;color:#13282c;">{subject_title}</h2>
          {content_html}
          {note_html}
        </div>

        <!-- FIRMA -->
        <div style="background:#f6faf9;border-top:1px solid #dce8e4;padding:18px 24px;font-size:13px;color:#355054;">
          <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.8px;color:#627a7d;margin-bottom:6px;">
            Con aprecio,
          </div>
          <div style="font-size:15px;font-weight:bold;color:#13282c;">{sig_name}</div>
          <div style="color:#1d6f8a;font-weight:bold;margin-top:2px;">{sig_role}</div>
          <div style="color:#5b7477;font-size:12px;margin-top:4px;">{sig_contact}</div>
        </div>
      </div>
    </div>
    """


def _send_welcome_email(to_email: str, full_name: str, dashboard_url: str = ""):
    name = (full_name or to_email).strip()
    link_line = f"\nPuedes ingresar aquí: {dashboard_url}\n" if dashboard_url else ""
    body_text = (
        f"¡Hola {name}!\n\n"
        "Bienvenido/a a ElevaTuVida. Tu cuenta ha sido creada exitosamente.\n"
        "Ya tienes habilitados tus módulos iniciales: Rueda de la Vida, Mapa de Vida, "
        "Desarrollo Personal y Ejercicio del Espejo.\n"
        f"{link_line}\n"
        "¡Mucho éxito en tu proceso!\n"
        "ElevaTuVida · Método Cañongo"
    )
    btn_html = (
        f'<p style="margin:22px 0;"><a href="{dashboard_url}" '
        'style="display:inline-block;background:#2e7d6f;color:#ffffff;padding:11px 22px;border-radius:8px;'
        'text-decoration:none;font-weight:bold;font-size:14px;">Ingresar a mi espacio</a></p>'
        if dashboard_url else ""
    )
    content_html = f"""
      <p style="margin:0 0 12px 0;">Hola <strong>{name}</strong>,</p>
      <p style="margin:0 0 12px 0;">Tu cuenta ha sido creada con éxito. Ya tienes habilitados tus módulos iniciales para comenzar tu proceso:</p>
      <ul style="margin:0 0 14px 0;padding-left:20px;line-height:1.75;">
        <li>Rueda de la Vida</li>
        <li>Mapa de Vida</li>
        <li>Desarrollo Personal</li>
        <li>Ejercicio del Espejo</li>
      </ul>
      {btn_html}
    """
    body_html = _render_email_template(
        f"¡Bienvenido/a a ElevaTuVida, {name}!",
        content_html,
        "Si no creaste esta cuenta, puedes ignorar este mensaje."
    )
    return _send_email(to_email, "¡Bienvenido/a a ElevaTuVida!", body_text, body_html)


def _send_reset_email(to_email: str, code: str, full_name: str):
    name = (full_name or to_email).strip()
    body_text = (
        f"Hola {name},\n\n"
        "Recibimos una solicitud para restablecer tu contraseña en ElevaTuVida.\n"
        f"Tu código de verificación es: {code}\n\n"
        "Este código vence en 30 minutos. Si no solicitaste este cambio, ignora este correo."
    )
    content_html = f"""
      <p style="margin:0 0 12px 0;">Hola <strong>{name}</strong>,</p>
      <p style="margin:0 0 12px 0;">Recibimos una solicitud para restablecer tu contraseña en <strong>ElevaTuVida</strong>. Usa este código de verificación:</p>
      <div style="background:#f4faf8;border:2px dashed #2e7d6f;border-radius:10px;padding:16px;text-align:center;font-size:30px;font-weight:bold;letter-spacing:8px;color:#13282c;margin:18px 0;">
        {code}
      </div>
      <p style="margin:0;">Este código vence en <strong>30 minutos</strong>.</p>
    """
    body_html = _render_email_template(
        "Recuperación de contraseña",
        content_html,
        "Si no solicitaste este cambio, ignora este correo; tu cuenta sigue segura."
    )
    return _send_email(to_email, "Código de recuperación · ElevaTuVida", body_text, body_html)


@app.post("/api/auth/request-reset")
async def auth_request_reset(request: Request, db: Session = Depends(get_db)):
    try:
        import random
        from datetime import datetime as dt_now, timedelta
        data = await request.json()
        email = (data.get("email") or "").strip().lower()
        if not email:
            return JSONResponse({"error": "Ingresa tu correo electrónico."}, status_code=400)

        target = db.query(User).filter(User.email.ilike(email)).first()
        if not target:
            return JSONResponse({"error": "No encontramos una cuenta con ese correo."}, status_code=404)

        code = str(random.randint(100000, 999999))
        expires = (dt_now.now() + timedelta(minutes=30)).isoformat()

        prog = db.query(UserProgress).filter(UserProgress.user_id == target.id).first()
        if not prog:
            prog = UserProgress(user_id=target.id, active_commitments="{}", sessions_history="[]")
            db.add(prog)
            db.commit()
            db.refresh(prog)

        comm = json.loads(prog.active_commitments) if prog.active_commitments else {}
        comm["password_reset"] = {"code": code, "expires_at": expires}
        prog.active_commitments = json.dumps(comm)
        db.commit()

        sent_email = False
        mail_err = ""
        try:
            sent_email = _send_reset_email(target.email, code, getattr(target, "full_name", ""))
            if not sent_email:
                mail_err = "Falta alguna variable SMTP (SMTP_HOST, SMTP_USER o SMTP_PASS)."
        except Exception as _me:
            sent_email = False
            mail_err = f"{type(_me).__name__}: {_me}"
            print("ERROR SMTP:", mail_err)

        if sent_email:
            return {"status": "ok", "email_sent": True, "message": "Enviamos un código de 6 dígitos a tu correo."}
        return {
            "status": "ok",
            "email_sent": False,
            "debug_error": mail_err,
            "message": "Se generó tu solicitud. Como el correo automático no pudo enviarse, pídele al Administrador tu código de recuperación (o que te asigne una clave temporal)."
        }
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.post("/api/auth/reset-password")
async def auth_reset_password(request: Request, db: Session = Depends(get_db)):
    try:
        from datetime import datetime as dt_now
        data = await request.json()
        email = (data.get("email") or "").strip().lower()
        code = (data.get("code") or "").strip()
        new_password = (data.get("new_password") or "").strip()

        if not email or not code or len(new_password) < 6:
            return JSONResponse({"error": "Completa correo, código y una contraseña de al menos 6 caracteres."}, status_code=400)

        target = db.query(User).filter(User.email.ilike(email)).first()
        if not target:
            return JSONResponse({"error": "Cuenta no encontrada."}, status_code=404)

        prog = db.query(UserProgress).filter(UserProgress.user_id == target.id).first()
        comm = json.loads(prog.active_commitments) if (prog and prog.active_commitments) else {}
        pr = comm.get("password_reset") or {}
        if not pr or str(pr.get("code")) != code:
            return JSONResponse({"error": "Código inválido."}, status_code=400)

        try:
            exp = dt_now.fromisoformat(pr.get("expires_at", ""))
            if dt_now.now() > exp:
                return JSONResponse({"error": "El código ha vencido. Solicita uno nuevo."}, status_code=400)
        except Exception:
            pass

        target.hashed_password = pwd_context.hash(new_password)
        comm.pop("password_reset", None)
        prog.active_commitments = json.dumps(comm)
        db.commit()
        return {"status": "ok", "message": "Contraseña actualizada. Ya puedes iniciar sesión."}
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.post("/api/coach/reset-student-password")
async def coach_reset_student_password(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user or user.role != "coach":
            return JSONResponse({"error": "No autorizado"}, status_code=403)
        data = await request.json()
        email = (data.get("email") or "").strip().lower()
        new_password = (data.get("new_password") or "").strip()

        target = db.query(User).filter(User.email.ilike(email)).first()
        if not target:
            return JSONResponse({"error": "Participante no encontrado."}, status_code=404)

        if new_password:
            if len(new_password) < 6:
                return JSONResponse({"error": "La clave debe tener al menos 6 caracteres."}, status_code=400)
            target.hashed_password = pwd_context.hash(new_password)
            db.commit()
            return {"status": "ok", "message": f"Clave actualizada para {target.email}."}

        import random
        from datetime import datetime as dt_now, timedelta
        code = str(random.randint(100000, 999999))
        expires = (dt_now.now() + timedelta(minutes=30)).isoformat()
        prog = db.query(UserProgress).filter(UserProgress.user_id == target.id).first()
        if not prog:
            prog = UserProgress(user_id=target.id, active_commitments="{}", sessions_history="[]")
            db.add(prog)
            db.commit()
            db.refresh(prog)
        comm = json.loads(prog.active_commitments) if prog.active_commitments else {}
        comm["password_reset"] = {"code": code, "expires_at": expires}
        prog.active_commitments = json.dumps(comm)
        db.commit()
        return {"status": "ok", "code": code, "message": f"Código de recuperación (válido 30 min): {code}"}
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.get("/logout")
def logout(request: Request):
    request.session.clear()
    return RedirectResponse(url="/", status_code=303)

# --- RUTA PÚBLICA DE EVALUACIÓN 360° (SIN LOGIN PARA EQUIPOS B2B) ---

@app.get("/360/{token}", response_class=HTMLResponse)
def view_360_form(token: str, request: Request, db: Session = Depends(get_db)):
    target = db.query(User).filter(User.token_360 == token).first()
    if not target:
        raise HTTPException(status_code=404, detail="Enlace 360° no válido")
    return templates.TemplateResponse(request=request, name="eval360.html", context={"target_user": target, "submitted": False})

@app.post("/360/{token}", response_class=HTMLResponse)
async def submit_360_form(token: str, request: Request, db: Session = Depends(get_db)):
    target = db.query(User).filter(User.token_360 == token).first()
    if not target:
        raise HTTPException(status_code=404, detail="Enlace 360° no válido")

    form_data = await request.form()
    scores_map = {}
    for idx, comp in enumerate(LEAD_COMPETENCIES):
        scores_map[comp] = int(form_data.get(f"score_{idx}", 7))

    prog = db.query(UserProgress).filter(UserProgress.user_id == target.id).first()
    fb_list = json.loads(prog.feedback_360) if prog and prog.feedback_360 else []
    fb_list.append({
        "date": datetime.now().strftime("%Y-%m-%d"),
        "scores": scores_map,
        "strength": form_data.get("strength", ""),
        "improvement": form_data.get("improvement", "")
    })
    prog.feedback_360 = json.dumps(fb_list)
    db.commit()
    return templates.TemplateResponse(request=request, name="eval360.html", context={"target_user": target, "submitted": True})

@app.post("/api/student/update-phone")
async def student_update_phone(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        data = await request.json()
        phone = str(data.get("phone") or "").strip()

        from sqlalchemy import text as sa_text
        try:
            db.execute(sa_text("ALTER TABLE users ADD COLUMN phone TEXT DEFAULT ''"))
            db.commit()
        except Exception:
            db.rollback()

        if hasattr(user, "phone"):
            user.phone = phone
        else:
            db.execute(sa_text("UPDATE users SET phone = :phone WHERE id = :uid"), {"phone": phone, "uid": user.id})
        db.commit()
        return {"status": "ok", "phone": phone}
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)



@app.get("/dashboard", response_class=HTMLResponse)
def dashboard(request: Request, db: Session = Depends(get_db)):
    user = get_current_user(request, db)
    if not user:
        return RedirectResponse(url="/", status_code=303)

    is_valid, days_left, expires_str = check_subscription_status(user)
    if not is_valid:
        return templates.TemplateResponse(request=request, name="suspended.html", context={"user": user, "expires_at": expires_str, "days_left": days_left})

    seed_initial_content(db)
    progress = db.query(UserProgress).filter(UserProgress.user_id == user.id).first()

    all_true_perms = {
        "wheel": True, "vision": True, "abcd": True, "library": True,
        "tool_ikigai": True, "tool_leadership_wheel": True,
        "mod_personal": True, "mod_org": True, "mod_couple": True,
        "mod_constellations": True, "mod_youth": True,
        "ex_circle": True, "ex_levels": True, "ex_focus": True
    }
    if user.role == "coach":
        user_perms = all_true_perms
    else:
        raw_p = json.loads(progress.permissions) if progress and progress.permissions else {}
        user_perms = {**json.loads(DEFAULT_PERMISSIONS), **raw_p}

    all_activities = db.query(DailyActivity).order_by(DailyActivity.id.desc()).all()
    visible_activities = all_activities if user.role == "coach" else [
        a for a in all_activities
        if (a.target_user_id is None and a.target_company_id is None)
        or (a.target_user_id == user.id)
        or (user.company_id and a.target_company_id == user.company_id)
    ]

    activities_list = [{
        "id": a.id, "title": a.title, "area": a.area, "instructions": a.instructions,
        "target_user_id": a.target_user_id, "target_company_id": a.target_company_id, "scheduled_date": a.scheduled_date
    } for a in visible_activities]

    all_resources = db.query(LibraryResource).order_by(LibraryResource.id.desc()).all()
    resources_list = []
    for r in all_resources:
        allowed_ids = json.loads(r.allowed_user_ids) if r.allowed_user_ids else []
        if user.role == "coach" or r.is_public == 1 or (user.id in allowed_ids):
            resources_list.append({
                "id": r.id, "title": r.title, "category": r.category, "description": r.description,
                "file_url": r.file_url, "file_name": r.file_name, "allowed_user_ids": allowed_ids,
                "is_public": r.is_public, "created_at": r.created_at
            })

    partner_comparison = None
    if user.partner_id:
        partner = db.query(User).filter(User.id == user.partner_id).first()
        p_prog = db.query(UserProgress).filter(UserProgress.user_id == user.partner_id).first()
        if partner and p_prog:
            p_mods = json.loads(p_prog.coaching_modules) if p_prog.coaching_modules else {}
            partner_comparison = {"name": partner.full_name, "couple_scores": p_mods.get("mod_couple", {}).get("scores", [0]*8)}

    companies_list = []
    for c in db.query(Company).all():
        members = db.query(User).filter(User.company_id == c.id).all()
        org_scores_all, wheel_avgs, members_summary = [], [], []
        for m in members:
            mp = db.query(UserProgress).filter(UserProgress.user_id == m.id).first()
            w = json.loads(mp.wheel_scores) if mp and mp.wheel_scores else {}
            mods = json.loads(mp.coaching_modules) if mp and mp.coaching_modules else {}
            w_avg = round(sum(w.values()) / len(w), 1) if w else 0
            org_s = mods.get("mod_org", {}).get("scores", [])
            org_pct = round((sum(org_s) / (len(org_s) * 5)) * 100) if org_s else 0
            wheel_avgs.append(w_avg)
            if org_s:
                org_scores_all.append(org_pct)
            members_summary.append({"name": m.full_name, "role": m.role, "wheel_avg": w_avg, "org_pct": org_pct})

        companies_list.append({
            "id": c.id, "name": c.name, "industry": c.industry, "member_count": len(members),
            "avg_wheel": round(sum(wheel_avgs) / len(wheel_avgs), 1) if wheel_avgs else 0,
            "avg_org_pct": round(sum(org_scores_all) / len(org_scores_all)) if org_scores_all else 0,
            "members": members_summary
        })

    students_data = []
    if user.role == "coach":
        for u in db.query(User).all():
            u_valid, u_days, u_exp = check_subscription_status(u)
            u_prog = db.query(UserProgress).filter(UserProgress.user_id == u.id).first()
            scores = json.loads(u_prog.wheel_scores) if u_prog and u_prog.wheel_scores else {}
            baseline = json.loads(u_prog.wheel_baseline) if u_prog and u_prog.wheel_baseline else {}
            completed = json.loads(u_prog.completed_activities) if u_prog and u_prog.completed_activities else {}
            mods = json.loads(u_prog.coaching_modules) if u_prog and u_prog.coaching_modules else {}
            pn_ex = json.loads(u_prog.pn_exercises) if u_prog and u_prog.pn_exercises else {}
            vision = json.loads(u_prog.vision_board) if u_prog and u_prog.vision_board else []
            abcd = json.loads(u_prog.abcd_tasks) if u_prog and u_prog.abcd_tasks else []
            raw_p = json.loads(u_prog.permissions) if u_prog and u_prog.permissions else {}
            perms = {**json.loads(DEFAULT_PERMISSIONS), **raw_p}
            sessions = json.loads(u_prog.sessions_history) if u_prog and u_prog.sessions_history else []
            commitments = json.loads(u_prog.active_commitments) if u_prog and u_prog.active_commitments else {}
            fb360 = json.loads(u_prog.feedback_360) if u_prog and u_prog.feedback_360 else []
            avg = round(sum(scores.values()) / len(scores), 1) if scores else 0
            students_data.append({
                "id": u.id, "full_name": u.full_name, "email": u.email, "role": u.role,
                "token_360": u.token_360, "is_active": u.is_active,
                "subscription_expires_at": u_exp, "sub_valid": u_valid, "days_left": u_days,
                "company_id": u.company_id, "partner_id": u.partner_id,
                "permissions": perms, "wheel_avg": avg, "wheel_scores": scores,
                "wheel_baseline": baseline if baseline else scores,
                "vision_board": vision, "abcd_tasks": abcd,
                "completed_count": len(completed), "completed_activities": completed,
                "coaching_modules": mods, "pn_exercises": pn_ex,
                "sessions_history": sessions, "active_commitments": commitments, "feedback_360": fb360
            })

    return templates.TemplateResponse(
        request=request,
        name="dashboard.html",
        context={
            "user": user, "progress": progress, "perms": user_perms,
            "days_left": days_left, "expires_at": expires_str,
            "perms_json": json.dumps(user_perms),
            "activities_json": json.dumps(activities_list),
            "resources_json": json.dumps(resources_list),
            "companies_json": json.dumps(companies_list),
            "partner_json": json.dumps(partner_comparison),
            "students_json": json.dumps(students_data)
        }
    )

@app.post("/api/save")
async def save_progress(request: Request, db: Session = Depends(get_db)):
    user = get_current_user(request, db)
    if not user:
        raise HTTPException(status_code=401, detail="No autorizado")

    is_valid, _, _ = check_subscription_status(user)
    if not is_valid:
        raise HTTPException(status_code=403, detail="Suscripción vencida")

    data = await request.json()
    progress = db.query(UserProgress).filter(UserProgress.user_id == user.id).first()
    for field in ["wheel_scores", "wheel_baseline", "vision_board", "abcd_tasks", "coaching_modules", "pn_exercises", "completed_activities", "active_commitments"]:
        if field in data:
            setattr(progress, field, json.dumps(data[field]))

    db.commit()
    return {"status": "ok"}

# --- ENDPOINT DE RETROALIMENTACIÓN DEL COACH EN ACTIVIDADES ---

@app.post("/api/coach/activity-feedback")
async def save_activity_feedback(request: Request, db: Session = Depends(get_db)):
    user = get_current_user(request, db)
    if not user or user.role != "coach":
        raise HTTPException(status_code=403, detail="Solo el Coach puede enviar feedback")

    payload = await request.json()
    prog = db.query(UserProgress).filter(UserProgress.user_id == int(payload["student_id"])).first()
    if not prog:
        raise HTTPException(status_code=404, detail="Alumno no encontrado")

    completed = json.loads(prog.completed_activities) if prog.completed_activities else {}
    act_id = str(payload["activity_id"])
    if act_id not in completed:
        completed[act_id] = {"done": True, "answer": "", "date": datetime.now().strftime("%Y-%m-%d")}
    completed[act_id]["coach_feedback"] = payload["feedback"]
    prog.completed_activities = json.dumps(completed)
    db.commit()
    return {"status": "ok"}

# --- ENDPOINTS DE SUSCRIPCIÓN, SESIONES, BIBLIOTECA Y PERMISOS ---

@app.post("/api/coach/update-subscription")
async def update_subscription(request: Request, db: Session = Depends(get_db)):
    user = get_current_user(request, db)
    if not user or user.role != "coach":
        raise HTTPException(status_code=403, detail="No autorizado")
    payload = await request.json()
    target = db.query(User).filter(User.id == int(payload["student_id"])).first()
    if "is_active" in payload:
        target.is_active = 1 if payload["is_active"] else 0
    if "add_days" in payload:
        try:
            base = datetime.strptime(target.subscription_expires_at, "%Y-%m-%d").date()
        except Exception:
            base = datetime.now().date()
        start_from = max(base, datetime.now().date())
        target.subscription_expires_at = (start_from + timedelta(days=int(payload["add_days"]))).strftime("%Y-%m-%d")
        target.is_active = 1
    if "expires_at" in payload and payload["expires_at"]:
        target.subscription_expires_at = payload["expires_at"]
        target.is_active = 1
    db.commit()
    return {"status": "ok"}


@app.post("/api/student/request-session")
async def student_request_session(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        data = await request.json()

        prog = db.query(UserProgress).filter(UserProgress.user_id == user.id).first()
        if not prog:
            prog = UserProgress(user_id=user.id, active_commitments="{}", sessions_history="[]")
            db.add(prog)
            db.commit()
            db.refresh(prog)

        comm = json.loads(prog.active_commitments) if prog.active_commitments else {}
        hist = json.loads(prog.sessions_history) if prog.sessions_history else []

        used_count = int(comm.get("sessions_used", len(hist)))
        extra_credits = int(comm.get("extra_credits", 0))
        free_left = max(0, 3 - used_count)
        requires_payment = (free_left == 0 and extra_credits <= 0)

        if requires_payment and not data.get("payment_ref"):
            return JSONResponse({"error": "Debes ingresar la referencia de pago para solicitar tu sesión adicional."}, status_code=400)

        reqs = comm.get("session_requests", [])
        import uuid
        from datetime import datetime as dt_now
        reqs.append({
            "id": str(uuid.uuid4())[:8],
            "topic": data.get("topic", "Coaching General"),
            "preferred_date": data.get("preferred_date", ""),
            "notes": data.get("notes", ""),
            "is_paid_session": requires_payment,
            "payment_method": data.get("payment_method", "Incluida en Suscripción (Gratis)"),
            "payment_ref": data.get("payment_ref", ""),
            "payment_proof": data.get("payment_proof", ""),
            "status": "pending_payment" if requires_payment else "pending_schedule",
            "created_at": dt_now.now().strftime("%d/%m/%Y %H:%M")
        })
        comm["session_requests"] = reqs

        prog.active_commitments = json.dumps(comm)
        db.commit()
        return {"status": "ok"}
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.get("/api/student/my-sessions")
async def student_my_sessions(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        prog = db.query(UserProgress).filter(UserProgress.user_id == user.id).first()
        comm = json.loads(prog.active_commitments) if (prog and prog.active_commitments) else {}
        return {
            "status": "ok",
            "session_requests": comm.get("session_requests", []),
            "sessions_used": int(comm.get("sessions_used", 0)),
            "extra_credits": int(comm.get("extra_credits", 0))
        }
    except Exception as e:
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.post("/api/student/update-session-request")
async def student_update_session_request(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        data = await request.json()
        req_id = str(data.get("req_id") or "")
        new_date = (data.get("preferred_date") or "").strip()
        new_notes = (data.get("notes") or "").strip()

        prog = db.query(UserProgress).filter(UserProgress.user_id == user.id).first()
        if not prog:
            return JSONResponse({"error": "Progreso no encontrado"}, status_code=404)

        comm = json.loads(prog.active_commitments) if prog.active_commitments else {}
        reqs = comm.get("session_requests", [])
        updated = False
        for r in reqs:
            if str(r.get("id")) == req_id:
                if new_date:
                    r["preferred_date"] = new_date
                    if r.get("status") == "approved":
                        comm["next_date"] = new_date
                if new_notes != "":
                    r["notes"] = new_notes
                updated = True
                break

        if not updated:
            return JSONResponse({"error": "Solicitud no encontrada"}, status_code=404)

        comm["session_requests"] = reqs
        prog.active_commitments = json.dumps(comm)
        db.commit()
        return {"status": "ok"}
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.get("/api/coach/student-sessions")
async def coach_student_sessions(request: Request, email: str = "", db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user or user.role != "coach":
            return JSONResponse({"error": "No autorizado"}, status_code=403)
        student = db.query(User).filter(User.email == email.strip()).first()
        if not student:
            return JSONResponse({"error": "Participante no encontrado"}, status_code=404)
        prog = db.query(UserProgress).filter(UserProgress.user_id == student.id).first()
        comm = json.loads(prog.active_commitments) if (prog and prog.active_commitments) else {}
        return {
            "status": "ok",
            "student_id": student.id,
            "name": getattr(student, "full_name", "") or student.email,
            "session_requests": comm.get("session_requests", []),
            "next_date": comm.get("next_date", "")
        }
    except Exception as e:
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.post("/api/coach/manage-session-request")
async def coach_manage_session_request(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user or user.role != "coach":
            return JSONResponse({"error": "No autorizado"}, status_code=403)
        data = await request.json()
        student_id = int(data.get("student_id"))
        req_id = str(data.get("req_id") or "")
        action = str(data.get("action") or "")

        prog = db.query(UserProgress).filter(UserProgress.user_id == student_id).first()
        if not prog:
            return JSONResponse({"error": "Progreso no encontrado"}, status_code=404)

        comm = json.loads(prog.active_commitments) if prog.active_commitments else {}
        hist = json.loads(prog.sessions_history) if prog.sessions_history else []
        reqs = comm.get("session_requests", [])

        if action == "attend":
            found = False
            for r in reqs:
                if str(r.get("id")) == req_id:
                    r["status"] = "attended"
                    found = True
                    break
            if not found:
                return JSONResponse({"error": "Cita no encontrada"}, status_code=404)
            comm["session_requests"] = reqs

        elif action == "delete":
            removed = None
            new_reqs = []
            for r in reqs:
                if str(r.get("id")) == req_id and removed is None:
                    removed = r
                else:
                    new_reqs.append(r)
            if not removed:
                return JSONResponse({"error": "Cita no encontrada"}, status_code=404)
            # Solo devolver el crédito si aún no había sido marcada como atendida
            if removed.get("status") == "approved":
                if removed.get("is_paid_session"):
                    comm["extra_credits"] = int(comm.get("extra_credits", 0)) + 1
                current_used = int(comm.get("sessions_used", len(hist)))
                comm["sessions_used"] = max(len(hist), current_used - 1)
                if comm.get("next_date") == removed.get("preferred_date"):
                    comm["next_date"] = ""
            comm["session_requests"] = new_reqs
        else:
            return JSONResponse({"error": "Acción no válida"}, status_code=400)

        prog.active_commitments = json.dumps(comm)
        db.commit()
        return {
            "status": "ok",
            "sessions_used": int(comm.get("sessions_used", len(hist))),
            "extra_credits": int(comm.get("extra_credits", 0))
        }
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.post("/api/coach/reset-free-sessions")
async def coach_reset_free_sessions(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user or user.role != "coach":
            return JSONResponse({"error": "No autorizado"}, status_code=403)
        data = await request.json()
        student_id = int(data.get("student_id"))

        prog = db.query(UserProgress).filter(UserProgress.user_id == student_id).first()
        if not prog:
            prog = UserProgress(user_id=student_id, active_commitments="{}", sessions_history="[]")
            db.add(prog)
            db.commit()
            db.refresh(prog)

        comm = json.loads(prog.active_commitments) if prog.active_commitments else {}
        comm["sessions_used"] = 0
        prog.active_commitments = json.dumps(comm)
        db.commit()
        return {"status": "ok", "sessions_used": 0}
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


# === APARTADO ADMIN: PUBLICIDAD, TIPS Y BANNERS PROGRAMADOS ===
def _get_coach_progress(db: Session, coach_user=None):
    if coach_user is None:
        coach_user = db.query(User).filter(User.role == "coach").first()
    if not coach_user:
        return None, {}
    prog = db.query(UserProgress).filter(UserProgress.user_id == coach_user.id).first()
    if not prog:
        prog = UserProgress(user_id=coach_user.id, active_commitments="{}", sessions_history="[]")
        db.add(prog)
        db.commit()
        db.refresh(prog)
    comm = json.loads(prog.active_commitments) if prog.active_commitments else {}
    return prog, comm


@app.get("/api/coach/banners")
async def coach_get_banners(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user or user.role != "coach":
            return JSONResponse({"error": "No autorizado"}, status_code=403)
        _, comm = _get_coach_progress(db, user)
        banners = comm.get("admin_banners", [])
        students_q = db.query(User).filter(User.role != "coach").all()
        students = [
            {
                "id": s.id,
                "name": getattr(s, "full_name", "") or s.email,
                "email": s.email
            }
            for s in students_q
        ]
        return {"status": "ok", "banners": banners, "students": students}
    except Exception as e:
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.post("/api/coach/banners/save")
async def coach_save_banner(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user or user.role != "coach":
            return JSONResponse({"error": "No autorizado"}, status_code=403)
        data = await request.json()
        title = (data.get("title") or "").strip()
        message = (data.get("message") or "").strip()
        if not title or not message:
            return JSONResponse({"error": "El título y el mensaje son obligatorios."}, status_code=400)

        import uuid
        from datetime import datetime as dt_now

        prog, comm = _get_coach_progress(db, user)
        banners = comm.get("admin_banners", [])
        banner_id = str(data.get("id") or "").strip()

        target_all = bool(data.get("target_all", True))
        raw_ids = data.get("target_user_ids") or []
        target_user_ids = [int(x) for x in raw_ids if str(x).isdigit()]

        record = {
            "id": banner_id or str(uuid.uuid4())[:8],
            "title": title,
            "message": message,
            "kind": data.get("kind") or "tip",          # tip | publicidad | aviso
            "theme": data.get("theme") or "emerald",     # emerald | amber | blue | dark
            "cta_text": (data.get("cta_text") or "").strip(),
            "cta_url": (data.get("cta_url") or "").strip(),
            "image_url": (data.get("image_url") or "").strip(),
            "target_all": target_all,
            "target_user_ids": [] if target_all else target_user_ids,
            "start_date": (data.get("start_date") or "").strip(),  # YYYY-MM-DD
            "frequency": data.get("frequency") or "weekly",        # once | daily | every3d | weekly | monthly
            "active": bool(data.get("active", True)),
            "updated_at": dt_now.now().strftime("%d/%m/%Y %H:%M")
        }

        if banner_id:
            found = False
            for i, b in enumerate(banners):
                if str(b.get("id")) == banner_id:
                    banners[i] = record
                    found = True
                    break
            if not found:
                banners.insert(0, record)
        else:
            banners.insert(0, record)

        comm["admin_banners"] = banners
        prog.active_commitments = json.dumps(comm)
        db.commit()
        return {"status": "ok", "banner": record, "banners": banners}
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.post("/api/coach/banners/delete")
async def coach_delete_banner(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user or user.role != "coach":
            return JSONResponse({"error": "No autorizado"}, status_code=403)
        data = await request.json()
        banner_id = str(data.get("id") or "").strip()

        prog, comm = _get_coach_progress(db, user)
        banners = comm.get("admin_banners", [])
        comm["admin_banners"] = [b for b in banners if str(b.get("id")) != banner_id]
        prog.active_commitments = json.dumps(comm)
        db.commit()
        return {"status": "ok", "banners": comm["admin_banners"]}
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.get("/api/student/banners")
async def student_get_banners(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        from datetime import date as dt_date
        today_str = dt_date.today().isoformat()

        _, comm = _get_coach_progress(db)
        all_banners = comm.get("admin_banners", [])
        visible = []
        for b in all_banners:
            if not b.get("active", True):
                continue
            start_d = (b.get("start_date") or "").strip()
            if start_d and start_d > today_str:
                continue
            if b.get("target_all", True) or user.id in (b.get("target_user_ids") or []):
                visible.append(b)
        return {"status": "ok", "today": today_str, "banners": visible}
    except Exception as e:
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


# === APARTADO ADMIN: DASHBOARD DE MÉTRICAS Y EVALUACIÓN ===
@app.get("/api/coach/analytics")
async def coach_get_analytics(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user or user.role != "coach":
            return JSONResponse({"error": "No autorizado"}, status_code=403)

        from datetime import date as dt_date
        from sqlalchemy import inspect as sa_inspect, text as sa_text

        today = dt_date.today()

        # 1. Participantes y estado de suscripción
        students_q = db.query(User).filter(User.role != "coach").all()
        total_students = len(students_q)
        active_students = 0
        suspended_students = 0

        status_counts = {
            "pending_schedule": 0,
            "pending_payment": 0,
            "approved": 0,
            "attended": 0,
            "rejected": 0
        }
        total_sessions_history = 0
        total_sessions_used = 0
        participant_rows = []

        for s in students_q:
            # Detectar si está activo o suspendido/vencido según los campos disponibles en User
            is_active = True
            for flag in ("is_active", "active"):
                if hasattr(s, flag) and getattr(s, flag) is False:
                    is_active = False
            exp_val = getattr(s, "subscription_end", None) or getattr(s, "expires_at", None) or getattr(s, "valid_until", None)
            if exp_val:
                try:
                    exp_date = exp_val.date() if hasattr(exp_val, "date") else dt_date.fromisoformat(str(exp_val)[:10])
                    if exp_date < today:
                        is_active = False
                except Exception:
                    pass
            if getattr(s, "status", None) in ("suspended", "inactive", "expired"):
                is_active = False

            if is_active:
                active_students += 1
            else:
                suspended_students += 1

            prog = db.query(UserProgress).filter(UserProgress.user_id == s.id).first()
            comm = json.loads(prog.active_commitments) if (prog and prog.active_commitments) else {}
            hist = json.loads(prog.sessions_history) if (prog and prog.sessions_history) else []

            reqs = comm.get("session_requests", []) or []
            p_pending = 0
            p_approved = 0
            p_attended = 0
            p_rejected = 0
            last_topic = ""
            last_date = ""

            for r in reqs:
                st = r.get("status") or "pending_schedule"
                if st not in status_counts:
                    status_counts[st] = 0
                status_counts[st] += 1
                if st in ("pending_schedule", "pending_payment"):
                    p_pending += 1
                elif st == "approved":
                    p_approved += 1
                elif st == "attended":
                    p_attended += 1
                elif st == "rejected":
                    p_rejected += 1
                if r.get("preferred_date"):
                    last_date = r.get("preferred_date")
                if r.get("topic"):
                    last_topic = r.get("topic")

            used_cnt = int(comm.get("sessions_used", len(hist)))
            total_sessions_used += used_cnt
            total_sessions_history += len(hist)

            # Evaluación simple por actividad registrada en sesiones
            activity_score = (p_attended * 3) + (len(hist) * 3) + (p_approved * 2) + p_pending
            if activity_score >= 6:
                eval_label = "Alta participación"
                eval_level = "high"
            elif activity_score >= 2:
                eval_label = "En progreso"
                eval_level = "mid"
            else:
                eval_label = "Requiere seguimiento"
                eval_level = "low"

            participant_rows.append({
                "id": s.id,
                "name": getattr(s, "full_name", "") or s.email,
                "email": s.email,
                "is_active": is_active,
                "sessions_used": used_cnt,
                "history_count": len(hist),
                "pending": p_pending,
                "approved": p_approved,
                "attended": p_attended,
                "rejected": p_rejected,
                "last_topic": last_topic or (hist[0].get("session_type", "") if hist else ""),
                "last_date": last_date or (hist[0].get("date", "") if hist else ""),
                "eval_label": eval_label,
                "eval_level": eval_level,
                "activity_score": activity_score
            })

        # Ordenar por mayor actividad
        participant_rows.sort(key=lambda x: x["activity_score"], reverse=True)

        # 2. Libros y guías compartidas (detecta automáticamente la tabla de recursos)
        total_resources = 0
        resource_table_found = None
        try:
            inspector = sa_inspect(db.bind)
            tables = inspector.get_table_names()
            for tname in tables:
                tl = tname.lower()
                if any(k in tl for k in ("resource", "library", "libro", "material", "book", "guide", "guia")):
                    cnt = db.execute(sa_text(f'SELECT COUNT(*) FROM "{tname}"')).scalar() or 0
                    total_resources += int(cnt)
                    resource_table_found = tname
        except Exception:
            pass

        # 3. Publicidades y tips creados por el admin
        _, coach_comm = _get_coach_progress(db, user)
        banners = coach_comm.get("admin_banners", []) or []
        banners_active = sum(1 for b in banners if b.get("active", True))
        banners_paused = len(banners) - banners_active
        banner_kinds = {"tip": 0, "publicidad": 0, "aviso": 0}
        for b in banners:
            k = b.get("kind") or "tip"
            banner_kinds[k] = banner_kinds.get(k, 0) + 1

        return {
            "status": "ok",
            "kpis": {
                "total_students": total_students,
                "active_students": active_students,
                "suspended_students": suspended_students,
                "total_sessions_used": total_sessions_used,
                "total_sessions_history": total_sessions_history,
                "total_resources": total_resources,
                "resource_source": resource_table_found or "",
                "total_banners": len(banners),
                "banners_active": banners_active,
                "banners_paused": banners_paused
            },
            "session_status": status_counts,
            "banner_kinds": banner_kinds,
            "participants": participant_rows
        }
    except Exception as e:
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


# === SUSCRIPCIONES, MÉTODOS DE PAGO (BINANCE / PAGO MÓVIL / ZELLE) Y VALIDACIÓN ===
def _get_user_expiry_info(u):
    from datetime import date as dt_date
    today = dt_date.today()
    exp_val = None
    exp_attr = None
    for attr in ("subscription_end", "expires_at", "valid_until"):
        if hasattr(u, attr):
            val = getattr(u, attr)
            if val:
                exp_val = val
                exp_attr = attr
                break
            elif exp_attr is None:
                exp_attr = attr

    days_left = None
    exp_str = ""
    if exp_val:
        try:
            exp_date = exp_val.date() if hasattr(exp_val, "date") else dt_date.fromisoformat(str(exp_val)[:10])
            days_left = (exp_date - today).days
            exp_str = exp_date.isoformat()
        except Exception:
            exp_str = str(exp_val)[:10]

    is_active = True
    for flag in ("is_active", "active"):
        if hasattr(u, flag) and getattr(u, flag) is False:
            is_active = False
    if getattr(u, "status", None) in ("suspended", "inactive", "expired"):
        is_active = False
    if days_left is not None and days_left < 0:
        is_active = False

    return {
        "is_active": is_active,
        "days_left": days_left,
        "expires_at": exp_str,
        "exp_attr": exp_attr
    }


def _default_billing_config():
    return {
        "subscription_price": "20",
        "subscription_days": 30,
        "extra_session_price": "15",
        "currency_label": "USD",
        "binance": {"enabled": True, "label": "Binance Pay", "pay_id": "", "email": "", "network": "USDT (TRC20 / Binance Pay)", "notes": "", "qr_url": ""},
        "pago_movil": {"enabled": True, "label": "Pago Móvil (Venezuela)", "bank": "", "phone": "", "ci_rif": "", "notes": "", "qr_url": ""},
        "zelle": {"enabled": True, "label": "Zelle", "email": "", "holder": "", "notes": "", "qr_url": ""}
    }


def _get_billing_data(db: Session, coach_user=None):
    prog, comm = _get_coach_progress(db, coach_user)
    cfg = _default_billing_config()
    saved_cfg = comm.get("billing_config") or {}
    for k, v in saved_cfg.items():
        if isinstance(v, dict) and isinstance(cfg.get(k), dict):
            cfg[k].update(v)
        else:
            cfg[k] = v
    payments = comm.get("subscription_payments", []) or []
    return prog, comm, cfg, payments


@app.get("/api/student/subscription-info")
async def student_subscription_info(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        info = _get_user_expiry_info(user)
        _, _, cfg, payments = _get_billing_data(db)
        my_payments = [p for p in payments if int(p.get("user_id", -1)) == int(user.id)]
        return {
            "status": "ok",
            "subscription": {
                "is_active": info["is_active"],
                "days_left": info["days_left"],
                "expires_at": info["expires_at"]
            },
            "config": cfg,
            "my_payments": my_payments[:10]
        }
    except Exception as e:
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.post("/api/student/submit-subscription-payment")
async def student_submit_subscription_payment(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        data = await request.json()
        method = (data.get("method") or "").strip()
        reference = (data.get("reference") or "").strip()
        amount = (data.get("amount") or "").strip()
        proof_url = (data.get("proof_url") or "").strip()
        notes = (data.get("notes") or "").strip()

        if not method or not reference:
            return JSONResponse({"error": "Selecciona el método de pago e indica el número de referencia."}, status_code=400)

        import uuid
        from datetime import datetime as dt_now

        prog, comm, cfg, payments = _get_billing_data(db)
        if not prog:
            return JSONResponse({"error": "No se encontró el perfil del administrador."}, status_code=500)

        rec = {
            "id": str(uuid.uuid4())[:8],
            "user_id": user.id,
            "user_name": getattr(user, "full_name", "") or user.email,
            "user_email": user.email,
            "method": method,
            "reference": reference,
            "amount": amount or f"{cfg.get('subscription_price', '20')} {cfg.get('currency_label', 'USD')}",
            "days_requested": int(cfg.get("subscription_days", 30) or 30),
            "proof_url": proof_url,
            "notes": notes,
            "status": "pending",  # pending | approved | rejected
            "created_at": dt_now.now().strftime("%d/%m/%Y %H:%M")
        }
        payments.insert(0, rec)
        comm["subscription_payments"] = payments
        prog.active_commitments = json.dumps(comm)
        db.commit()
        return {"status": "ok", "payment": rec}
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.get("/api/coach/billing")
async def coach_get_billing(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user or user.role != "coach":
            return JSONResponse({"error": "No autorizado"}, status_code=403)
        _, _, cfg, payments = _get_billing_data(db, user)
        return {"status": "ok", "config": cfg, "payments": payments}
    except Exception as e:
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.post("/api/coach/billing/save-config")
async def coach_save_billing_config(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user or user.role != "coach":
            return JSONResponse({"error": "No autorizado"}, status_code=403)
        data = await request.json()
        prog, comm, cfg, _ = _get_billing_data(db, user)

        for key in ("subscription_price", "extra_session_price", "currency_label"):
            if key in data:
                cfg[key] = str(data.get(key) or "").strip()
        if "subscription_days" in data:
            try:
                cfg["subscription_days"] = max(1, int(data.get("subscription_days") or 30))
            except Exception:
                cfg["subscription_days"] = 30

        for mkey in ("binance", "pago_movil", "zelle"):
            if isinstance(data.get(mkey), dict):
                cfg[mkey].update(data[mkey])

        comm["billing_config"] = cfg
        prog.active_commitments = json.dumps(comm)
        db.commit()
        return {"status": "ok", "config": cfg}
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.post("/api/coach/billing/validate-payment")
async def coach_validate_billing_payment(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user or user.role != "coach":
            return JSONResponse({"error": "No autorizado"}, status_code=403)
        data = await request.json()
        payment_id = str(data.get("id") or "").strip()
        action = str(data.get("action") or "").strip()  # approve | reject | delete
        days_to_add = int(data.get("days") or 30)

        from datetime import date as dt_date, datetime as dt_now, timedelta

        prog, comm, cfg, payments = _get_billing_data(db, user)
        target = next((p for p in payments if str(p.get("id")) == payment_id), None)
        if not target:
            return JSONResponse({"error": "Pago no encontrado."}, status_code=404)

        if action == "delete":
            comm["subscription_payments"] = [p for p in payments if str(p.get("id")) != payment_id]
            prog.active_commitments = json.dumps(comm)
            db.commit()
            return {"status": "ok", "payments": comm["subscription_payments"]}

        if action == "reject":
            target["status"] = "rejected"
            target["reviewed_at"] = dt_now.now().strftime("%d/%m/%Y %H:%M")
            comm["subscription_payments"] = payments
            prog.active_commitments = json.dumps(comm)
            db.commit()
            return {"status": "ok", "payments": payments}

        if action == "approve":
            student = db.query(User).filter(User.id == int(target.get("user_id"))).first()
            new_exp_str = ""
            if student:
                info = _get_user_expiry_info(student)
                today = dt_date.today()
                base_date = today
                if info["expires_at"]:
                    try:
                        cur_exp = dt_date.fromisoformat(info["expires_at"])
                        if cur_exp > today:
                            base_date = cur_exp
                    except Exception:
                        pass
                new_exp_date = base_date + timedelta(days=max(1, days_to_add))
                new_exp_str = new_exp_date.isoformat()

                exp_attr = info["exp_attr"]
                if exp_attr and hasattr(student, exp_attr):
                    cur_val = getattr(student, exp_attr)
                    if isinstance(cur_val, dt_now):
                        setattr(student, exp_attr, dt_now.combine(new_exp_date, cur_val.time()))
                    else:
                        setattr(student, exp_attr, new_exp_date)
                for flag in ("is_active", "active"):
                    if hasattr(student, flag):
                        setattr(student, flag, True)
                if hasattr(student, "status") and getattr(student, "status") in ("suspended", "inactive", "expired"):
                    setattr(student, "status", "active")

            target["status"] = "approved"
            target["days_granted"] = max(1, days_to_add)
            target["new_expires_at"] = new_exp_str
            target["reviewed_at"] = dt_now.now().strftime("%d/%m/%Y %H:%M")
            comm["subscription_payments"] = payments
            prog.active_commitments = json.dumps(comm)
            db.commit()
            return {"status": "ok", "payments": payments, "new_expires_at": new_exp_str}

        return JSONResponse({"error": "Acción no válida."}, status_code=400)
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


# === PERMISO POR PARTICIPANTE: DESARROLLO DE HABILIDADES BLANDAS ===
@app.get("/api/student/softskills-access")
async def student_softskills_access(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        if user.role == "coach":
            return {"status": "ok", "enabled": True}
        prog = db.query(UserProgress).filter(UserProgress.user_id == user.id).first()
        comm = json.loads(prog.active_commitments) if (prog and prog.active_commitments) else {}
        return {"status": "ok", "enabled": bool(comm.get("softskills_enabled", False))}
    except Exception as e:
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.post("/api/coach/toggle-softskills")
async def coach_toggle_softskills(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user or user.role != "coach":
            return JSONResponse({"error": "No autorizado"}, status_code=403)
        data = await request.json()
        student_id = data.get("student_id")
        email = (data.get("email") or "").strip().lower()
        enabled = bool(data.get("enabled", False))

        student = None
        if student_id:
            student = db.query(User).filter(User.id == int(student_id)).first()
        elif email:
            student = db.query(User).filter(User.email == email).first()

        if not student:
            return JSONResponse({"error": "Participante no encontrado"}, status_code=404)

        prog = db.query(UserProgress).filter(UserProgress.user_id == student.id).first()
        if not prog:
            prog = UserProgress(user_id=student.id, active_commitments="{}", sessions_history="[]")
            db.add(prog)
            db.commit()
            db.refresh(prog)

        comm = json.loads(prog.active_commitments) if prog.active_commitments else {}
        comm["softskills_enabled"] = enabled
        prog.active_commitments = json.dumps(comm)
        db.commit()
        return {"status": "ok", "student_id": student.id, "enabled": enabled}
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.get("/api/coach/softskills-status")
async def coach_get_softskills_status(request: Request, email: str = "", db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user or user.role != "coach":
            return JSONResponse({"error": "No autorizado"}, status_code=403)
        student = db.query(User).filter(User.email == email.strip()).first()
        if not student:
            return {"status": "ok", "student_id": None, "enabled": False}
        prog = db.query(UserProgress).filter(UserProgress.user_id == student.id).first()
        comm = json.loads(prog.active_commitments) if (prog and prog.active_commitments) else {}
        return {"status": "ok", "student_id": student.id, "enabled": bool(comm.get("softskills_enabled", False))}
    except Exception as e:
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


# === APARTADO: EVALUACIÓN RRHH (RESULTADO SOLO VISIBLE PARA ADMIN) ===
RRHH_CATEGORY_LABELS = {
    "blandas": "Habilidades Blandas",
    "equipo": "Trabajo en Equipo",
    "coordinador": "Habilidades de Coordinador",
    "gerencia": "Habilidades de Gerencia"
}


def _compute_rrhh_result(answers: dict, open_answers: dict):
    from datetime import datetime as dt_now
    cat_scores = {}
    total_pts = 0
    total_max = 0

    for cat_key, cat_label in RRHH_CATEGORY_LABELS.items():
        vals = []
        for i in range(1, 7):
            k = f"{cat_key}_{i}"
            try:
                v = int(answers.get(k, 0))
            except Exception:
                v = 0
            v = max(1, min(5, v)) if v > 0 else 0
            vals.append(v)
        cat_sum = sum(vals)
        cat_max = len(vals) * 5
        cat_pct = round((cat_sum / cat_max) * 100) if cat_max else 0
        cat_avg = round(cat_sum / len(vals), 2) if vals else 0
        cat_scores[cat_key] = {
            "label": cat_label,
            "score": cat_sum,
            "max": cat_max,
            "avg": cat_avg,
            "pct": cat_pct
        }
        total_pts += cat_sum
        total_max += cat_max

    overall_pct = round((total_pts / total_max) * 100) if total_max else 0
    overall_avg = round((total_pts / 24), 2)

    # Perfil sugerido para RRHH
    ger_pct = cat_scores["gerencia"]["pct"]
    coord_pct = cat_scores["coordinador"]["pct"]
    eq_pct = cat_scores["equipo"]["pct"]

    if overall_pct >= 82 and ger_pct >= 80:
        profile = "Alto potencial Gerencial / Líder Estratégico"
        level = "high"
    elif overall_pct >= 72 and coord_pct >= 72:
        profile = "Perfil Coordinador / Supervisión Operativa"
        level = "high"
    elif overall_pct >= 58 and eq_pct >= 60:
        profile = "Colaborador Efectivo / Buen Ajuste en Equipo"
        level = "mid"
    else:
        profile = "En Desarrollo / Evaluar con entrevista profunda"
        level = "low"

    return {
        "submitted_at": dt_now.now().strftime("%d/%m/%Y %H:%M"),
        "overall_score": total_pts,
        "overall_max": total_max,
        "overall_avg": overall_avg,
        "overall_pct": overall_pct,
        "profile": profile,
        "level": level,
        "categories": cat_scores,
        "answers": answers,
        "open_answers": {
            "conflicto": str((open_answers or {}).get("conflicto") or "").strip(),
            "prioridad": str((open_answers or {}).get("prioridad") or "").strip()
        }
    }


@app.get("/api/student/rrhh-access")
async def student_rrhh_access(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        if user.role == "coach":
            return {"status": "ok", "enabled": True, "submitted": False}
        prog = db.query(UserProgress).filter(UserProgress.user_id == user.id).first()
        comm = json.loads(prog.active_commitments) if (prog and prog.active_commitments) else {}
        ev = comm.get("rrhh_evaluation")
        share_res = bool(comm.get("rrhh_share_result", False))
        shared_payload = None
        if ev and share_res:
            shared_payload = {
                "submitted_at": ev.get("submitted_at", ""),
                "overall_score": ev.get("overall_score", 0),
                "overall_max": ev.get("overall_max", 120),
                "overall_avg": ev.get("overall_avg", 0),
                "overall_pct": ev.get("overall_pct", 0),
                "profile": ev.get("profile", ""),
                "level": ev.get("level", "mid"),
                "categories": ev.get("categories", {})
            }
        return {
            "status": "ok",
            "enabled": bool(comm.get("rrhh_enabled", False)),
            "submitted": bool(ev),
            "share_result": share_res,
            "evaluation": shared_payload
        }
    except Exception as e:
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.post("/api/student/rrhh-submit")
async def student_rrhh_submit(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        data = await request.json()
        answers = data.get("answers") or {}
        open_answers = data.get("open_answers") or {}

        # Validar que las 24 preguntas estén respondidas
        missing = []
        for cat_key in RRHH_CATEGORY_LABELS.keys():
            for i in range(1, 7):
                k = f"{cat_key}_{i}"
                try:
                    v = int(answers.get(k, 0))
                except Exception:
                    v = 0
                if v < 1 or v > 5:
                    missing.append(k)
        if missing:
            return JSONResponse({"error": f"Faltan {len(missing)} pregunta(s) por responder."}, status_code=400)

        prog = db.query(UserProgress).filter(UserProgress.user_id == user.id).first()
        if not prog:
            prog = UserProgress(user_id=user.id, active_commitments="{}", sessions_history="[]")
            db.add(prog)
            db.commit()
            db.refresh(prog)

        comm = json.loads(prog.active_commitments) if prog.active_commitments else {}
        if user.role != "coach" and not comm.get("rrhh_enabled", False):
            return JSONResponse({"error": "Esta evaluación no está habilitada para tu perfil."}, status_code=403)
        if user.role != "coach" and comm.get("rrhh_evaluation"):
            return JSONResponse({"error": "Ya completaste esta evaluación. El administrador revisará tus resultados."}, status_code=400)

        result = _compute_rrhh_result(answers, open_answers)
        comm["rrhh_evaluation"] = result
        prog.active_commitments = json.dumps(comm)
        db.commit()

        # NO se devuelve el resultado al participante por privacidad de RRHH
        return {
            "status": "ok",
            "message": "Evaluación enviada correctamente. Los resultados serán revisados por Recursos Humanos."
        }
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.get("/api/coach/rrhh-status")
async def coach_rrhh_status(request: Request, email: str = "", db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user or user.role != "coach":
            return JSONResponse({"error": "No autorizado"}, status_code=403)
        student = db.query(User).filter(User.email == email.strip()).first()
        if not student:
            return {"status": "ok", "student_id": None, "enabled": False, "submitted": False, "evaluation": None}
        prog = db.query(UserProgress).filter(UserProgress.user_id == student.id).first()
        comm = json.loads(prog.active_commitments) if (prog and prog.active_commitments) else {}
        ev = comm.get("rrhh_evaluation")
        return {
            "status": "ok",
            "student_id": student.id,
            "student_name": getattr(student, "full_name", "") or student.email,
            "student_email": student.email,
            "enabled": bool(comm.get("rrhh_enabled", False)),
            "submitted": bool(ev),
            "share_result": bool(comm.get("rrhh_share_result", False)),
            "evaluation": ev
        }
    except Exception as e:
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.post("/api/coach/toggle-rrhh")
async def coach_toggle_rrhh(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user or user.role != "coach":
            return JSONResponse({"error": "No autorizado"}, status_code=403)
        data = await request.json()
        student_id = data.get("student_id")
        email = (data.get("email") or "").strip().lower()
        enabled = bool(data.get("enabled", False))

        student = None
        if student_id:
            student = db.query(User).filter(User.id == int(student_id)).first()
        elif email:
            student = db.query(User).filter(User.email == email).first()
        if not student:
            return JSONResponse({"error": "Participante no encontrado"}, status_code=404)

        prog = db.query(UserProgress).filter(UserProgress.user_id == student.id).first()
        if not prog:
            prog = UserProgress(user_id=student.id, active_commitments="{}", sessions_history="[]")
            db.add(prog)
            db.commit()
            db.refresh(prog)

        comm = json.loads(prog.active_commitments) if prog.active_commitments else {}
        comm["rrhh_enabled"] = enabled
        prog.active_commitments = json.dumps(comm)
        db.commit()
        return {"status": "ok", "student_id": student.id, "enabled": enabled}
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.post("/api/coach/rrhh-toggle-share")
async def coach_rrhh_toggle_share(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user or user.role != "coach":
            return JSONResponse({"error": "No autorizado"}, status_code=403)
        data = await request.json()
        student_id = int(data.get("student_id"))
        share_result = bool(data.get("share_result", False))

        prog = db.query(UserProgress).filter(UserProgress.user_id == student_id).first()
        if not prog:
            return JSONResponse({"error": "Progreso no encontrado"}, status_code=404)
        comm = json.loads(prog.active_commitments) if prog.active_commitments else {}
        comm["rrhh_share_result"] = share_result
        prog.active_commitments = json.dumps(comm)
        db.commit()
        return {"status": "ok", "share_result": share_result}
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.post("/api/coach/rrhh-reset")
async def coach_rrhh_reset(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user or user.role != "coach":
            return JSONResponse({"error": "No autorizado"}, status_code=403)
        data = await request.json()
        student_id = int(data.get("student_id"))
        prog = db.query(UserProgress).filter(UserProgress.user_id == student_id).first()
        if not prog:
            return JSONResponse({"error": "Progreso no encontrado"}, status_code=404)
        comm = json.loads(prog.active_commitments) if prog.active_commitments else {}
        comm.pop("rrhh_evaluation", None)
        comm.pop("rrhh_share_result", None)
        prog.active_commitments = json.dumps(comm)
        db.commit()
        return {"status": "ok"}
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


# === CURSO INTERACTIVO DESARROLLO PERSONAL (EDITABLE POR ADMIN) ===
@app.get("/api/course/dp")
async def get_dp_course(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        _, comm = _get_coach_progress(db)
        lessons = comm.get("dp_course_lessons")
        return {"status": "ok", "lessons": lessons if isinstance(lessons, list) and len(lessons) > 0 else None}
    except Exception as e:
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.post("/api/coach/course/dp/save")
async def save_dp_course(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user or user.role != "coach":
            return JSONResponse({"error": "No autorizado"}, status_code=403)
        data = await request.json()
        lessons = data.get("lessons")
        if not isinstance(lessons, list):
            return JSONResponse({"error": "Formato de lecciones no válido."}, status_code=400)

        clean = []
        for idx, l in enumerate(lessons):
            if not isinstance(l, dict):
                continue
            pts = l.get("points") or []
            if isinstance(pts, str):
                pts = [p.strip() for p in pts.splitlines() if p.strip()]
            mats = l.get("materials") or []
            clean_mats = []
            for m in mats:
                if isinstance(m, dict) and (m.get("url") or m.get("data_url")):
                    clean_mats.append({
                        "name": str(m.get("name") or "Material de apoyo").strip(),
                        "url": str(m.get("url") or "").strip(),
                        "data_url": str(m.get("data_url") or "").strip(),
                        "file_name": str(m.get("file_name") or "").strip()
                    })
            clean.append({
                "id": str(l.get("id") or f"m{idx+1}").strip(),
                "short": str(l.get("short") or f"Lección {idx+1}").strip(),
                "title": str(l.get("title") or f"Lección {idx+1}").strip(),
                "intro": str(l.get("intro") or "").strip(),
                "points": [str(p).strip() for p in pts if str(p).strip()],
                "prompt": str(l.get("prompt") or "").strip(),
                "placeholder": str(l.get("placeholder") or "Escribe tu reflexión aquí...").strip(),
                "youtube_url": str(l.get("youtube_url") or "").strip(),
                "materials": clean_mats
            })

        prog, comm = _get_coach_progress(db, user)
        if not prog:
            return JSONResponse({"error": "No se encontró el perfil del administrador."}, status_code=500)
        comm["dp_course_lessons"] = clean
        prog.active_commitments = json.dumps(comm)
        db.commit()
        return {"status": "ok", "lessons": clean}
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


# === CURSO INTERACTIVO HABILIDADES BLANDAS (EDITABLE POR ADMIN) ===
@app.get("/api/course/softskills")
async def get_ss_course(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        _, comm = _get_coach_progress(db)
        lessons = comm.get("ss_course_lessons")
        return {"status": "ok", "lessons": lessons if isinstance(lessons, list) and len(lessons) > 0 else None}
    except Exception as e:
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.post("/api/coach/course/softskills/save")
async def save_ss_course(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user or user.role != "coach":
            return JSONResponse({"error": "No autorizado"}, status_code=403)
        data = await request.json()
        lessons = data.get("lessons")
        if not isinstance(lessons, list):
            return JSONResponse({"error": "Formato de lecciones no válido."}, status_code=400)

        clean = []
        for idx, l in enumerate(lessons):
            if not isinstance(l, dict):
                continue
            pts = l.get("points") or []
            if isinstance(pts, str):
                pts = [p.strip() for p in pts.splitlines() if p.strip()]
            mats = l.get("materials") or []
            clean_mats = []
            for m in mats:
                if isinstance(m, dict) and (m.get("url") or m.get("data_url")):
                    clean_mats.append({
                        "name": str(m.get("name") or "Material de apoyo").strip(),
                        "url": str(m.get("url") or "").strip(),
                        "data_url": str(m.get("data_url") or "").strip(),
                        "file_name": str(m.get("file_name") or "").strip()
                    })
            clean.append({
                "id": str(l.get("id") or f"ss{idx+1}").strip(),
                "short": str(l.get("short") or f"Lección {idx+1}").strip(),
                "title": str(l.get("title") or f"Lección {idx+1}").strip(),
                "intro": str(l.get("intro") or "").strip(),
                "points": [str(p).strip() for p in pts if str(p).strip()],
                "prompt": str(l.get("prompt") or "").strip(),
                "placeholder": str(l.get("placeholder") or "Escribe tu reflexión aquí...").strip(),
                "youtube_url": str(l.get("youtube_url") or "").strip(),
                "materials": clean_mats
            })

        prog, comm = _get_coach_progress(db, user)
        if not prog:
            return JSONResponse({"error": "No se encontró el perfil del administrador."}, status_code=500)
        comm["ss_course_lessons"] = clean
        prog.active_commitments = json.dumps(comm)
        db.commit()
        return {"status": "ok", "lessons": clean}
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


# === CURSOS INTERACTIVOS MULTI-PROGRAMA (ORG, PAREJA, CONSTELACIONES, JÓVENES, PNL) ===
VALID_MULTI_COURSES = {"org", "pareja", "constelaciones", "jovenes", "pnl"}


@app.get("/api/course/multi/{course_key}")
async def get_multi_course(course_key: str, request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        if course_key not in VALID_MULTI_COURSES:
            return JSONResponse({"error": "Curso no válido."}, status_code=404)
        _, comm = _get_coach_progress(db)
        lessons = comm.get(f"{course_key}_course_lessons")
        return {"status": "ok", "lessons": lessons if isinstance(lessons, list) and len(lessons) > 0 else None}
    except Exception as e:
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.post("/api/coach/course/multi/{course_key}/save")
async def save_multi_course(course_key: str, request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user or user.role != "coach":
            return JSONResponse({"error": "No autorizado"}, status_code=403)
        if course_key not in VALID_MULTI_COURSES:
            return JSONResponse({"error": "Curso no válido."}, status_code=404)
        data = await request.json()
        lessons = data.get("lessons")
        if not isinstance(lessons, list):
            return JSONResponse({"error": "Formato de lecciones no válido."}, status_code=400)

        clean = []
        for idx, l in enumerate(lessons):
            if not isinstance(l, dict):
                continue
            pts = l.get("points") or []
            if isinstance(pts, str):
                pts = [p.strip() for p in pts.splitlines() if p.strip()]
            mats = l.get("materials") or []
            clean_mats = []
            for m in mats:
                if isinstance(m, dict) and (m.get("url") or m.get("data_url")):
                    clean_mats.append({
                        "name": str(m.get("name") or "Material de apoyo").strip(),
                        "url": str(m.get("url") or "").strip(),
                        "data_url": str(m.get("data_url") or "").strip(),
                        "file_name": str(m.get("file_name") or "").strip()
                    })
            clean.append({
                "id": str(l.get("id") or f"{course_key}{idx+1}").strip(),
                "short": str(l.get("short") or f"Lección {idx+1}").strip(),
                "title": str(l.get("title") or f"Lección {idx+1}").strip(),
                "intro": str(l.get("intro") or "").strip(),
                "points": [str(p).strip() for p in pts if str(p).strip()],
                "prompt": str(l.get("prompt") or "").strip(),
                "placeholder": str(l.get("placeholder") or "Escribe tu reflexión aquí...").strip(),
                "youtube_url": str(l.get("youtube_url") or "").strip(),
                "materials": clean_mats
            })

        prog, comm = _get_coach_progress(db, user)
        if not prog:
            return JSONResponse({"error": "No se encontró el perfil del administrador."}, status_code=500)
        comm[f"{course_key}_course_lessons"] = clean
        prog.active_commitments = json.dumps(comm)
        db.commit()
        return {"status": "ok", "lessons": clean}
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


# === HISTORIAL PERSISTENTE: HÁBITOS, AUTO-COACHING, BITÁCORAS + WHATSAPP ADMIN ===
@app.get("/api/student/personal-history")
async def get_student_personal_history(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        prog = db.query(UserProgress).filter(UserProgress.user_id == user.id).first()
        comm = json.loads(prog.active_commitments) if (prog and prog.active_commitments) else {}

        coach = db.query(User).filter(User.role == "coach").first()
        admin_phone = str(getattr(coach, "phone", "") or "").strip() if coach else ""
        if not admin_phone:
            from sqlalchemy import text as sa_text
            try:
                row = db.execute(sa_text("SELECT phone FROM users WHERE role = 'coach' LIMIT 1")).fetchone()
                if row and row[0]:
                    admin_phone = str(row[0]).strip()
            except Exception:
                pass

        return {
            "status": "ok",
            "habits_history": comm.get("habits_history", []) if isinstance(comm.get("habits_history"), list) else [],
            "autocoaching_history": comm.get("autocoaching_history", []) if isinstance(comm.get("autocoaching_history"), list) else [],
            "journal_history": comm.get("journal_history", []) if isinstance(comm.get("journal_history"), list) else [],
            "admin_phone": admin_phone
        }
    except Exception as e:
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.post("/api/student/personal-history/add")
async def add_student_personal_history(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        data = await request.json()
        kind = str(data.get("kind") or "").strip()  # habits | autocoaching | journal
        entry = data.get("entry")
        if kind not in ("habits", "autocoaching", "journal") or not isinstance(entry, dict):
            return JSONResponse({"error": "Datos no válidos."}, status_code=400)

        from datetime import datetime as dt_now
        entry["created_at"] = entry.get("created_at") or dt_now.now().strftime("%d/%m/%Y %H:%M")
        entry["id"] = str(entry.get("id") or int(dt_now.now().timestamp() * 1000))

        prog = db.query(UserProgress).filter(UserProgress.user_id == user.id).first()
        if not prog:
            prog = UserProgress(user_id=user.id, active_commitments="{}", sessions_history="[]")
            db.add(prog)
            db.commit()
            db.refresh(prog)

        comm = json.loads(prog.active_commitments) if prog.active_commitments else {}
        key = f"{kind}_history"
        arr = comm.get(key) if isinstance(comm.get(key), list) else []
        arr.insert(0, entry)
        comm[key] = arr[:100]
        prog.active_commitments = json.dumps(comm)
        db.commit()
        return {"status": "ok", "items": comm[key]}
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.post("/api/student/personal-history/delete")
async def delete_student_personal_history(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        data = await request.json()
        kind = str(data.get("kind") or "").strip()
        entry_id = str(data.get("id") or "").strip()
        if kind not in ("habits", "autocoaching", "journal") or not entry_id:
            return JSONResponse({"error": "Datos no válidos."}, status_code=400)

        prog = db.query(UserProgress).filter(UserProgress.user_id == user.id).first()
        if not prog:
            return {"status": "ok", "items": []}
        comm = json.loads(prog.active_commitments) if prog.active_commitments else {}
        key = f"{kind}_history"
        arr = comm.get(key) if isinstance(comm.get(key), list) else []
        comm[key] = [x for x in arr if str(x.get("id")) != entry_id]
        prog.active_commitments = json.dumps(comm)
        db.commit()
        return {"status": "ok", "items": comm[key]}
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


# === FASE 2: SINCRONIZACIÓN DE PROGRESO DE CURSOS Y RETOS DIARIOS (POSTGRESQL) ===
from database import LessonProgressRecord, DailyChallengeRecord

VALID_PROGRESS_SLUGS = {"dp", "softskills", "org", "pareja", "constelaciones", "jovenes", "pnl"}


@app.get("/api/course/progress/{course_slug}")
async def get_course_progress(course_slug: str, request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        if course_slug not in VALID_PROGRESS_SLUGS:
            return JSONResponse({"error": "Curso no válido."}, status_code=404)

        rows = (
            db.query(LessonProgressRecord)
            .filter(
                LessonProgressRecord.user_id == user.id,
                LessonProgressRecord.course_slug == course_slug,
            )
            .all()
        )
        viewed = [r.lesson_key for r in rows if r.viewed]
        completed = [r.lesson_key for r in rows if r.completed]
        notes = {r.lesson_key: (r.note or "") for r in rows if r.note}
        return {"status": "ok", "viewed": viewed, "completed": completed, "notes": notes}
    except Exception as e:
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.post("/api/course/progress/{course_slug}")
async def save_course_progress(course_slug: str, request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        if course_slug not in VALID_PROGRESS_SLUGS:
            return JSONResponse({"error": "Curso no válido."}, status_code=404)

        data = await request.json()
        lesson_key = str(data.get("lesson_key") or "").strip()
        if not lesson_key:
            return JSONResponse({"error": "Falta lesson_key."}, status_code=400)

        from datetime import datetime as _dt
        rec = (
            db.query(LessonProgressRecord)
            .filter(
                LessonProgressRecord.user_id == user.id,
                LessonProgressRecord.course_slug == course_slug,
                LessonProgressRecord.lesson_key == lesson_key,
            )
            .first()
        )
        if not rec:
            rec = LessonProgressRecord(
                user_id=user.id,
                course_slug=course_slug,
                lesson_key=lesson_key,
                viewed=0,
                completed=0,
                note="",
            )
            db.add(rec)

        if "viewed" in data:
            rec.viewed = 1 if data.get("viewed") else 0
        if "completed" in data:
            rec.completed = 1 if data.get("completed") else 0
            if rec.completed:
                rec.viewed = 1
        if "note" in data and data.get("note") is not None:
            rec.note = str(data.get("note"))
        rec.updated_at = _dt.now().isoformat()

        db.commit()
        return {"status": "ok"}
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.get("/api/challenges/daily/{program_slug}")
async def get_daily_challenges(program_slug: str, request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        from datetime import datetime as _dt
        day_key = request.query_params.get("day") or _dt.now().strftime("%Y-%m-%d")
        rows = (
            db.query(DailyChallengeRecord)
            .filter(
                DailyChallengeRecord.user_id == user.id,
                DailyChallengeRecord.program_slug == program_slug,
                DailyChallengeRecord.day_key == day_key,
                DailyChallengeRecord.completed == 1,
            )
            .all()
        )
        return {"status": "ok", "day": day_key, "completed": [r.challenge_idx for r in rows]}
    except Exception as e:
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.post("/api/challenges/daily/{program_slug}")
async def toggle_daily_challenge(program_slug: str, request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        data = await request.json()
        from datetime import datetime as _dt
        day_key = str(data.get("day") or _dt.now().strftime("%Y-%m-%d")).strip()
        idx = int(data.get("challenge_idx"))
        completed = 1 if data.get("completed", True) else 0

        rec = (
            db.query(DailyChallengeRecord)
            .filter(
                DailyChallengeRecord.user_id == user.id,
                DailyChallengeRecord.program_slug == program_slug,
                DailyChallengeRecord.day_key == day_key,
                DailyChallengeRecord.challenge_idx == idx,
            )
            .first()
        )
        if not rec:
            rec = DailyChallengeRecord(
                user_id=user.id,
                program_slug=program_slug,
                day_key=day_key,
                challenge_idx=idx,
                completed=completed,
            )
            db.add(rec)
        else:
            rec.completed = completed
            rec.updated_at = _dt.now().isoformat()

        db.commit()
        return {"status": "ok", "day": day_key, "challenge_idx": idx, "completed": bool(completed)}
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


# === CONFIGURACIÓN EXTRA DE PAGOS: ZINLI, PAYPAL Y VISIBILIDAD POR MÉTODO ===
def _default_payment_extra_config():
    return {
        "visibility": {
            "binance": True,
            "pagomovil": True,
            "zelle": True,
            "zinli": False,
            "paypal": False,
        },
        "zinli": {
            "email": "",
            "holder": "",
            "note": "",
            "qr": "",
        },
        "paypal": {
            "email": "",
            "holder": "",
            "link": "",
            "qr": "",
        },
    }


@app.get("/api/payments/extra-config")
async def get_payment_extra_config(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        coach = db.query(User).filter(User.role == "coach").first()
        cfg = _default_payment_extra_config()
        if coach:
            prog = db.query(UserProgress).filter(UserProgress.user_id == coach.id).first()
            comm = json.loads(prog.active_commitments) if (prog and prog.active_commitments) else {}
            saved = comm.get("payment_extra_config")
            if isinstance(saved, dict):
                if isinstance(saved.get("visibility"), dict):
                    cfg["visibility"].update({k: bool(v) for k, v in saved["visibility"].items() if k in cfg["visibility"]})
                for m in ("zinli", "paypal"):
                    if isinstance(saved.get(m), dict):
                        for k in cfg[m]:
                            if k in saved[m] and saved[m][k] is not None:
                                cfg[m][k] = str(saved[m][k])
        return {"status": "ok", "config": cfg}
    except Exception as e:
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.post("/api/payments/extra-config")
async def save_payment_extra_config(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user or user.role != "coach":
            return JSONResponse({"error": "Solo el administrador puede guardar métodos de pago."}, status_code=403)
        data = await request.json()
        cfg = _default_payment_extra_config()
        if isinstance(data.get("visibility"), dict):
            for k in cfg["visibility"]:
                if k in data["visibility"]:
                    cfg["visibility"][k] = bool(data["visibility"][k])
        for m in ("zinli", "paypal"):
            if isinstance(data.get(m), dict):
                for k in cfg[m]:
                    if k in data[m] and data[m][k] is not None:
                        cfg[m][k] = str(data[m][k]).strip() if k != "qr" else str(data[m][k])

        prog = db.query(UserProgress).filter(UserProgress.user_id == user.id).first()
        if not prog:
            prog = UserProgress(user_id=user.id, active_commitments="{}", sessions_history="[]")
            db.add(prog)
            db.commit()
            db.refresh(prog)

        comm = json.loads(prog.active_commitments) if prog.active_commitments else {}
        comm["payment_extra_config"] = cfg
        prog.active_commitments = json.dumps(comm)
        db.commit()
        return {"status": "ok", "config": cfg}
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.post("/api/coach/approve-session-request")
async def coach_approve_session_request(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user or user.role != "coach":
            return JSONResponse({"error": "No autorizado"}, status_code=403)
        data = await request.json()
        student_id = int(data.get("student_id"))
        req_id = str(data.get("req_id") or "")
        action = str(data.get("action") or "approve")

        prog = db.query(UserProgress).filter(UserProgress.user_id == student_id).first()
        if not prog:
            prog = UserProgress(user_id=student_id, active_commitments="{}", sessions_history="[]")
            db.add(prog)
            db.commit()
            db.refresh(prog)

        comm = json.loads(prog.active_commitments) if prog.active_commitments else {}
        hist = json.loads(prog.sessions_history) if prog.sessions_history else []

        if action == "grant_credit" or not req_id:
            comm["extra_credits"] = int(comm.get("extra_credits", 0)) + 1
        else:
            reqs = comm.get("session_requests", [])
            for r in reqs:
                if str(r.get("id")) == req_id:
                    if action == "approve" and r.get("status") != "approved":
                        was_paid_pending = (r.get("is_paid_session") and r.get("status") == "pending_payment")
                        if not was_paid_pending and r.get("is_paid_session"):
                            # Si ya tenía crédito pagado disponible, descontarlo
                            comm["extra_credits"] = max(0, int(comm.get("extra_credits", 0)) - 1)
                        # Sumar la sesión aprobada al contador de usadas
                        comm["sessions_used"] = int(comm.get("sessions_used", len(hist))) + 1
                        r["status"] = "approved"
                        r["counted"] = True
                        if r.get("preferred_date"):
                            comm["next_date"] = r["preferred_date"]
                            comm["goal"] = r.get("topic", comm.get("goal", ""))
                    elif action == "reject":
                        r["status"] = "rejected"
            comm["session_requests"] = reqs

        prog.active_commitments = json.dumps(comm)
        db.commit()
        return {
            "status": "ok",
            "sessions_used": int(comm.get("sessions_used", len(hist))),
            "extra_credits": int(comm.get("extra_credits", 0))
        }
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.post("/api/student/save-habits")
async def student_save_habits(request: Request):
    try:
        user = get_current_user(request)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        data = await request.json()
        habits = data.get("habits", [])

        _db = get_db()
        conn = next(_db) if hasattr(_db, "__next__") else _db
        cur = conn.cursor() if hasattr(conn, "cursor") else conn
        ph = "%s" if "psycopg" in str(type(conn)).lower() or hasattr(conn, "cursor") else "?"

        cur.execute(f"SELECT active_commitments FROM user_progress WHERE user_id = {ph}", (user["id"],))
        prog = cur.fetchone()
        if not prog:
            cur.execute(f"INSERT INTO user_progress (user_id) VALUES ({ph})", (user["id"],))
            conn.commit()
            raw_comm = "{}"
        else:
            raw_comm = prog["active_commitments"] if isinstance(prog, dict) else prog[0]

        comm = json.loads(raw_comm or "{}")
        comm["habits_audit"] = habits

        cur.execute(f"UPDATE user_progress SET active_commitments = {ph} WHERE user_id = {ph}", (json.dumps(comm), user["id"]))
        conn.commit()
        if hasattr(conn, "close"): conn.close()
        return {"status": "ok"}
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=400)


@app.post("/api/student/save-autocoaching")
async def student_save_autocoaching(request: Request):
    try:
        user = get_current_user(request)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        data = await request.json()
        session_obj = data.get("session")

        _db = get_db()
        conn = next(_db) if hasattr(_db, "__next__") else _db
        cur = conn.cursor() if hasattr(conn, "cursor") else conn
        ph = "%s" if "psycopg" in str(type(conn)).lower() or hasattr(conn, "cursor") else "?"

        cur.execute(f"SELECT active_commitments FROM user_progress WHERE user_id = {ph}", (user["id"],))
        prog = cur.fetchone()
        if not prog:
            cur.execute(f"INSERT INTO user_progress (user_id) VALUES ({ph})", (user["id"],))
            conn.commit()
            raw_comm = "{}"
        else:
            raw_comm = prog["active_commitments"] if isinstance(prog, dict) else prog[0]

        comm = json.loads(raw_comm or "{}")
        sessions = comm.get("autocoaching_sessions", [])
        if session_obj:
            sessions.insert(0, session_obj)
        comm["autocoaching_sessions"] = sessions[:30]

        cur.execute(f"UPDATE user_progress SET active_commitments = {ph} WHERE user_id = {ph}", (json.dumps(comm), user["id"]))
        conn.commit()
        if hasattr(conn, "close"): conn.close()
        return {"status": "ok"}
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=400)


@app.post("/api/student/save-journal")
async def student_save_journal(request: Request):
    try:
        user = get_current_user(request)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        data = await request.json()
        entry = data.get("entry")
        boost_wheel = bool(data.get("boost_wheel"))
        wheel_boosts = data.get("wheel_boosts", {})

        _db = get_db()
        conn = next(_db) if hasattr(_db, "__next__") else _db
        cur = conn.cursor() if hasattr(conn, "cursor") else conn
        ph = "%s" if "psycopg" in str(type(conn)).lower() or hasattr(conn, "cursor") else "?"

        cur.execute(f"SELECT active_commitments FROM user_progress WHERE user_id = {ph}", (user["id"],))
        prog = cur.fetchone()
        if not prog:
            cur.execute(f"INSERT INTO user_progress (user_id) VALUES ({ph})", (user["id"],))
            conn.commit()
            raw_comm = "{}"
        else:
            raw_comm = prog["active_commitments"] if isinstance(prog, dict) else prog[0]

        comm = json.loads(raw_comm or "{}")
        journals = comm.get("daily_journals", [])
        if entry:
            journals.insert(0, entry)
        comm["daily_journals"] = journals[:90]
        comm["wheel_boosts"] = wheel_boosts

        cur.execute(f"UPDATE user_progress SET active_commitments = {ph} WHERE user_id = {ph}", (json.dumps(comm), user["id"]))

        # Si el usuario eligió sumar avance a la Rueda de la Vida, actualizar wheel_data si existe
        if boost_wheel and entry and entry.get("area"):
            try:
                cur.execute(f"SELECT wheel_data FROM user_progress WHERE user_id = {ph}", (user["id"],))
                w_row = cur.fetchone()
                raw_w = (w_row["wheel_data"] if isinstance(w_row, dict) else w_row[0]) if w_row else "{}"
                w_data = json.loads(raw_w or "{}")
                if isinstance(w_data, dict) and w_data:
                    area_map = {
                        "Salud y Energía": ["salud", "energia", "físico", "fisico"],
                        "Trabajo y Finanzas": ["finanzas", "dinero", "trabajo", "carrera", "profesional"],
                        "Relaciones y Familia": ["familia", "pareja", "relaciones", "amigos", "social"],
                        "Desarrollo Personal": ["crecimiento", "desarrollo", "aprendizaje", "mente"],
                        "Paz Emocional y Mental": ["emocional", "espiritual", "paz", "mental", "ocio"],
                        "Propósito y Visión": ["proposito", "propósito", "vision", "contribución"]
                    }
                    keywords = area_map.get(entry["area"], [])
                    for k, val in w_data.items():
                        if any(kw in k.lower() for kw in keywords) and isinstance(val, (int, float)):
                            w_data[k] = min(10.0, round(float(val) + 0.2, 1))
                            break
                    cur.execute(f"UPDATE user_progress SET wheel_data = {ph} WHERE user_id = {ph}", (json.dumps(w_data), user["id"]))
            except Exception:
                if hasattr(conn, "rollback"): conn.rollback()

        conn.commit()
        if hasattr(conn, "close"): conn.close()
        return {"status": "ok"}
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=400)


@app.post("/api/student/save-mirror")
async def student_save_mirror(request: Request):
    try:
        user = get_current_user(request)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        data = await request.json()
        entry = data.get("entry")

        _db = get_db()
        conn = next(_db) if hasattr(_db, "__next__") else _db
        cur = conn.cursor() if hasattr(conn, "cursor") else conn
        ph = "%s" if "psycopg" in str(type(conn)).lower() or hasattr(conn, "cursor") else "?"

        cur.execute(f"SELECT active_commitments FROM user_progress WHERE user_id = {ph}", (user["id"],))
        prog = cur.fetchone()
        if not prog:
            cur.execute(f"INSERT INTO user_progress (user_id) VALUES ({ph})", (user["id"],))
            conn.commit()
            raw_comm = "{}"
        else:
            raw_comm = prog["active_commitments"] if isinstance(prog, dict) else prog[0]

        comm = json.loads(raw_comm or "{}")
        entries = comm.get("mirror_exercise", [])
        if entry:
            entries.insert(0, entry)
        comm["mirror_exercise"] = entries[:60]

        cur.execute(f"UPDATE user_progress SET active_commitments = {ph} WHERE user_id = {ph}", (json.dumps(comm), user["id"]))
        conn.commit()
        if hasattr(conn, "close"): conn.close()
        return {"status": "ok"}
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=400)


@app.post("/api/student/save-pnl")
async def student_save_pnl(request: Request):
    try:
        user = get_current_user(request)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        data = await request.json()
        pnl_program = data.get("pnl_program", {})

        _db = get_db()
        conn = next(_db) if hasattr(_db, "__next__") else _db
        cur = conn.cursor() if hasattr(conn, "cursor") else conn
        ph = "%s" if "psycopg" in str(type(conn)).lower() or hasattr(conn, "cursor") else "?"

        cur.execute(f"SELECT active_commitments FROM user_progress WHERE user_id = {ph}", (user["id"],))
        prog = cur.fetchone()
        if not prog:
            cur.execute(f"INSERT INTO user_progress (user_id) VALUES ({ph})", (user["id"],))
            conn.commit()
            raw_comm = "{}"
        else:
            raw_comm = prog["active_commitments"] if isinstance(prog, dict) else prog[0]

        comm = json.loads(raw_comm or "{}")
        comm["pnl_program"] = pnl_program

        cur.execute(f"UPDATE user_progress SET active_commitments = {ph} WHERE user_id = {ph}", (json.dumps(comm), user["id"]))
        conn.commit()
        if hasattr(conn, "close"): conn.close()
        return {"status": "ok"}
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=400)


@app.post("/api/coach/save-session")
async def save_coaching_session(request: Request, db: Session = Depends(get_db)):
    user = get_current_user(request, db)
    if not user or user.role != "coach":
        raise HTTPException(status_code=403, detail="No autorizado")
    payload = await request.json()
    prog = db.query(UserProgress).filter(UserProgress.user_id == int(payload["student_id"])).first()
    history = json.loads(prog.sessions_history) if prog.sessions_history else []
    answers = payload["answers"]
    history.insert(0, {
        "id": int(datetime.now().timestamp()),
        "date": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "session_type": payload.get("session_type", "Evaluación Inicial"),
        "answers": answers
    })
    prog.sessions_history = json.dumps(history)

    # Sincronizar automáticamente la Próxima Cita y Acuerdos visibles para el Alumno
    raw_actions = [line.strip() for line in (answers.get("q12") or "").split("\n") if line.strip()]
    if not raw_actions and answers.get("q12"):
        raw_actions = [answers.get("q12")]
    existing_comm = json.loads(prog.active_commitments) if prog.active_commitments else {}
    existing_comm.update({
        "next_date": answers.get("followup", "Por confirmar con el Coach"),
        "meeting_link": answers.get("meeting_link", ""),
        "goal": answers.get("q2", ""),
        "items": [{"text": act, "done": False} for act in raw_actions]
    })
    prog.active_commitments = json.dumps(existing_comm)
    db.commit()
    return {"status": "ok"}

@app.post("/api/coach/upload-resource")
async def upload_library_resource(
    request: Request, title: str = Form(...), category: str = Form("Desarrollo Personal"),
    description: str = Form(""), is_public: int = Form(0), external_url: str = Form(""),
    file: UploadFile = File(None), db: Session = Depends(get_db)
):
    user = get_current_user(request, db)
    if not user or user.role != "coach":
        raise HTTPException(status_code=403, detail="No autorizado")
    file_url = external_url.strip()
    file_name = "Enlace externo"
    if file and file.filename:
        safe_name = f"{int(datetime.now().timestamp())}_{file.filename.replace(' ', '_')}"
        dest_path = os.path.join("uploads", safe_name)
        with open(dest_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        file_url = f"/uploads/{safe_name}"
        file_name = file.filename
    db.add(LibraryResource(title=title, category=category, description=description, file_url=file_url, file_name=file_name, is_public=int(is_public)))
    db.commit()
    return RedirectResponse(url="/dashboard", status_code=303)

@app.post("/api/coach/toggle-resource-access")
async def toggle_resource_access(request: Request, db: Session = Depends(get_db)):
    user = get_current_user(request, db)
    if not user or user.role != "coach":
        raise HTTPException(status_code=403, detail="No autorizado")
    payload = await request.json()
    res = db.query(LibraryResource).filter(LibraryResource.id == int(payload["resource_id"])).first()
    allowed = json.loads(res.allowed_user_ids) if res.allowed_user_ids else []
    uid = int(payload["student_id"])
    if payload["enabled"] and uid not in allowed:
        allowed.append(uid)
    elif not payload["enabled"] and uid in allowed:
        allowed.remove(uid)
    res.allowed_user_ids = json.dumps(allowed)
    db.commit()
    return {"status": "ok"}

@app.delete("/api/coach/delete-resource/{res_id}")
async def delete_resource(res_id: int, request: Request, db: Session = Depends(get_db)):
    user = get_current_user(request, db)
    if not user or user.role != "coach":
        raise HTTPException(status_code=403, detail="No autorizado")
    res = db.query(LibraryResource).filter(LibraryResource.id == res_id).first()
    if res:
        db.delete(res)
        db.commit()
    return {"status": "ok"}

@app.post("/api/coach/create-company")
async def create_company(request: Request, db: Session = Depends(get_db)):
    user = get_current_user(request, db)
    if not user or user.role != "coach":
        raise HTTPException(status_code=403, detail="No autorizado")
    payload = await request.json()
    db.add(Company(name=payload["name"], industry=payload.get("industry", "Empresarial")))
    db.commit()
    return {"status": "ok"}

@app.post("/api/coach/assign-relations")
async def assign_relations(request: Request, db: Session = Depends(get_db)):
    user = get_current_user(request, db)
    if not user or user.role != "coach":
        raise HTTPException(status_code=403, detail="No autorizado")
    payload = await request.json()
    student = db.query(User).filter(User.id == int(payload["student_id"])).first()
    if "role" in payload and payload["role"] in ["alumno", "empresa_admin"]:
        student.role = payload["role"]
    if "company_id" in payload:
        student.company_id = int(payload["company_id"]) if payload["company_id"] else None
    if "partner_id" in payload:
        new_partner_id = int(payload["partner_id"]) if payload["partner_id"] else None
        student.partner_id = new_partner_id
        if new_partner_id:
            partner = db.query(User).filter(User.id == new_partner_id).first()
            if partner:
                partner.partner_id = student.id
    db.commit()
    return {"status": "ok"}

@app.post("/api/coach/update-permissions")
async def update_student_permissions(request: Request, db: Session = Depends(get_db)):
    user = get_current_user(request, db)
    if not user or user.role != "coach":
        raise HTTPException(status_code=403, detail="No autorizado")
    payload = await request.json()
    prog = db.query(UserProgress).filter(UserProgress.user_id == int(payload["student_id"])).first()
    prog.permissions = json.dumps(payload["permissions"])
    db.commit()
    return {"status": "ok"}

@app.post("/api/coach/create-activity")
async def create_activity(request: Request, db: Session = Depends(get_db)):
    user = get_current_user(request, db)
    if not user or user.role != "coach":
        raise HTTPException(status_code=403, detail="No autorizado")
    payload = await request.json()
    target_u = payload.get("target_user_id")
    target_c = payload.get("target_company_id")
    db.add(DailyActivity(title=payload["title"], area=payload.get("area", "CRECIMIENTO PERSONAL"), instructions=payload["instructions"], target_user_id=int(target_u) if target_u else None, target_company_id=int(target_c) if target_c else None))
    db.commit()
    return {"status": "ok"}

@app.delete("/api/coach/delete-activity/{activity_id}")
async def delete_activity(activity_id: int, request: Request, db: Session = Depends(get_db)):
    user = get_current_user(request, db)
    if not user or user.role != "coach":
        raise HTTPException(status_code=403, detail="No autorizado")
    act = db.query(DailyActivity).filter(DailyActivity.id == activity_id).first()
    if act:
        db.delete(act)
        db.commit()
    return {"status": "ok"}

# === FASE 3: PÁGINAS LEGALES ===
@app.get("/terminos", response_class=HTMLResponse)
async def terminos_page(request: Request):
    return templates.TemplateResponse("terminos.html", {"request": request})


@app.get("/privacidad", response_class=HTMLResponse)
async def privacidad_page(request: Request):
    return templates.TemplateResponse("privacidad.html", {"request": request})




# === PWA: MANIFEST Y SERVICE WORKER ===
from fastapi.responses import FileResponse


@app.get("/manifest.json")
async def pwa_manifest():
    return FileResponse("static/manifest.json", media_type="application/manifest+json")


@app.get("/sw.js")
async def pwa_sw():
    return FileResponse("static/sw.js", media_type="application/javascript")




# === FIX PWA: evitar 405 si el ícono instalado abre GET /login ===
from fastapi.responses import RedirectResponse


@app.get("/login")
async def login_redirect():
    return RedirectResponse(url="/", status_code=302)


# === SEGURIDAD BIOMÉTRICA: WEBAUTHN (HUELLA / FACE ID / DISPOSITIVOS VINCULADOS) ===
from datetime import datetime as _wa_dt
from urllib.parse import urlparse as _wa_urlparse
from database import PasskeyCredential
from webauthn import (
    generate_registration_options,
    verify_registration_response,
    generate_authentication_options,
    verify_authentication_response,
    options_to_json,
)


def options_to_json_dict(opts):
    return json.loads(options_to_json(opts))
from webauthn.helpers import bytes_to_base64url, base64url_to_bytes
from webauthn.helpers.structs import (
    PublicKeyCredentialDescriptor,
    AuthenticatorSelectionCriteria,
    UserVerificationRequirement,
    ResidentKeyRequirement,
    AuthenticatorAttachment,
)

# Desafíos temporales en memoria (suficiente para 1 worker en Render)
_WEBAUTHN_CHALLENGES = {}


def _wa_rp_context(request: Request):
    host = (request.headers.get("x-forwarded-host") or request.url.hostname or "localhost").split(":")[0].strip()
    proto = (request.headers.get("x-forwarded-proto") or request.url.scheme or "https").split(",")[0].strip()
    origin_hdr = request.headers.get("origin")
    if origin_hdr:
        origin = origin_hdr.rstrip("/")
        parsed = _wa_urlparse(origin)
        if parsed.hostname:
            host = parsed.hostname
    else:
        port = request.url.port
        if port and port not in (80, 443):
            origin = f"{proto}://{host}:{port}"
        else:
            origin = f"{proto}://{host}"
    return host, origin


def _wa_guess_device_name(user_agent: str) -> str:
    ua = (user_agent or "").lower()
    if "iphone" in ua:
        return "iPhone (Face ID / Touch ID)"
    if "ipad" in ua:
        return "iPad (Face ID / Touch ID)"
    if "android" in ua:
        return "Android (Huella / Biometría)"
    if "windows" in ua:
        return "PC Windows (Windows Hello)"
    if "macintosh" in ua or "mac os" in ua:
        return "Mac (Touch ID)"
    return "Dispositivo vinculado"


@app.get("/api/webauthn/devices")
async def wa_list_devices(request: Request, db: Session = Depends(get_db)):
    user = get_current_user(request, db)
    if not user:
        return JSONResponse({"error": "No autorizado"}, status_code=401)
    rows = db.query(PasskeyCredential).filter(PasskeyCredential.user_id == user.id).order_by(PasskeyCredential.id.desc()).all()
    return {
        "status": "ok",
        "devices": [
            {
                "id": r.id,
                "device_name": r.device_name or "Dispositivo",
                "created_at": r.created_at or "",
                "last_used_at": r.last_used_at or "",
            }
            for r in rows
        ],
    }


@app.delete("/api/webauthn/devices/{device_id}")
async def wa_delete_device(device_id: int, request: Request, db: Session = Depends(get_db)):
    user = get_current_user(request, db)
    if not user:
        return JSONResponse({"error": "No autorizado"}, status_code=401)
    rec = (
        db.query(PasskeyCredential)
        .filter(PasskeyCredential.id == device_id, PasskeyCredential.user_id == user.id)
        .first()
    )
    if not rec:
        return JSONResponse({"error": "Dispositivo no encontrado."}, status_code=404)
    db.delete(rec)
    db.commit()
    return {"status": "ok"}


@app.post("/api/webauthn/register/options")
async def wa_register_options(request: Request, db: Session = Depends(get_db)):
    user = get_current_user(request, db)
    if not user:
        return JSONResponse({"error": "No autorizado"}, status_code=401)
    rp_id, _origin = _wa_rp_context(request)
    existing = db.query(PasskeyCredential).filter(PasskeyCredential.user_id == user.id).all()
    exclude = [
        PublicKeyCredentialDescriptor(id=base64url_to_bytes(c.credential_id))
        for c in existing
    ]
    opts = generate_registration_options(
        rp_id=rp_id,
        rp_name="ElevaTuVida",
        user_id=str(user.id).encode("utf-8"),
        user_name=user.email,
        user_display_name=getattr(user, "full_name", None) or user.email,
        exclude_credentials=exclude,
        authenticator_selection=AuthenticatorSelectionCriteria(
            authenticator_attachment=AuthenticatorAttachment.PLATFORM,
            resident_key=ResidentKeyRequirement.PREFERRED,
            user_verification=UserVerificationRequirement.REQUIRED,
        ),
    )
    _WEBAUTHN_CHALLENGES[f"reg:{user.id}"] = bytes_to_base64url(opts.challenge)
    return {"status": "ok", "options": options_to_json_dict(opts)}


@app.post("/api/webauthn/register/verify")
async def wa_register_verify(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        data = await request.json()
        expected_b64 = _WEBAUTHN_CHALLENGES.pop(f"reg:{user.id}", None)
        if not expected_b64:
            return JSONResponse({"error": "Desafío expirado. Intenta de nuevo."}, status_code=400)

        rp_id, origin = _wa_rp_context(request)
        verification = verify_registration_response(
            credential=data.get("credential"),
            expected_challenge=base64url_to_bytes(expected_b64),
            expected_rp_id=rp_id,
            expected_origin=origin,
            require_user_verification=True,
        )

        device_name = str(data.get("device_name") or "").strip() or _wa_guess_device_name(request.headers.get("user-agent", ""))
        rec = PasskeyCredential(
            user_id=user.id,
            credential_id=bytes_to_base64url(verification.credential_id),
            public_key=bytes_to_base64url(verification.credential_public_key),
            sign_count=int(verification.sign_count or 0),
            device_name=device_name[:155],
            created_at=_wa_dt.now().strftime("%d/%m/%Y %H:%M"),
            last_used_at=_wa_dt.now().strftime("%d/%m/%Y %H:%M"),
        )
        db.add(rec)
        db.commit()
        return {"status": "ok", "device_id": rec.id, "device_name": rec.device_name}
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"No se pudo vincular el dispositivo: {str(e)}"}, status_code=400)


@app.post("/api/webauthn/login/options")
async def wa_login_options(request: Request, db: Session = Depends(get_db)):
    try:
        data = {}
        try:
            data = await request.json()
        except Exception:
            data = {}
        email = str(data.get("email") or "").strip().lower()
        rp_id, _origin = _wa_rp_context(request)

        allow_creds = []
        if email:
            user = db.query(User).filter(User.email == email).first()
            if user:
                rows = db.query(PasskeyCredential).filter(PasskeyCredential.user_id == user.id).all()
                allow_creds = [
                    PublicKeyCredentialDescriptor(id=base64url_to_bytes(r.credential_id))
                    for r in rows
                ]
            if not allow_creds:
                return JSONResponse({"error": "Este correo aún no tiene Huella / Face ID vinculado."}, status_code=404)

        kwargs = {
            "rp_id": rp_id,
            "user_verification": UserVerificationRequirement.REQUIRED,
        }
        if allow_creds:
            kwargs["allow_credentials"] = allow_creds

        opts = generate_authentication_options(**kwargs)
        ch_b64 = bytes_to_base64url(opts.challenge)
        _WEBAUTHN_CHALLENGES[f"auth:{ch_b64}"] = email or "*"
        return {"status": "ok", "challenge": ch_b64, "options": options_to_json_dict(opts)}
    except Exception as e:
        return JSONResponse({"error": f"Error al iniciar verificación ({type(e).__name__}): {str(e)}"}, status_code=400)


@app.post("/api/webauthn/login/verify")
async def wa_login_verify(request: Request, db: Session = Depends(get_db)):
    try:
        data = await request.json()
        ch_b64 = str(data.get("challenge") or "")
        cred_payload = data.get("credential") or {}
        if not ch_b64 or ch_b64 not in (k.split("auth:", 1)[-1] for k in _WEBAUTHN_CHALLENGES if k.startswith("auth:")):
            return JSONResponse({"error": "Sesión biométrica expirada. Intenta nuevamente."}, status_code=400)
        _WEBAUTHN_CHALLENGES.pop(f"auth:{ch_b64}", None)

        cred_id = str(cred_payload.get("id") or "")
        rec = db.query(PasskeyCredential).filter(PasskeyCredential.credential_id == cred_id).first()
        if not rec:
            return JSONResponse({"error": "Dispositivo no reconocido o fue desvinculado."}, status_code=404)

        user = db.query(User).filter(User.id == rec.user_id).first()
        if not user:
            return JSONResponse({"error": "Usuario no encontrado."}, status_code=404)

        rp_id, origin = _wa_rp_context(request)
        verification = verify_authentication_response(
            credential=cred_payload,
            expected_challenge=base64url_to_bytes(ch_b64),
            expected_rp_id=rp_id,
            expected_origin=origin,
            credential_public_key=base64url_to_bytes(rec.public_key),
            credential_current_sign_count=int(rec.sign_count or 0),
            require_user_verification=True,
        )
        rec.sign_count = int(verification.new_sign_count or rec.sign_count or 0)
        rec.last_used_at = _wa_dt.now().strftime("%d/%m/%Y %H:%M")
        db.commit()

        # Iniciar sesión compatible con SessionMiddleware (request.session) o cookie de usuario
        resp = JSONResponse({"status": "ok", "redirect": "/"})
        if hasattr(request, "session"):
            request.session["user_id"] = user.id
            request.session["email"] = user.email
        try:
            # Si el proyecto usa create_access_token o similar, reutilizarlo si existe
            if "create_access_token" in globals():
                tok = create_access_token({"sub": user.email, "user_id": user.id})
                resp.set_cookie("access_token", f"Bearer {tok}", httponly=True, samesite="lax")
        except Exception:
            pass
        return resp
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"Verificación biométrica fallida: {str(e)}"}, status_code=400)




# === OPCIONES DE USUARIO: PERFIL (NOMBRE Y WHATSAPP / TELÉFONO) ===
@app.get("/api/user/profile")
async def get_user_profile(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        full_name = getattr(user, "full_name", None) or getattr(user, "name", None) or ""
        phone = getattr(user, "phone", None) or getattr(user, "whatsapp", None) or ""
        if not phone:
            prog = db.query(UserProgress).filter(UserProgress.user_id == user.id).first()
            comm = json.loads(prog.active_commitments) if (prog and prog.active_commitments) else {}
            phone = (comm.get("user_profile") or {}).get("phone", "")
        return {
            "status": "ok",
            "profile": {
                "full_name": str(full_name or ""),
                "email": str(getattr(user, "email", "") or ""),
                "phone": str(phone or ""),
            },
        }
    except Exception as e:
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


@app.post("/api/user/profile")
async def update_user_profile(request: Request, db: Session = Depends(get_db)):
    try:
        user = get_current_user(request, db)
        if not user:
            return JSONResponse({"error": "No autorizado"}, status_code=401)
        data = await request.json()
        full_name = str(data.get("full_name") or "").strip()
        phone = str(data.get("phone") or "").strip()

        if full_name:
            if hasattr(user, "full_name"):
                user.full_name = full_name[:150]
            elif hasattr(user, "name"):
                user.name = full_name[:150]

        if hasattr(user, "phone"):
            user.phone = phone[:40]
        if hasattr(user, "whatsapp"):
            user.whatsapp = phone[:40]

        # Respaldo en UserProgress para asegurar persistencia
        prog = db.query(UserProgress).filter(UserProgress.user_id == user.id).first()
        if not prog:
            prog = UserProgress(user_id=user.id, active_commitments="{}", sessions_history="[]")
            db.add(prog)
            db.commit()
            db.refresh(prog)
        comm = json.loads(prog.active_commitments) if prog.active_commitments else {}
        comm["user_profile"] = {
            "full_name": full_name[:150],
            "phone": phone[:40],
        }
        prog.active_commitments = json.dumps(comm)

        db.commit()
        return {
            "status": "ok",
            "profile": {
                "full_name": getattr(user, "full_name", None) or getattr(user, "name", None) or full_name,
                "email": str(getattr(user, "email", "") or ""),
                "phone": phone,
            },
        }
    except Exception as e:
        db.rollback()
        return JSONResponse({"error": f"{type(e).__name__}: {str(e)}"}, status_code=400)


