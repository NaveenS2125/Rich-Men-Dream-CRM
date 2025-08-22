from fastapi import FastAPI, APIRouter, Depends, HTTPException, status, Query, UploadFile, File, Form
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import FileResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta, timezone
from passlib.context import CryptContext
from jose import JWTError, jwt
import os
import logging
import uuid
import shutil
import mimetypes
from pathlib import Path
from dotenv import load_dotenv
from enum import Enum

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
SECRET_KEY = os.environ.get('SECRET_KEY', 'your-secret-key-here')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

# Create the main app
app = FastAPI(title="Rich Men Dream CRM", version="1.0.0")
api_router = APIRouter(prefix="/api")

# Enums
class UserRole(str, Enum):
    ADMIN = "admin"
    AGENT = "agent"
    VIEWER = "viewer"

class LeadStatus(str, Enum):
    NEW = "new"
    CONTACTED = "contacted"
    QUALIFIED = "qualified"
    VIEWING_SCHEDULED = "viewing_scheduled"
    OFFER_MADE = "offer_made"
    CLOSED_WON = "closed_won"
    CLOSED_LOST = "closed_lost"

class PropertyType(str, Enum):
    APARTMENT = "apartment"
    HOUSE = "house"
    CONDO = "condo"
    TOWNHOUSE = "townhouse"
    COMMERCIAL = "commercial"

class PropertyStatus(str, Enum):
    AVAILABLE = "available"
    UNDER_CONTRACT = "under_contract"
    SOLD = "sold"

class ViewingStatus(str, Enum):
    SCHEDULED = "scheduled"
    COMPLETED = "completed"
    CANCELLED = "cancelled"

class DealStage(str, Enum):
    PROSPECT = "prospect"
    QUALIFIED = "qualified"
    PROPOSAL = "proposal"
    NEGOTIATION = "negotiation"
    CLOSED_WON = "closed_won"
    CLOSED_LOST = "closed_lost"

# Helper functions
def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    
    user = await db.users.find_one({"id": user_id})
    if user is None:
        raise credentials_exception
    return User(**user)

# Pydantic Models
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    role: UserRole
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    email: EmailStr
    name: str
    password: str
    role: UserRole = UserRole.AGENT

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str

