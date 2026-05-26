from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import io
import csv
import logging
import bcrypt
import jwt
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Annotated

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, Query
from fastapi.responses import StreamingResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId
from pydantic import BaseModel, Field, EmailStr, BeforeValidator, ConfigDict
import uuid


# ============================================================
# MongoDB connection
# ============================================================
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]


# ============================================================
# JWT helpers
# ============================================================
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 24h for admin tool


def get_jwt_secret() -> str:
    return os.environ["JWT_SECRET"]


def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))


def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES),
        "type": "access",
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)


# ============================================================
# Models
# ============================================================

def _str_id(v):
    if isinstance(v, ObjectId):
        return str(v)
    return str(v)


PyObjectId = Annotated[str, BeforeValidator(_str_id)]


class LeadCreate(BaseModel):
    name: str
    email: EmailStr
    phone: Optional[str] = ""
    company: Optional[str] = ""
    source: Optional[str] = "Website"
    message: Optional[str] = ""


class LeadStatusUpdate(BaseModel):
    status: str  # New | Contacted | Converted


class NoteCreate(BaseModel):
    content: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


VALID_STATUSES = {"New", "Contacted", "Converted"}


# ============================================================
# App + Router
# ============================================================
app = FastAPI(title="Mini CRM API")
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


# ============================================================
# Auth dependency
# ============================================================
async def get_current_user(request: Request) -> dict:
    token = None
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header[7:]
    if not token:
        token = request.cookies.get("access_token")
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user["id"] = str(user["_id"])
        del user["_id"]
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


# ============================================================
# Helpers
# ============================================================
def serialize_lead(doc: dict) -> dict:
    return {
        "id": str(doc["_id"]),
        "name": doc.get("name", ""),
        "email": doc.get("email", ""),
        "phone": doc.get("phone", ""),
        "company": doc.get("company", ""),
        "source": doc.get("source", ""),
        "message": doc.get("message", ""),
        "status": doc.get("status", "New"),
        "notes": doc.get("notes", []),
        "created_at": doc.get("created_at"),
        "updated_at": doc.get("updated_at"),
    }


async def log_activity(action: str, entity: str, entity_id: str, details: str, actor: str = "system"):
    await db.activity_logs.insert_one({
        "action": action,
        "entity": entity,
        "entity_id": entity_id,
        "details": details,
        "actor": actor,
        "created_at": datetime.now(timezone.utc).isoformat(),
    })


async def send_new_lead_email(lead: dict):
    """MOCKED email notification. Logs to console for now."""
    logger.info(
        "[MOCKED EMAIL] New lead received: name=%s email=%s company=%s source=%s",
        lead.get("name"), lead.get("email"), lead.get("company"), lead.get("source"),
    )


# ============================================================
# Auth routes
# ============================================================
@api_router.post("/auth/login")
async def login(payload: LoginRequest, response: Response):
    email = payload.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(str(user["_id"]), email)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": str(user["_id"]),
            "email": user["email"],
            "name": user.get("name", "Admin"),
            "role": user.get("role", "admin"),
        }
    }


@api_router.get("/auth/me")
async def me(user=Depends(get_current_user)):
    return user


@api_router.post("/auth/logout")
async def logout(user=Depends(get_current_user)):
    await log_activity("logout", "user", user["id"], f"{user['email']} logged out", actor=user["email"])
    return {"ok": True}


# ============================================================
# Public Lead route (contact form)
# ============================================================
@api_router.post("/public/leads")
async def public_create_lead(payload: LeadCreate):
    now = datetime.now(timezone.utc).isoformat()
    doc = {
        "name": payload.name.strip(),
        "email": payload.email.lower().strip(),
        "phone": (payload.phone or "").strip(),
        "company": (payload.company or "").strip(),
        "source": (payload.source or "Website").strip() or "Website",
        "message": (payload.message or "").strip(),
        "status": "New",
        "notes": [],
        "created_at": now,
        "updated_at": now,
    }
    result = await db.leads.insert_one(doc)
    doc["_id"] = result.inserted_id
    await log_activity(
        "create", "lead", str(result.inserted_id),
        f"New lead created via {doc['source']}: {doc['name']} ({doc['email']})",
        actor="public",
    )
    await send_new_lead_email(doc)
    return serialize_lead(doc)


# ============================================================
# Admin Lead routes
# ============================================================
@api_router.get("/leads")
async def list_leads(
    user=Depends(get_current_user),
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort: str = "newest",
):
    query: dict = {}
    if status and status != "All":
        query["status"] = status
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"email": {"$regex": search, "$options": "i"}},
            {"company": {"$regex": search, "$options": "i"}},
            {"phone": {"$regex": search, "$options": "i"}},
        ]
    sort_field = "created_at"
    sort_dir = -1 if sort == "newest" else 1
    if sort == "status":
        sort_field = "status"
        sort_dir = 1
    cursor = db.leads.find(query).sort(sort_field, sort_dir)
    docs = await cursor.to_list(1000)
    return [serialize_lead(d) for d in docs]


@api_router.post("/leads")
async def create_lead(payload: LeadCreate, user=Depends(get_current_user)):
    now = datetime.now(timezone.utc).isoformat()
    doc = {
        "name": payload.name.strip(),
        "email": payload.email.lower().strip(),
        "phone": (payload.phone or "").strip(),
        "company": (payload.company or "").strip(),
        "source": (payload.source or "Manual").strip() or "Manual",
        "message": (payload.message or "").strip(),
        "status": "New",
        "notes": [],
        "created_at": now,
        "updated_at": now,
    }
    result = await db.leads.insert_one(doc)
    doc["_id"] = result.inserted_id
    await log_activity(
        "create", "lead", str(result.inserted_id),
        f"Lead created manually: {doc['name']} ({doc['email']})",
        actor=user["email"],
    )
    return serialize_lead(doc)