class Lead(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    first_name: str
    last_name: str
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    status: LeadStatus = LeadStatus.NEW
    assigned_agent_id: Optional[str] = None
    budget_min: Optional[float] = None
    budget_max: Optional[float] = None
    preferred_location: Optional[str] = None
    property_type: Optional[PropertyType] = None
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class LeadCreate(BaseModel):
    first_name: str
    last_name: str
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    budget_min: Optional[float] = None
    budget_max: Optional[float] = None
    preferred_location: Optional[str] = None
    property_type: Optional[PropertyType] = None
    notes: Optional[str] = None

class LeadUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    status: Optional[LeadStatus] = None
    assigned_agent_id: Optional[str] = None
    budget_min: Optional[float] = None
    budget_max: Optional[float] = None
    preferred_location: Optional[str] = None
    property_type: Optional[PropertyType] = None
    notes: Optional[str] = None

class Property(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str
    property_type: PropertyType
    price: float
    address: str
    city: str
    state: str
    zip_code: str
    bedrooms: int
    bathrooms: float
    square_feet: Optional[int] = None
    lot_size: Optional[float] = None
    year_built: Optional[int] = None
    status: PropertyStatus = PropertyStatus.AVAILABLE
    images: List[str] = []
    features: List[str] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PropertyCreate(BaseModel):
    title: str
    description: str
    property_type: PropertyType
    price: float
    address: str
    city: str
    state: str
    zip_code: str
    bedrooms: int
    bathrooms: float
    square_feet: Optional[int] = None
    lot_size: Optional[float] = None
    year_built: Optional[int] = None
    features: List[str] = []

class PropertyUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    property_type: Optional[PropertyType] = None
    price: Optional[float] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    zip_code: Optional[str] = None
    bedrooms: Optional[int] = None
    bathrooms: Optional[float] = None
    square_feet: Optional[int] = None
    lot_size: Optional[float] = None
    year_built: Optional[int] = None
    status: Optional[PropertyStatus] = None
    features: Optional[List[str]] = None

class Viewing(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    lead_id: str
    property_id: str
    agent_id: str
    scheduled_date: datetime
    status: ViewingStatus = ViewingStatus.SCHEDULED
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ViewingCreate(BaseModel):
    lead_id: str
    property_id: str
    agent_id: str
    scheduled_date: datetime
    notes: Optional[str] = None

class ViewingUpdate(BaseModel):
    scheduled_date: Optional[datetime] = None
    status: Optional[ViewingStatus] = None
    notes: Optional[str] = None

class Deal(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    lead_id: str
    property_id: str
    agent_id: str
    stage: DealStage = DealStage.PROSPECT
    value: float
    commission_rate: float = 0.03  # 3% default
    commission_amount: Optional[float] = None
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class DealCreate(BaseModel):
    lead_id: str
    property_id: str
    agent_id: str
    value: float
    commission_rate: float = 0.03
    notes: Optional[str] = None

class DealUpdate(BaseModel):
    stage: Optional[DealStage] = None
    value: Optional[float] = None
    commission_rate: Optional[float] = None
    notes: Optional[str] = None

# Commission Models
class CommissionRecord(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    deal_id: str
    agent_id: str
    amount: float
    rate: float
    deal_value: float
    status: str = "pending"  # pending, paid, cancelled
    paid_date: Optional[datetime] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AgentCommissionSettings(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    agent_id: str
    default_rate: float = 0.03
    property_type_rates: Dict[str, float] = {}  # Custom rates per property type
    tier_thresholds: Dict[str, float] = {}  # Commission tiers based on performance
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CommissionPayment(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    agent_id: str
    commission_records: List[str]  # List of commission record IDs
    total_amount: float
    payment_date: datetime
    payment_method: str = "bank_transfer"
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Email Communication Models
class EmailThread(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    subject: str
    participants: List[str]  # Email addresses
    lead_id: Optional[str] = None
    property_id: Optional[str] = None
    deal_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class EmailMessage(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    thread_id: str
    sender_email: str
    recipient_emails: List[str]
    cc_emails: Optional[List[str]] = []
    bcc_emails: Optional[List[str]] = []
    subject: str
    body: str
    html_body: Optional[str] = None
    is_sent: bool = False
    is_read: bool = False
    sent_at: Optional[datetime] = None
    read_at: Optional[datetime] = None
    agent_id: str  # Who sent/received the email
    attachments: Optional[List[str]] = []  # File paths or IDs
    email_type: str = "outbound"  # outbound, inbound, draft
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class EmailCreate(BaseModel):
    recipient_emails: List[str]
    cc_emails: Optional[List[str]] = []
    subject: str
    body: str
    html_body: Optional[str] = None
    lead_id: Optional[str] = None
    property_id: Optional[str] = None
    deal_id: Optional[str] = None

class CallLog(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    agent_id: str
    contact_phone: str
    contact_name: Optional[str] = None
    lead_id: Optional[str] = None
    call_type: str = "outbound"  # outbound, inbound, missed
    duration_minutes: Optional[int] = None
    notes: Optional[str] = None
    outcome: str = "completed"  # completed, no_answer, busy, voicemail
    scheduled_follow_up: Optional[datetime] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CallLogCreate(BaseModel):
    contact_phone: str
    contact_name: Optional[str] = None
    lead_id: Optional[str] = None
    call_type: str = "outbound"
    duration_minutes: Optional[int] = None
    notes: Optional[str] = None
    outcome: str = "completed"
    scheduled_follow_up: Optional[datetime] = None

# Document Management Models
class DocumentCategory(str, Enum):
    CONTRACT = "contract"
    PROPERTY_PHOTOS = "property_photos"
    FLOOR_PLANS = "floor_plans"
    INSPECTION_REPORT = "inspection_report"
    APPRAISAL = "appraisal"
    LEGAL_DOCUMENTS = "legal_documents"
    MARKETING_MATERIALS = "marketing_materials"
    CLIENT_DOCUMENTS = "client_documents"
    OTHER = "other"

class Document(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    original_filename: str
    file_path: str
    file_size: int  # in bytes
    mime_type: str
    category: DocumentCategory = DocumentCategory.OTHER
    description: Optional[str] = None
    
    # Associations
    lead_id: Optional[str] = None
    property_id: Optional[str] = None
    deal_id: Optional[str] = None
    
    # Metadata
    uploaded_by: str  # agent_id
    is_public: bool = False  # Whether visible to clients
    tags: List[str] = []
    
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class DocumentCreate(BaseModel):
    name: str
    original_filename: str
    file_size: int
    mime_type: str
    category: DocumentCategory = DocumentCategory.OTHER
    description: Optional[str] = None
    lead_id: Optional[str] = None
    property_id: Optional[str] = None
    deal_id: Optional[str] = None
    is_public: bool = False
    tags: List[str] = []

class DocumentUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[DocumentCategory] = None
    description: Optional[str] = None
    lead_id: Optional[str] = None
    property_id: Optional[str] = None
    deal_id: Optional[str] = None
    is_public: Optional[bool] = None
    tags: Optional[List[str]] = None

class DocumentFolder(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: Optional[str] = None
    parent_folder_id: Optional[str] = None
    
    # Associations
    lead_id: Optional[str] = None
    property_id: Optional[str] = None
    deal_id: Optional[str] = None
    
    created_by: str  # agent_id
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class DocumentShare(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    document_id: str
    shared_with_email: str
    access_level: str = "view"  # view, download, edit
    expires_at: Optional[datetime] = None
    created_by: str  # agent_id
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Agent Tracking & Performance Analytics Models
class AgentActivity(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    agent_id: str
    activity_type: str  # lead_created, lead_updated, property_added, email_sent, call_made, deal_closed, etc.
    entity_type: str  # lead, property, deal, email, call, etc.
    entity_id: str  # ID of the related entity
    description: str
    metadata: Dict[str, Any] = {}  # Additional context data
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AgentPerformanceMetrics(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    agent_id: str
    period_start: datetime
    period_end: datetime
    
    # Lead metrics
    leads_created: int = 0
    leads_converted: int = 0
    conversion_rate: float = 0.0
    
    # Communication metrics
    emails_sent: int = 0
    calls_made: int = 0
    meetings_scheduled: int = 0
    
    # Sales metrics
    deals_closed: int = 0
    deals_lost: int = 0
    total_sales_value: float = 0.0
    average_deal_value: float = 0.0
    
    # Commission metrics
    total_commission: float = 0.0
    commission_pending: float = 0.0
    commission_paid: float = 0.0
    
    # Activity metrics
    properties_added: int = 0
    documents_uploaded: int = 0
    viewings_scheduled: int = 0
    
    # Performance scores (0-100)
    activity_score: float = 0.0
    conversion_score: float = 0.0
    communication_score: float = 0.0
    overall_score: float = 0.0
    
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AgentGoal(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    agent_id: str
    goal_type: str  # sales_target, leads_target, calls_target, etc.
    target_value: float
    current_value: float = 0.0
    period_start: datetime
    period_end: datetime
    status: str = "active"  # active, completed, failed, paused
    description: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AgentRanking(BaseModel):
    agent_id: str
    agent_name: str
    rank: int
    score: float
    metrics: Dict[str, Any]

# Auth routes
@api_router.post("/auth/register", response_model=User)
async def register(user_data: UserCreate):
    # Check if user already exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Hash password and create user
    hashed_password = get_password_hash(user_data.password)
    user_dict = user_data.dict()
    user_dict.pop("password")
    user_obj = User(**user_dict)
    
    # Store user with hashed password
    user_with_password = user_obj.dict()
    user_with_password["hashed_password"] = hashed_password
    
    await db.users.insert_one(user_with_password)
    return user_obj

@api_router.post("/auth/login", response_model=Token)
async def login(form_data: UserLogin):
    user = await db.users.find_one({"email": form_data.email})
    if not user or not verify_password(form_data.password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user["id"]}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@api_router.get("/auth/me", response_model=User)
async def read_users_me(current_user: User = Depends(get_current_user)):
    return current_user

# Lead routes
@api_router.post("/leads", response_model=Lead)
async def create_lead(lead_data: LeadCreate, current_user: User = Depends(get_current_user)):
    lead_dict = lead_data.dict()
    lead_obj = Lead(**lead_dict)
    await db.leads.insert_one(lead_obj.dict())
    return lead_obj

@api_router.get("/leads", response_model=List[Lead])
async def get_leads(
    skip: int = 0, 
    limit: int = 100, 
    status: Optional[LeadStatus] = None,
    current_user: User = Depends(get_current_user)
):
    query = {}
    if status:
        query["status"] = status
    if current_user.role == UserRole.AGENT:
        query["assigned_agent_id"] = current_user.id
    
    leads = await db.leads.find(query).skip(skip).limit(limit).to_list(limit)
    return [Lead(**lead) for lead in leads]

@api_router.get("/leads/{lead_id}", response_model=Lead)
async def get_lead(lead_id: str, current_user: User = Depends(get_current_user)):
    lead = await db.leads.find_one({"id": lead_id})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return Lead(**lead)

@api_router.put("/leads/{lead_id}", response_model=Lead)
async def update_lead(lead_id: str, lead_update: LeadUpdate, current_user: User = Depends(get_current_user)):
    lead = await db.leads.find_one({"id": lead_id})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    update_data = {k: v for k, v in lead_update.dict().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc)
    
    await db.leads.update_one({"id": lead_id}, {"$set": update_data})
    updated_lead = await db.leads.find_one({"id": lead_id})
    return Lead(**updated_lead)

@api_router.delete("/leads/{lead_id}")
async def delete_lead(lead_id: str, current_user: User = Depends(get_current_user)):
    result = await db.leads.delete_one({"id": lead_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Lead not found")
    return {"message": "Lead deleted successfully"}

# Property routes
@api_router.post("/properties", response_model=Property)
async def create_property(property_data: PropertyCreate, current_user: User = Depends(get_current_user)):
    property_dict = property_data.dict()
    property_obj = Property(**property_dict)
    await db.properties.insert_one(property_obj.dict())
    return property_obj

@api_router.get("/properties", response_model=List[Property])
async def get_properties(
    skip: int = 0, 
    limit: int = 100,
    property_type: Optional[PropertyType] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    city: Optional[str] = None,
    current_user: User = Depends(get_current_user)
):
    query = {}
    if property_type:
        query["property_type"] = property_type
    if min_price is not None:
        query["price"] = {"$gte": min_price}
    if max_price is not None:
        query.setdefault("price", {})["$lte"] = max_price
    if city:
        query["city"] = {"$regex": city, "$options": "i"}
    
    properties = await db.properties.find(query).skip(skip).limit(limit).to_list(limit)
    return [Property(**prop) for prop in properties]

@api_router.get("/properties/{property_id}", response_model=Property)
async def get_property(property_id: str, current_user: User = Depends(get_current_user)):
    property = await db.properties.find_one({"id": property_id})
    if not property:
        raise HTTPException(status_code=404, detail="Property not found")
    return Property(**property)

@api_router.put("/properties/{property_id}", response_model=Property)
async def update_property(property_id: str, property_update: PropertyUpdate, current_user: User = Depends(get_current_user)):
    property = await db.properties.find_one({"id": property_id})
    if not property:
        raise HTTPException(status_code=404, detail="Property not found")
    
    update_data = {k: v for k, v in property_update.dict().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc)
    
    await db.properties.update_one({"id": property_id}, {"$set": update_data})
    updated_property = await db.properties.find_one({"id": property_id})
    return Property(**updated_property)

@api_router.delete("/properties/{property_id}")
async def delete_property(property_id: str, current_user: User = Depends(get_current_user)):
    result = await db.properties.delete_one({"id": property_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Property not found")
    return {"message": "Property deleted successfully"}

# Property matching to leads
@api_router.get("/properties/match-leads/{property_id}", response_model=List[Lead])
async def match_leads_to_property(property_id: str, current_user: User = Depends(get_current_user)):
    property = await db.properties.find_one({"id": property_id})
    if not property:
        raise HTTPException(status_code=404, detail="Property not found")
    
    # Build query to find matching leads
    query = {"status": {"$nin": [LeadStatus.CLOSED_WON, LeadStatus.CLOSED_LOST]}}
    
    # Match by budget range
    budget_query = []
    if property.get("price"):
        # Find leads whose budget range includes the property price
        budget_query.append({
            "$or": [
                {"budget_min": {"$lte": property["price"]}, "budget_max": {"$gte": property["price"]}},
                {"budget_min": {"$lte": property["price"]}, "budget_max": None},
                {"budget_min": None, "budget_max": {"$gte": property["price"]}},
                {"budget_min": None, "budget_max": None}
            ]
        })
    
    # Match by property type
    if property.get("property_type"):
        query["property_type"] = property["property_type"]
    
    # Match by location
    if property.get("city") or property.get("state"):
        location_conditions = []
        if property.get("city"):
            location_conditions.append({"preferred_location": {"$regex": property["city"], "$options": "i"}})
        if property.get("state"):
            location_conditions.append({"preferred_location": {"$regex": property["state"], "$options": "i"}})
        if location_conditions:
            query["$or"] = location_conditions
    
    # Combine budget query if exists
    if budget_query:
        if "$and" not in query:
            query["$and"] = []
        query["$and"].extend(budget_query)
    
    leads = await db.leads.find(query).limit(10).to_list(10)
    return [Lead(**lead) for lead in leads]

# Property matching for leads (original endpoint)
@api_router.get("/properties/match/{lead_id}", response_model=List[Property])
async def match_properties(lead_id: str, current_user: User = Depends(get_current_user)):
    lead = await db.leads.find_one({"id": lead_id})
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    
    query = {"status": PropertyStatus.AVAILABLE}
    
    # Match by budget
    if lead.get("budget_min") or lead.get("budget_max"):
        price_query = {}
        if lead.get("budget_min"):
            price_query["$gte"] = lead["budget_min"]
        if lead.get("budget_max"):
            price_query["$lte"] = lead["budget_max"]
        query["price"] = price_query
    
    # Match by property type
    if lead.get("property_type"):
        query["property_type"] = lead["property_type"]
    
    # Match by location
    if lead.get("preferred_location"):
        query["$or"] = [
            {"city": {"$regex": lead["preferred_location"], "$options": "i"}},
            {"address": {"$regex": lead["preferred_location"], "$options": "i"}}
        ]
    
    properties = await db.properties.find(query).limit(20).to_list(20)
    return [Property(**prop) for prop in properties]

# Viewing routes
@api_router.post("/viewings", response_model=Viewing)
async def create_viewing(viewing_data: ViewingCreate, current_user: User = Depends(get_current_user)):
    viewing_dict = viewing_data.dict()
    viewing_obj = Viewing(**viewing_dict)
    await db.viewings.insert_one(viewing_obj.dict())
    return viewing_obj

@api_router.get("/viewings", response_model=List[Viewing])
async def get_viewings(
    skip: int = 0, 
    limit: int = 100,
    agent_id: Optional[str] = None,
    current_user: User = Depends(get_current_user)
):
    query = {}
    if current_user.role == UserRole.AGENT:
        query["agent_id"] = current_user.id
    elif agent_id:
        query["agent_id"] = agent_id
    
    viewings = await db.viewings.find(query).skip(skip).limit(limit).to_list(limit)
    return [Viewing(**viewing) for viewing in viewings]

@api_router.put("/viewings/{viewing_id}", response_model=Viewing)
async def update_viewing(viewing_id: str, viewing_update: ViewingUpdate, current_user: User = Depends(get_current_user)):
    viewing = await db.viewings.find_one({"id": viewing_id})
    if not viewing:
        raise HTTPException(status_code=404, detail="Viewing not found")
    
    update_data = {k: v for k, v in viewing_update.dict().items() if v is not None}
    await db.viewings.update_one({"id": viewing_id}, {"$set": update_data})
    updated_viewing = await db.viewings.find_one({"id": viewing_id})
    return Viewing(**updated_viewing)

# Deal routes
@api_router.post("/deals", response_model=Deal)
async def create_deal(deal_data: DealCreate, current_user: User = Depends(get_current_user)):
    deal_dict = deal_data.dict()
    deal_obj = Deal(**deal_dict)
    deal_obj.commission_amount = deal_obj.value * deal_obj.commission_rate
    await db.deals.insert_one(deal_obj.dict())
    return deal_obj

@api_router.get("/deals", response_model=List[Deal])
async def get_deals(
    skip: int = 0, 
    limit: int = 100,
    stage: Optional[DealStage] = None,
    current_user: User = Depends(get_current_user)
):
    query = {}
    if current_user.role == UserRole.AGENT:
        query["agent_id"] = current_user.id
    if stage:
        query["stage"] = stage
    
    deals = await db.deals.find(query).skip(skip).limit(limit).to_list(limit)
    return [Deal(**deal) for deal in deals]

@api_router.put("/deals/{deal_id}", response_model=Deal)
async def update_deal(deal_id: str, deal_update: DealUpdate, current_user: User = Depends(get_current_user)):
    deal = await db.deals.find_one({"id": deal_id})
    if not deal:
        raise HTTPException(status_code=404, detail="Deal not found")
    
    update_data = {k: v for k, v in deal_update.dict().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc)
    
    # Recalculate commission if value or rate changed
    if "value" in update_data or "commission_rate" in update_data:
        new_value = update_data.get("value", deal["value"])
        new_rate = update_data.get("commission_rate", deal["commission_rate"])
        update_data["commission_amount"] = new_value * new_rate
    
    await db.deals.update_one({"id": deal_id}, {"$set": update_data})
    updated_deal = await db.deals.find_one({"id": deal_id})
    
    # Create or update commission record when deal is closed won
    if update_data.get("stage") == DealStage.CLOSED_WON:
        await create_commission_record_for_deal(updated_deal)
    
    return Deal(**updated_deal)

# Commission tracking endpoints
async def create_commission_record_for_deal(deal_dict: dict):
    """Helper function to create commission record when deal is closed"""
    existing_record = await db.commission_records.find_one({"deal_id": deal_dict["id"]})
    if not existing_record:
        commission_record = CommissionRecord(
            deal_id=deal_dict["id"],
            agent_id=deal_dict["agent_id"],
            amount=deal_dict.get("commission_amount", 0),
            rate=deal_dict.get("commission_rate", 0.03),
            deal_value=deal_dict["value"],
            status="pending"
        )
        await db.commission_records.insert_one(commission_record.dict())

@api_router.get("/commissions/agent/{agent_id}", response_model=List[CommissionRecord])
async def get_agent_commissions(
    agent_id: str,
    status: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(get_current_user)
):
    # Agents can only view their own commissions unless user is admin
    if current_user.role != UserRole.ADMIN and current_user.id != agent_id:
        raise HTTPException(status_code=403, detail="Not authorized to view these commissions")
    
    query = {"agent_id": agent_id}
    if status:
        query["status"] = status
        
    commissions = await db.commission_records.find(query).skip(skip).limit(limit).to_list(limit)
    return [CommissionRecord(**comm) for comm in commissions]

@api_router.get("/commissions/stats")
async def get_commission_stats(current_user: User = Depends(get_current_user)):
    # Build query based on user role
    query = {}
    if current_user.role == UserRole.AGENT:
        query["agent_id"] = current_user.id
    
    # Get all commission records
    all_commissions = await db.commission_records.find(query).to_list(None)
    
    # Calculate stats
    total_pending = sum(c.get("amount", 0) for c in all_commissions if c.get("status") == "pending")
    total_paid = sum(c.get("amount", 0) for c in all_commissions if c.get("status") == "paid")
    total_commission = total_pending + total_paid
    
    # Get commission by agent
    agent_stats = {}
    for comm in all_commissions:
        agent_id = comm.get("agent_id")
        if agent_id not in agent_stats:
            agent_stats[agent_id] = {"pending": 0, "paid": 0, "total": 0}
        
        amount = comm.get("amount", 0)
        status = comm.get("status", "pending")
        agent_stats[agent_id][status] += amount
        agent_stats[agent_id]["total"] += amount
    
    # Get monthly commission data for charts
    monthly_data = []
    for i in range(12):
        month_date = datetime.now(timezone.utc) - timedelta(days=30*i)
        month_start = month_date.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        month_end = (month_start + timedelta(days=32)).replace(day=1) - timedelta(days=1)
        
        monthly_commissions = await db.commission_records.find({
            **query,
            "created_at": {"$gte": month_start, "$lt": month_end}
        }).to_list(None)
        
        monthly_total = sum(c.get("amount", 0) for c in monthly_commissions)
        monthly_data.append({
            "month": month_date.strftime("%b"),
            "year": month_date.year,
            "commission": monthly_total
        })
    
    return {
        "total_commission": total_commission,
        "total_pending": total_pending,
        "total_paid": total_paid,
        "agent_stats": agent_stats,
        "monthly_data": list(reversed(monthly_data))
    }

@api_router.put("/commissions/{commission_id}/pay")
async def mark_commission_paid(
    commission_id: str,
    current_user: User = Depends(get_current_user)
):
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Only admins can mark commissions as paid")
    
    commission = await db.commission_records.find_one({"id": commission_id})
    if not commission:
        raise HTTPException(status_code=404, detail="Commission record not found")
    
    update_data = {
        "status": "paid",
        "paid_date": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    }
    
    await db.commission_records.update_one({"id": commission_id}, {"$set": update_data})
    updated_commission = await db.commission_records.find_one({"id": commission_id})
    return CommissionRecord(**updated_commission)

@api_router.get("/commissions/settings/{agent_id}", response_model=AgentCommissionSettings)
async def get_agent_commission_settings(
    agent_id: str,
    current_user: User = Depends(get_current_user)
):
    if current_user.role != UserRole.ADMIN and current_user.id != agent_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    settings = await db.agent_commission_settings.find_one({"agent_id": agent_id})
    if not settings:
        # Create default settings
        default_settings = AgentCommissionSettings(agent_id=agent_id)
        await db.agent_commission_settings.insert_one(default_settings.dict())
        return default_settings
    
    return AgentCommissionSettings(**settings)

@api_router.post("/commissions", response_model=CommissionRecord)
async def create_commission(
    commission_data: dict,
    current_user: User = Depends(get_current_user)
):
    """Create a new commission record"""
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Only admins can create commissions")
    
    commission = CommissionRecord(
        **commission_data,
        created_at=datetime.now(timezone.utc),
        updated_at=datetime.now(timezone.utc)
    )
    
    await db.commission_records.insert_one(commission.dict())
    return commission

@api_router.put("/commissions/{commission_id}", response_model=CommissionRecord)
async def update_commission(
    commission_id: str,
    commission_data: dict,
    current_user: User = Depends(get_current_user)
):
    """Update a commission record"""
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Only admins can update commissions")
    
    commission = await db.commission_records.find_one({"id": commission_id})
    if not commission:
        raise HTTPException(status_code=404, detail="Commission record not found")
    
    update_data = {k: v for k, v in commission_data.items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc)
    
    await db.commission_records.update_one({"id": commission_id}, {"$set": update_data})
    updated_commission = await db.commission_records.find_one({"id": commission_id})
    return CommissionRecord(**updated_commission)

@api_router.delete("/commissions/{commission_id}")
async def delete_commission(
    commission_id: str,
    current_user: User = Depends(get_current_user)
):
    """Delete a commission record"""
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Only admins can delete commissions")
    
    commission = await db.commission_records.find_one({"id": commission_id})
    if not commission:
        raise HTTPException(status_code=404, detail="Commission record not found")
    
    await db.commission_records.delete_one({"id": commission_id})
    return {"message": "Commission record deleted successfully"}

# Email Communication Endpoints
@api_router.post("/emails", response_model=EmailMessage)
async def send_email(email_data: EmailCreate, current_user: User = Depends(get_current_user)):
    """Send an email and store in database"""
    
    # Create or find email thread
    thread_id = None
    subject = email_data.subject
    
    # Check if this is a reply (contains "Re:" in subject)
    if subject.startswith("Re:"):
        # Try to find existing thread with similar subject
        original_subject = subject[3:].strip()
        existing_thread = await db.email_threads.find_one({
            "subject": {"$regex": original_subject, "$options": "i"}
        })
        if existing_thread:
            thread_id = existing_thread["id"]
    
    # Create new thread if none found
    if not thread_id:
        email_thread = EmailThread(
            subject=subject,
            participants=[current_user.email] + email_data.recipient_emails,
            lead_id=email_data.lead_id,
            property_id=email_data.property_id,
            deal_id=email_data.deal_id
        )
        await db.email_threads.insert_one(email_thread.dict())
        thread_id = email_thread.id
    
    # Create email message
    email_message = EmailMessage(
        thread_id=thread_id,
        sender_email=current_user.email,
        recipient_emails=email_data.recipient_emails,
        cc_emails=email_data.cc_emails or [],
        subject=subject,
        body=email_data.body,
        html_body=email_data.html_body,
        agent_id=current_user.id,
        email_type="outbound",
        is_sent=True,  # For demo purposes, assume email is sent
        sent_at=datetime.now(timezone.utc)
    )
    
    await db.email_messages.insert_one(email_message.dict())
    
    # Update thread timestamp
    await db.email_threads.update_one(
        {"id": thread_id},
        {"$set": {"updated_at": datetime.now(timezone.utc)}}
    )
    
    return email_message

@api_router.get("/emails", response_model=List[EmailMessage])
async def get_emails(
    skip: int = 0,
    limit: int = 50,
    email_type: Optional[str] = None,
    lead_id: Optional[str] = None,
    current_user: User = Depends(get_current_user)
):
    """Get emails for current user"""
    query = {"agent_id": current_user.id}
    
    if email_type:
        query["email_type"] = email_type
    
    if lead_id:
        # Find thread associated with lead
        threads = await db.email_threads.find({"lead_id": lead_id}).to_list(None)
        thread_ids = [t["id"] for t in threads]
        if thread_ids:
            query["thread_id"] = {"$in": thread_ids}
        else:
            return []  # No emails for this lead
    
    emails = await db.email_messages.find(query).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    return [EmailMessage(**email) for email in emails]

@api_router.get("/emails/threads", response_model=List[EmailThread])
async def get_email_threads(
    skip: int = 0,
    limit: int = 20,
    current_user: User = Depends(get_current_user)
):
    """Get email threads for current user"""
    query = {"participants": current_user.email}
    threads = await db.email_threads.find(query).sort("updated_at", -1).skip(skip).limit(limit).to_list(limit)
    return [EmailThread(**thread) for thread in threads]

@api_router.put("/emails/{email_id}/read")
async def mark_email_read(email_id: str, current_user: User = Depends(get_current_user)):
    """Mark email as read"""
    email = await db.email_messages.find_one({"id": email_id, "agent_id": current_user.id})
    if not email:
        raise HTTPException(status_code=404, detail="Email not found")
    
    await db.email_messages.update_one(
        {"id": email_id},
        {"$set": {"is_read": True, "read_at": datetime.now(timezone.utc)}}
    )
    return {"message": "Email marked as read"}

# Call Log Endpoints
@api_router.post("/calls", response_model=CallLog)
async def create_call_log(call_data: CallLogCreate, current_user: User = Depends(get_current_user)):
    """Create a new call log entry"""
    call_log = CallLog(
        agent_id=current_user.id,
        **call_data.dict()
    )
    await db.call_logs.insert_one(call_log.dict())
    return call_log

@api_router.get("/calls", response_model=List[CallLog])
async def get_call_logs(
    skip: int = 0,
    limit: int = 50,
    call_type: Optional[str] = None,
    lead_id: Optional[str] = None,
    current_user: User = Depends(get_current_user)
):
    """Get call logs for current user"""
    query = {"agent_id": current_user.id}
    
    if call_type:
        query["call_type"] = call_type
    
    if lead_id:
        query["lead_id"] = lead_id
    
    calls = await db.call_logs.find(query).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    return [CallLog(**call) for call in calls]

@api_router.put("/calls/{call_id}", response_model=CallLog)
async def update_call_log(call_id: str, call_data: CallLogCreate, current_user: User = Depends(get_current_user)):
    """Update call log entry"""
    call = await db.call_logs.find_one({"id": call_id, "agent_id": current_user.id})
    if not call:
        raise HTTPException(status_code=404, detail="Call log not found")
    
    update_data = call_data.dict()
    update_data["updated_at"] = datetime.now(timezone.utc)
    
    await db.call_logs.update_one({"id": call_id}, {"$set": update_data})
    updated_call = await db.call_logs.find_one({"id": call_id})
    return CallLog(**updated_call)

@api_router.get("/communications/stats")
async def get_communication_stats(current_user: User = Depends(get_current_user)):
    """Get communication statistics for dashboard"""
    query = {"agent_id": current_user.id}
    
    # Email stats
    total_emails = await db.email_messages.count_documents(query)
    sent_emails = await db.email_messages.count_documents({**query, "is_sent": True})
    unread_emails = await db.email_messages.count_documents({**query, "is_read": False, "email_type": "inbound"})
    
    # Call stats  
    total_calls = await db.call_logs.count_documents(query)
    outbound_calls = await db.call_logs.count_documents({**query, "call_type": "outbound"})
    missed_calls = await db.call_logs.count_documents({**query, "outcome": "no_answer"})
    
    # Recent activity
    recent_emails = await db.email_messages.find(query).sort("created_at", -1).limit(5).to_list(5)
    recent_calls = await db.call_logs.find(query).sort("created_at", -1).limit(5).to_list(5)
    
    return {
        "email_stats": {
            "total": total_emails,
            "sent": sent_emails,
            "unread": unread_emails
        },
        "call_stats": {
            "total": total_calls,
            "outbound": outbound_calls,
            "missed": missed_calls
        },
        "recent_emails": [EmailMessage(**email) for email in recent_emails],
        "recent_calls": [CallLog(**call) for call in recent_calls]
    }

# Document Management Endpoints
UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

def get_file_path(filename: str) -> Path:
    """Generate safe file path for uploads"""
    return UPLOAD_DIR / filename

def generate_unique_filename(original_filename: str) -> str:
    """Generate unique filename to avoid conflicts"""
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    name, ext = os.path.splitext(original_filename)
    return f"{timestamp}_{uuid.uuid4().hex[:8]}_{name}{ext}"

@api_router.post("/documents/upload", response_model=Document)
async def upload_document(
    file: UploadFile = File(...),
    name: Optional[str] = Form(None),
    category: Optional[str] = Form(None),
    description: Optional[str] = Form(None),
    lead_id: Optional[str] = Form(None),
    property_id: Optional[str] = Form(None),
    deal_id: Optional[str] = Form(None),
    is_public: bool = Form(False),
    current_user: User = Depends(get_current_user)
):
    """Upload a document file"""
    
    # Validate file type
    allowed_types = {
        'application/pdf', 'image/jpeg', 'image/png', 'image/gif',
        'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'text/plain', 'text/csv'
    }
    
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail=f"File type {file.content_type} not allowed")
    
    # Generate unique filename
    unique_filename = generate_unique_filename(file.filename)
    file_path = get_file_path(unique_filename)
    
    try:
        # Save file to disk
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        # Create document record
        document = Document(
            name=name or file.filename,
            original_filename=file.filename,
            file_path=str(file_path),
            file_size=file_path.stat().st_size,
            mime_type=file.content_type,
            category=DocumentCategory(category) if category else DocumentCategory.OTHER,
            description=description,
            lead_id=lead_id,
            property_id=property_id,
            deal_id=deal_id,
            uploaded_by=current_user.id,
            is_public=is_public
        )
        
        await db.documents.insert_one(document.dict())
        return document
        
    except Exception as e:
        # Clean up file if database insert fails
        if file_path.exists():
            file_path.unlink()
        raise HTTPException(status_code=500, detail=f"Failed to upload document: {str(e)}")

@api_router.get("/documents", response_model=List[Document])
async def get_documents(
    skip: int = 0,
    limit: int = 50,
    category: Optional[str] = None,
    lead_id: Optional[str] = None,
    property_id: Optional[str] = None,
    deal_id: Optional[str] = None,
    current_user: User = Depends(get_current_user)
):
    """Get documents with optional filtering"""
    query = {}
    
    # Filter by user if not admin
    if current_user.role != UserRole.ADMIN:
        query["$or"] = [
            {"uploaded_by": current_user.id},
            {"is_public": True}
        ]
    
    if category:
        query["category"] = category
    if lead_id:
        query["lead_id"] = lead_id
    if property_id:
        query["property_id"] = property_id
    if deal_id:
        query["deal_id"] = deal_id
    
    documents = await db.documents.find(query).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    return [Document(**doc) for doc in documents]

@api_router.get("/documents/stats")
async def get_document_stats(current_user: User = Depends(get_current_user)):
    """Get document statistics"""
    query = {}
    if current_user.role != UserRole.ADMIN:
        query["$or"] = [
            {"uploaded_by": current_user.id},
            {"is_public": True}
        ]
    
    # Total documents
    total_documents = await db.documents.count_documents(query)
    
    # Documents by category
    categories = {}
    for category in DocumentCategory:
        count = await db.documents.count_documents({**query, "category": category.value})
        if count > 0:
            categories[category.value] = count
    
    # Recent documents
    recent_documents = await db.documents.find(query).sort("created_at", -1).limit(10).to_list(10)
    
    # Total file size
    all_docs = await db.documents.find(query).to_list(None)
    total_size = sum(doc.get("file_size", 0) for doc in all_docs)
    
    return {
        "total_documents": total_documents,
        "categories": categories,
        "recent_documents": [Document(**doc) for doc in recent_documents],
        "total_size_bytes": total_size,
        "total_size_mb": round(total_size / (1024 * 1024), 2)
    }

@api_router.get("/documents/{document_id}", response_model=Document)
async def get_document(document_id: str, current_user: User = Depends(get_current_user)):
    """Get a specific document"""
    document = await db.documents.find_one({"id": document_id})
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Check access permissions
    if (current_user.role != UserRole.ADMIN and 
        document["uploaded_by"] != current_user.id and 
        not document.get("is_public", False)):
        raise HTTPException(status_code=403, detail="Access denied")
    
    return Document(**document)

@api_router.get("/documents/{document_id}/download")
async def download_document(document_id: str, current_user: User = Depends(get_current_user)):
    """Download a document file"""
    document = await db.documents.find_one({"id": document_id})
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Check access permissions
    if (current_user.role != UserRole.ADMIN and 
        document["uploaded_by"] != current_user.id and 
        not document.get("is_public", False)):
        raise HTTPException(status_code=403, detail="Access denied")
    
    file_path = Path(document["file_path"])
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found on server")
    
    return FileResponse(
        path=str(file_path),
        filename=document["original_filename"],
        media_type=document["mime_type"]
    )

@api_router.put("/documents/{document_id}", response_model=Document)
async def update_document(
    document_id: str,
    document_update: DocumentUpdate,
    current_user: User = Depends(get_current_user)
):
    """Update document metadata"""
    document = await db.documents.find_one({"id": document_id})
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Check permissions
    if (current_user.role != UserRole.ADMIN and document["uploaded_by"] != current_user.id):
        raise HTTPException(status_code=403, detail="Access denied")
    
    update_data = {k: v for k, v in document_update.dict().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc)
    
    await db.documents.update_one({"id": document_id}, {"$set": update_data})
    updated_document = await db.documents.find_one({"id": document_id})
    return Document(**updated_document)

@api_router.delete("/documents/{document_id}")
async def delete_document(document_id: str, current_user: User = Depends(get_current_user)):
    """Delete a document"""
    document = await db.documents.find_one({"id": document_id})
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Check permissions
    if (current_user.role != UserRole.ADMIN and document["uploaded_by"] != current_user.id):
        raise HTTPException(status_code=403, detail="Access denied")
    
    # Delete file from disk
    file_path = Path(document["file_path"])
    if file_path.exists():
        file_path.unlink()
    
    # Delete from database
    await db.documents.delete_one({"id": document_id})
    return {"message": "Document deleted successfully"}

# Agent Tracking & Performance Analytics Endpoints

async def log_agent_activity(agent_id: str, activity_type: str, entity_type: str, entity_id: str, description: str, metadata: Dict[str, Any] = None):
    """Helper function to log agent activities"""
    activity = AgentActivity(
        agent_id=agent_id,
        activity_type=activity_type,
        entity_type=entity_type,
        entity_id=entity_id,
        description=description,
        metadata=metadata or {}
    )
    await db.agent_activities.insert_one(activity.dict())

@api_router.get("/agents/performance/{agent_id}")
async def get_agent_performance(
    agent_id: str,
    period_days: int = 30,
    current_user: User = Depends(get_current_user)
):
    """Get agent performance metrics for specified period"""
    # Check permissions
    if current_user.role != UserRole.ADMIN and current_user.id != agent_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    period_start = datetime.now(timezone.utc) - timedelta(days=period_days)
    period_end = datetime.now(timezone.utc)
    
    # Calculate metrics
    query = {"agent_id": agent_id}
    date_query = {"created_at": {"$gte": period_start, "$lt": period_end}}
    
    # Lead metrics
    leads_created = await db.leads.count_documents({
        **query,
        **date_query
    })
    
    closed_won_deals = await db.deals.find({
        **query,
        "stage": DealStage.CLOSED_WON,
        **date_query
    }).to_list(None)
    
    leads_converted = len(closed_won_deals)
    conversion_rate = (leads_converted / leads_created * 100) if leads_created > 0 else 0
    
    # Communication metrics
    emails_sent = await db.email_messages.count_documents({
        **query,
        "is_sent": True,
        **date_query
    })
    
    calls_made = await db.call_logs.count_documents({
        **query,
        **date_query
    })
    
    meetings_scheduled = await db.viewings.count_documents({
        **query,
        **date_query
    })
    
    # Sales metrics
    deals_closed = len(closed_won_deals)
    deals_lost = await db.deals.count_documents({
        **query,
        "stage": DealStage.CLOSED_LOST,
        **date_query
    })
    
    total_sales_value = sum(deal.get("value", 0) for deal in closed_won_deals)
    average_deal_value = total_sales_value / deals_closed if deals_closed > 0 else 0
    
    # Commission metrics
    commissions = await db.commission_records.find({
        **query,
        **date_query
    }).to_list(None)
    
    total_commission = sum(c.get("amount", 0) for c in commissions)
    commission_pending = sum(c.get("amount", 0) for c in commissions if c.get("status") == "pending")
    commission_paid = sum(c.get("amount", 0) for c in commissions if c.get("status") == "paid")
    
    # Activity metrics
    properties_added = await db.properties.count_documents({
        "agent_id": agent_id,
        **date_query
    })
    
    documents_uploaded = await db.documents.count_documents({
        "uploaded_by": agent_id,
        **date_query
    })
    
    viewings_scheduled = meetings_scheduled
    
    # Calculate performance scores (0-100)
    activity_score = min(100, (emails_sent + calls_made + properties_added) * 2)
    conversion_score = min(100, conversion_rate * 2)
    communication_score = min(100, (emails_sent * 2 + calls_made * 3) / 10)
    overall_score = (activity_score + conversion_score + communication_score) / 3
    
    performance_metrics = AgentPerformanceMetrics(
        agent_id=agent_id,
        period_start=period_start,
        period_end=period_end,
        leads_created=leads_created,
        leads_converted=leads_converted,
        conversion_rate=round(conversion_rate, 2),
        emails_sent=emails_sent,
        calls_made=calls_made,
        meetings_scheduled=meetings_scheduled,
        deals_closed=deals_closed,
        deals_lost=deals_lost,
        total_sales_value=total_sales_value,
        average_deal_value=round(average_deal_value, 2),
        total_commission=total_commission,
        commission_pending=commission_pending,
        commission_paid=commission_paid,
        properties_added=properties_added,
        documents_uploaded=documents_uploaded,
        viewings_scheduled=viewings_scheduled,
        activity_score=round(activity_score, 2),
        conversion_score=round(conversion_score, 2),
        communication_score=round(communication_score, 2),
        overall_score=round(overall_score, 2)
    )
    
    return performance_metrics

@api_router.get("/agents/activities/{agent_id}")
async def get_agent_activities(
    agent_id: str,
    skip: int = 0,
    limit: int = 50,
    activity_type: Optional[str] = None,
    current_user: User = Depends(get_current_user)
):
    """Get agent activity log"""
    # Check permissions
    if current_user.role != UserRole.ADMIN and current_user.id != agent_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    query = {"agent_id": agent_id}
    if activity_type:
        query["activity_type"] = activity_type
    
    activities = await db.agent_activities.find(query).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    return [AgentActivity(**activity) for activity in activities]

@api_router.get("/agents/ranking")
async def get_agents_ranking(
    period_days: int = 30,
    current_user: User = Depends(get_current_user)
):
    """Get agent performance ranking"""
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    # Get all agents
    agents = await db.users.find({"role": UserRole.AGENT.value}).to_list(None)
    
    rankings = []
    for agent in agents:
        # Get performance metrics for each agent
        try:
            response = await get_agent_performance(agent["id"], period_days, current_user)
            rankings.append(AgentRanking(
                agent_id=agent["id"],
                agent_name=agent.get('name', 'Unknown Agent'),
                rank=0,  # Will be set after sorting
                score=response.overall_score,
                metrics={
                    "leads_created": response.leads_created,
                    "deals_closed": response.deals_closed,
                    "total_sales_value": response.total_sales_value,
                    "conversion_rate": response.conversion_rate,
                    "total_commission": response.total_commission
                }
            ))
        except Exception as e:
            logger.error(f"Error calculating performance for agent {agent['id']}: {e}")
            continue
    
    # Sort by overall score and assign ranks
    rankings.sort(key=lambda x: x.score, reverse=True)
    for i, ranking in enumerate(rankings):
        ranking.rank = i + 1
    
    return rankings

@api_router.get("/agents/goals/{agent_id}")
async def get_agent_goals(
    agent_id: str,
    current_user: User = Depends(get_current_user)
):
    """Get agent goals"""
    # Check permissions
    if current_user.role != UserRole.ADMIN and current_user.id != agent_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    goals = await db.agent_goals.find({"agent_id": agent_id}).to_list(None)
    return [AgentGoal(**goal) for goal in goals]

@api_router.post("/agents/goals", response_model=AgentGoal)
async def create_agent_goal(
    goal_data: dict,
    current_user: User = Depends(get_current_user)
):
    """Create a new agent goal"""
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    goal = AgentGoal(**goal_data)
    await db.agent_goals.insert_one(goal.dict())
    return goal

@api_router.get("/agents/analytics/overview")
async def get_analytics_overview(current_user: User = Depends(get_current_user)):
    """Get overall analytics overview"""
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin access required")
    
    # Total agents
    total_agents = await db.users.count_documents({"role": UserRole.AGENT.value})
    
    # Recent activities (last 24 hours)
    yesterday = datetime.now(timezone.utc) - timedelta(days=1)
    recent_activities = await db.agent_activities.count_documents({
        "created_at": {"$gte": yesterday}
    })
    
    # Top performing agent this month
    rankings = await get_agents_ranking(30, current_user)
    top_agent = rankings[0] if rankings else None
    
    # Team performance metrics
    team_metrics = {
        "total_leads": await db.leads.count_documents({}),
        "total_deals": await db.deals.count_documents({}),
        "total_properties": await db.properties.count_documents({}),
        "total_revenue": 0  # Calculate from closed deals
    }
    
    # Calculate total revenue
    closed_deals = await db.deals.find({"stage": DealStage.CLOSED_WON}).to_list(None)
    team_metrics["total_revenue"] = sum(deal.get("value", 0) for deal in closed_deals)
    
    return {
        "total_agents": total_agents,
        "recent_activities": recent_activities,
        "top_agent": top_agent,
        "team_metrics": team_metrics,
        "period": "Last 30 days"
    }

# Dashboard stats with enhanced data
@api_router.get("/dashboard/stats")
async def get_dashboard_stats(current_user: User = Depends(get_current_user)):
    query = {}
    if current_user.role == UserRole.AGENT:
        query["assigned_agent_id"] = current_user.id
    
    # Get leads data
    total_leads = await db.leads.count_documents(query)
    
    query_active = query.copy()
    query_active["status"] = {"$nin": [LeadStatus.CLOSED_WON, LeadStatus.CLOSED_LOST]}
    active_leads = await db.leads.count_documents(query_active)
    
    # Get properties data
    total_properties = await db.properties.count_documents({})
    available_properties = await db.properties.count_documents({"status": PropertyStatus.AVAILABLE})
    
    # Get deals data
    deal_query = {}
    if current_user.role == UserRole.AGENT:
        deal_query["agent_id"] = current_user.id
    
    total_deals = await db.deals.count_documents(deal_query)
    
    # Get closed deals and revenue
    closed_deals = await db.deals.find({
        **deal_query, 
        "stage": DealStage.CLOSED_WON
    }).to_list(None)
    
    total_commission = sum(deal.get("commission_amount", 0) for deal in closed_deals)
    total_revenue = sum(deal.get("value", 0) for deal in closed_deals)
    
    # Get leads by status for charts
    leads_by_status = {}
    for status in LeadStatus:
        count = await db.leads.count_documents({**query, "status": status.value})
        leads_by_status[status.value] = count
    
    # Get properties by type for pie chart
    properties_by_type = {}
    for prop_type in PropertyType:
        count = await db.properties.count_documents({"property_type": prop_type.value})
        properties_by_type[prop_type.value] = count
    
    # Get deals by stage
    deals_by_stage = {}
    for stage in DealStage:
        count = await db.deals.count_documents({**deal_query, "stage": stage.value})
        deals_by_stage[stage.value] = count
    
    # Get monthly data for last 6 months
    from datetime import datetime, timedelta
    import calendar
    
    monthly_data = []
    current_date = datetime.now(timezone.utc)
    
    for i in range(6):
        # Calculate date for each month
        month_date = current_date - timedelta(days=30 * i)
        month_start = month_date.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        if month_date.month == 12:
            month_end = month_date.replace(year=month_date.year + 1, month=1, day=1, hour=0, minute=0, second=0, microsecond=0)
        else:
            month_end = month_date.replace(month=month_date.month + 1, day=1, hour=0, minute=0, second=0, microsecond=0)
        
        # Count leads created in this month
        leads_count = await db.leads.count_documents({
            **query,
            "created_at": {"$gte": month_start, "$lt": month_end}
        })
        
        # Count deals closed in this month
        deals_closed = await db.deals.count_documents({
            **deal_query,
            "stage": DealStage.CLOSED_WON,
            "updated_at": {"$gte": month_start, "$lt": month_end}
        })
        
        # Calculate commission for the month
        monthly_deals = await db.deals.find({
            **deal_query,
            "stage": DealStage.CLOSED_WON,
            "updated_at": {"$gte": month_start, "$lt": month_end}
        }).to_list(None)
        
        monthly_commission = sum(deal.get("commission_amount", 0) for deal in monthly_deals)
        monthly_revenue = sum(deal.get("value", 0) for deal in monthly_deals)
        
        monthly_data.append({
            "month": calendar.month_abbr[month_date.month],
            "year": month_date.year,
            "leads": leads_count,
            "deals_closed": deals_closed,
            "commission": monthly_commission,
            "revenue": monthly_revenue
        })
    
    # Reverse to get chronological order
    monthly_data.reverse()
    
    # Calculate real communication metrics
    comm_query = {"agent_id": current_user.id}
    emails_sent = await db.email_messages.count_documents({**comm_query, "is_sent": True})
    calls_made = await db.call_logs.count_documents({**comm_query, "call_type": "outbound"})
    meetings_scheduled = await db.viewings.count_documents({"agent_id": current_user.id})  # Use viewings as meetings
    
    return {
        "total_leads": total_leads,
        "active_leads": active_leads,
        "total_properties": total_properties,
        "available_properties": available_properties,
        "total_deals": total_deals,
        "closed_deals": len(closed_deals),
        "total_commission": total_commission,
        "total_revenue": total_revenue,
        "emails_sent": emails_sent,
        "calls_made": calls_made,
        "meetings_scheduled": meetings_scheduled,
        "leads_by_status": leads_by_status,
        "properties_by_type": properties_by_type,
        "deals_by_stage": deals_by_stage,
        "monthly_data": monthly_data
    }

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup_db_client():
    # Create demo data if no users exist
    user_count = await db.users.count_documents({})
    if user_count == 0:
        logger.info("No users found, creating demo data...")
        
        # Create demo admin user
        admin_user = {
            "id": str(uuid.uuid4()),
            "first_name": "Admin",
            "last_name": "User",
            "email": "admin@richmen.com",
            "role": UserRole.ADMIN.value,
            "hashed_password": get_password_hash("admin123"),
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        }
        await db.users.insert_one(admin_user)
        
        # Create demo agent user
        agent_user = {
            "id": str(uuid.uuid4()),
            "first_name": "John",
            "last_name": "Agent",
            "email": "agent@richmen.com",
            "role": UserRole.AGENT.value,
            "hashed_password": get_password_hash("agent123"),
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        }
        await db.users.insert_one(agent_user)
        
        logger.info("Demo data created successfully!")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()