@api_router.get("/leads/{lead_id}")
async def get_lead(lead_id: str, user=Depends(get_current_user)):
    try:
        doc = await db.leads.find_one({"_id": ObjectId(lead_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid lead id")
    if not doc:
        raise HTTPException(status_code=404, detail="Lead not found")
    return serialize_lead(doc)


@api_router.patch("/leads/{lead_id}/status")
async def update_lead_status(lead_id: str, payload: LeadStatusUpdate, user=Depends(get_current_user)):
    if payload.status not in VALID_STATUSES:
        raise HTTPException(status_code=400, detail="Invalid status")
    try:
        doc = await db.leads.find_one({"_id": ObjectId(lead_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid lead id")
    if not doc:
        raise HTTPException(status_code=404, detail="Lead not found")
    old_status = doc.get("status", "New")
    now = datetime.now(timezone.utc).isoformat()
    await db.leads.update_one(
        {"_id": ObjectId(lead_id)},
        {"$set": {"status": payload.status, "updated_at": now}},
    )
    await log_activity(
        "status_change", "lead", lead_id,
        f"Status changed from {old_status} to {payload.status} for {doc.get('name')}",
        actor=user["email"],
    )
    doc["status"] = payload.status
    doc["updated_at"] = now
    return serialize_lead(doc)


@api_router.post("/leads/{lead_id}/notes")
async def add_note(lead_id: str, payload: NoteCreate, user=Depends(get_current_user)):
    try:
        doc = await db.leads.find_one({"_id": ObjectId(lead_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid lead id")
    if not doc:
        raise HTTPException(status_code=404, detail="Lead not found")
    note = {
        "id": str(uuid.uuid4()),
        "content": payload.content.strip(),
        "author": user["email"],
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.leads.update_one(
        {"_id": ObjectId(lead_id)},
        {"$push": {"notes": note}, "$set": {"updated_at": note["created_at"]}},
    )
    await log_activity(
        "note", "lead", lead_id,
        f"Note added to {doc.get('name')}: \"{note['content'][:60]}\"",
        actor=user["email"],
    )
    return note


@api_router.delete("/leads/{lead_id}")
async def delete_lead(lead_id: str, user=Depends(get_current_user)):
    try:
        doc = await db.leads.find_one({"_id": ObjectId(lead_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid lead id")
    if not doc:
        raise HTTPException(status_code=404, detail="Lead not found")
    await db.leads.delete_one({"_id": ObjectId(lead_id)})
    await log_activity(
        "delete", "lead", lead_id,
        f"Lead deleted: {doc.get('name')} ({doc.get('email')})",
        actor=user["email"],
    )
    return {"ok": True}


# ============================================================
# CSV Export
# ============================================================
@api_router.get("/leads/export/csv")
async def export_leads_csv(user=Depends(get_current_user)):
    docs = await db.leads.find({}).sort("created_at", -1).to_list(10000)
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Name", "Email", "Phone", "Company", "Source", "Status", "Message", "Created At", "Updated At"])
    for d in docs:
        writer.writerow([
            d.get("name", ""),
            d.get("email", ""),
            d.get("phone", ""),
            d.get("company", ""),
            d.get("source", ""),
            d.get("status", ""),
            d.get("message", ""),
            d.get("created_at", ""),
            d.get("updated_at", ""),
        ])
    output.seek(0)
    await log_activity("export", "lead", "all", f"Exported {len(docs)} leads to CSV", actor=user["email"])
    headers = {"Content-Disposition": "attachment; filename=leads.csv"}
    return StreamingResponse(iter([output.getvalue()]), media_type="text/csv", headers=headers)


# ============================================================
# Analytics
# ============================================================
@api_router.get("/analytics/summary")
async def analytics_summary(user=Depends(get_current_user)):
    pipeline = [{"$group": {"_id": "$status", "count": {"$sum": 1}}}]
    agg = await db.leads.aggregate(pipeline).to_list(100)
    by_status = {row["_id"]: row["count"] for row in agg}
    total = sum(by_status.values())
    new_count = by_status.get("New", 0)
    contacted = by_status.get("Contacted", 0)
    converted = by_status.get("Converted", 0)
    conversion_rate = round((converted / total) * 100, 1) if total else 0.0

    # Last 7 days breakdown
    seven_days_ago = (datetime.now(timezone.utc) - timedelta(days=7)).isoformat()
    recent = await db.leads.find({"created_at": {"$gte": seven_days_ago}}).to_list(10000)
    by_day: dict = {}
    for i in range(7):
        day = (datetime.now(timezone.utc) - timedelta(days=6 - i)).strftime("%Y-%m-%d")
        by_day[day] = 0
    for d in recent:
        ca = d.get("created_at", "")
        if isinstance(ca, str) and len(ca) >= 10:
            day = ca[:10]
            if day in by_day:
                by_day[day] += 1
    timeseries = [{"date": k, "count": v} for k, v in by_day.items()]

    # Source breakdown
    src_pipeline = [{"$group": {"_id": "$source", "count": {"$sum": 1}}}]
    src_agg = await db.leads.aggregate(src_pipeline).to_list(100)
    sources = [{"source": r["_id"] or "Unknown", "count": r["count"]} for r in src_agg]

    return {
        "total": total,
        "new": new_count,
        "contacted": contacted,
        "converted": converted,
        "conversion_rate": conversion_rate,
        "timeseries": timeseries,
        "sources": sources,
    }


# ============================================================
# Activity logs
# ============================================================
@api_router.get("/activity")
async def list_activity(user=Depends(get_current_user), limit: int = Query(100, le=500)):
    docs = await db.activity_logs.find({}).sort("created_at", -1).limit(limit).to_list(limit)
    return [{
        "id": str(d["_id"]),
        "action": d.get("action"),
        "entity": d.get("entity"),
        "entity_id": d.get("entity_id"),
        "details": d.get("details"),
        "actor": d.get("actor"),
        "created_at": d.get("created_at"),
    } for d in docs]


# ============================================================
# Health
# ============================================================
@api_router.get("/")
async def root():
    return {"message": "Mini CRM API", "status": "ok"}


# ============================================================
# Register router + CORS
# ============================================================
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================
# Startup: seed admin + indexes
# ============================================================
@app.on_event("startup")
async def on_startup():
    await db.users.create_index("email", unique=True)
    await db.leads.create_index("created_at")
    await db.leads.create_index("status")
    await db.activity_logs.create_index("created_at")

    admin_email = os.environ.get("ADMIN_EMAIL", "admin@crm.com").lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "Admin@123")
    existing = await db.users.find_one({"email": admin_email})
    if existing is None:
        await db.users.insert_one({
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "name": "Admin",
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info("Seeded admin user: %s", admin_email)
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one(
            {"email": admin_email},
            {"$set": {"password_hash": hash_password(admin_password)}},
        )
        logger.info("Updated admin password for %s", admin_email)


@app.on_event("shutdown")
async def on_shutdown():
    client.close()
