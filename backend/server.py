from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
import secrets
import qrcode
from io import BytesIO
import base64


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# JWT Secret
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'
JWT_EXPIRATION_HOURS = 24 * 30  # 30 days

# Admin Users
ADMIN_EMAILS = ['sercan_70_3@msn.com', 'sercan.senyurt@outlook.com']
# Owner Users (can manage other users and admins)
OWNER_EMAILS = ['sercan_70_3@msn.com', 'sercan.senyurt@outlook.com']

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

security = HTTPBearer()

# Turkish Vehicle Brands and Models Data
VEHICLE_DATA = {
    "Audi": ["A3", "A4", "A5", "A6", "A7", "A8", "Q2", "Q3", "Q5", "Q7", "Q8", "e-tron"],
    "BMW": ["1 Serisi", "2 Serisi", "3 Serisi", "4 Serisi", "5 Serisi", "6 Serisi", "7 Serisi", "8 Serisi", "X1", "X2", "X3", "X4", "X5", "X6", "X7", "iX"],
    "Mercedes-Benz": ["A Serisi", "B Serisi", "C Serisi", "CLA", "CLS", "E Serisi", "GLA", "GLB", "GLC", "GLE", "GLS", "S Serisi", "V Serisi", "EQA", "EQB", "EQC", "EQE", "EQS"],
    "Volkswagen": ["Polo", "Golf", "Jetta", "Passat", "Tiguan", "T-Roc", "Touareg", "Arteon", "ID.3", "ID.4"],
    "Renault": ["Clio", "Megane", "Fluence", "Taliant", "Kadjar", "Captur", "Koleos", "Talisman"],
    "Fiat": ["Egea", "500", "500X", "Doblo", "Tipo", "Panda"],
    "Toyota": ["Corolla", "Camry", "RAV4", "C-HR", "Yaris", "Land Cruiser", "Hilux"],
    "Honda": ["Civic", "CR-V", "HR-V", "Accord", "Jazz"],
    "Ford": ["Fiesta", "Focus", "Mondeo", "Kuga", "Puma", "Explorer", "Ranger"],
    "Opel": ["Corsa", "Astra", "Insignia", "Grandland", "Crossland", "Mokka"],
    "Peugeot": ["208", "301", "308", "508", "2008", "3008", "5008"],
    "Citroen": ["C3", "C4", "C5 Aircross", "Berlingo"],
    "Hyundai": ["i10", "i20", "Elantra", "Tucson", "Kona", "Santa Fe", "Ioniq 5"],
    "Kia": ["Picanto", "Rio", "Ceed", "Sportage", "Sorento", "Stonic", "EV6"],
    "Nissan": ["Micra", "Qashqai", "X-Trail", "Juke", "Leaf"],
    "Mazda": ["2", "3", "6", "CX-3", "CX-5", "CX-30", "MX-5"],
    "Skoda": ["Fabia", "Scala", "Octavia", "Superb", "Kamiq", "Karoq", "Kodiaq"],
    "Seat": ["Ibiza", "Leon", "Arona", "Ateca", "Tarraco"],
    "Dacia": ["Sandero", "Logan", "Duster", "Jogger"],
    "Volvo": ["S60", "S90", "V60", "V90", "XC40", "XC60", "XC90"],
    "Tesla": ["Model 3", "Model Y", "Model S", "Model X"],
    "Porsche": ["911", "Cayenne", "Macan", "Panamera", "Taycan"],
    "Land Rover": ["Defender", "Discovery", "Range Rover", "Range Rover Sport", "Range Rover Evoque"],
    "Jaguar": ["E-Pace", "F-Pace", "I-Pace", "XE", "XF"],
    "Alfa Romeo": ["Giulia", "Giulietta", "Stelvio"],
    "Mitsubishi": ["ASX", "Eclipse Cross", "Outlander", "L200"],
    "Suzuki": ["Swift", "Vitara", "S-Cross", "Jimny"],
    "Jeep": ["Renegade", "Compass", "Cherokee", "Grand Cherokee", "Wrangler"],
    "Lexus": ["IS", "ES", "NX", "RX", "UX"],
    "Mini": ["Cooper", "Countryman", "Clubman"],
    "Smart": ["ForTwo", "ForFour"],
    "Subaru": ["Impreza", "XV", "Forester", "Outback"],
    "Chery": ["Tiggo", "Tiggo 7", "Tiggo 8"],
    "MG": ["ZS", "HS", "Marvel R"],
    "BYD": ["Atto 3", "Han", "Tang"],
    "Togg": ["T10X"],
    "Diğer": ["Diğer Model"]
}

# Vehicle Types
VEHICLE_TYPES = [
    "Sedan",
    "Hatchback",
    "SUV",
    "Crossover",
    "Coupe",
    "Station Wagon",
    "Minivan",
    "Pickup",
    "Spor Araba",
    "Cabrio",
    "Elektrikli",
    "Hibrit",
    "Diğer"
]

# Comprehensive Maintenance Operations List
MAINTENANCE_OPERATIONS = [
    # Motor ve Yağlar
    "Motor Yağı Değişimi",
    "Motor Yağı Filtresi Değişimi",
    "Hava Filtresi Değişimi",
    "Yakıt Filtresi Değişimi",
    "Kabin Filtresi Değişimi",
    "Motor Temizliği",
    "Motor Bakımı",
    "Supap Ayarı",
    "Timing Belt (Triger) Değişimi",
    "Kam Kayışı Değişimi",
    "V Kayış Değişimi",
    
    # Fren Sistemi
    "Fren Balatası Ön Değişimi",
    "Fren Balatası Arka Değişimi",
    "Fren Diski Ön Değişimi",
    "Fren Diski Arka Değişimi",
    "Fren Hidroliği Değişimi",
    "El Freni Ayarı",
    "ABS Kontrolü",
    
    # Süspansiyon ve Direksiyon
    "Amortisör Değişimi",
    "Alt Takım Değişimi",
    "Rotil Değişimi",
    "Salıncak Değişimi",
    "Viraj Demir Değişimi",
    "Direksiyon Pompası Bakımı",
    "Rot Balans Ayarı",
    "4 Teker Ayar",
    
    # Lastik ve Jant
    "Lastik Değişimi",
    "Lastik Tamir",
    "Lastik Rotasyonu",
    "Jant Değişimi",
    "Lastik Hava Basıncı Kontrolü",
    
    # Elektrik Sistemi
    "Akü Değişimi",
    "Akü Kontrolü",
    "Alternatör Kontrolü",
    "Marş Motoru Kontrolü",
    "Buji Değişimi",
    "Buji Kablosu Değişimi",
    "Ateşleme Bobini Değişimi",
    
    # Soğutma Sistemi
    "Antifriz Değişimi",
    "Radyatör Temizliği",
    "Termostat Değişimi",
    "Su Pompası Değişimi",
    "Fan Kontrolü",
    
    # Egzoz Sistemi
    "Egzoz Gazı Kontrolü",
    "Katalitik Konvertör Kontrolü",
    "Susturucu Değişimi",
    "Egzoz Borusu Tamiri",
    
    # Transmisyon
    "Şanzıman Yağı Değişimi",
    "Debriyaj Değişimi",
    "Debriyaj Ayarı",
    "Diferansiyel Yağı Değişimi",
    "Vites Kutusu Bakımı",
    
    # Klima Sistemi
    "Klima Gazı Dolumu",
    "Klima Bakımı",
    "Klima Filtresi Değişimi",
    "Klima Kompresörü Kontrolü",
    
    # Cam ve Aydınlatma
    "Far Ayarı",
    "Far Ampul Değişimi",
    "Stop Lambası Değişimi",
    "Sinyal Lambası Değişimi",
    "Silecek Değişimi",
    "Cam Suyu Dolumu",
    "Ön Cam Değişimi",
    
    # Genel Bakım
    "Periyodik Bakım",
    "Araç Kontrolü",
    "Emisyon Testi",
    "Araç Muayenesi",
    "Detaylı Temizlik",
    "Kaporta Bakımı",
    "Boya Bakımı",
    "Pasta Cila",
    "İç Temizlik",
    "Motor Bölmesi Temizliği",
    
    # Diğer
    "Diğer İşlem"
]

# ==================== Models ====================

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    password_hash: str
    is_admin: bool = False
    service_name: Optional[str] = None
    service_phone: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    service_name: Optional[str] = None
    service_phone: Optional[str] = None

class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    password: Optional[str] = None
    is_admin: Optional[bool] = None
    service_name: Optional[str] = None
    service_phone: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    token: str
    email: str

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ResetPasswordRequest(BaseModel):
    email: EmailStr
    reset_code: str
    new_password: str

class PasswordReset(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    reset_code: str
    expires_at: datetime
    used: bool = False

class Vehicle(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    brand: str
    model: str
    year: Optional[int] = None
    license_plate: Optional[str] = None
    vehicle_type: Optional[str] = None
    engine_no: Optional[str] = None
    chassis_no: Optional[str] = None
    service_name: Optional[str] = None
    current_km: int = 0
    qr_token: str = Field(default_factory=lambda: secrets.token_urlsafe(16))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class VehicleCreate(BaseModel):
    brand: str
    model: str
    year: Optional[int] = None
    license_plate: Optional[str] = None
    vehicle_type: Optional[str] = None
    engine_no: Optional[str] = None
    chassis_no: Optional[str] = None
    service_name: Optional[str] = None
    current_km: int = 0

class VehicleUpdate(BaseModel):
    brand: Optional[str] = None
    model: Optional[str] = None
    year: Optional[int] = None
    license_plate: Optional[str] = None
    vehicle_type: Optional[str] = None
    engine_no: Optional[str] = None
    chassis_no: Optional[str] = None
    service_name: Optional[str] = None
    current_km: Optional[int] = None

class MaintenanceRecord(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    vehicle_id: str
    date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    km_at_maintenance: int
    operations: List[str] = []
    labor_cost: float = 0.0
    performed_by: str  # Bakım ve Kontrolü Sağlayan Kişi (zorunlu)
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class MaintenanceCreate(BaseModel):
    vehicle_id: str
    date: Optional[datetime] = None
    km_at_maintenance: int
    operations: List[str] = []
    labor_cost: float = 0.0
    performed_by: str  # Bakım ve Kontrolü Sağlayan Kişi (zorunlu)
    notes: Optional[str] = None

class MaintenanceUpdate(BaseModel):
    date: Optional[datetime] = None
    km_at_maintenance: Optional[int] = None
    operations: Optional[List[str]] = None
    labor_cost: Optional[float] = None
    performed_by: Optional[str] = None
    notes: Optional[str] = None

class ReminderResponse(BaseModel):
    vehicle_id: str
    vehicle_brand: str
    vehicle_model: str
    license_plate: Optional[str]
    current_km: int
    last_maintenance_km: int
    km_since_last_maintenance: int
    next_maintenance_km: int
    warning_level: str  # "ok", "warning", "urgent"

class PublicVehicleView(BaseModel):
    brand: str
    model: str
    year: Optional[int]
    license_plate: Optional[str]
    maintenance_records: List[MaintenanceRecord]
    service_name: Optional[str] = None
    service_phone: Optional[str] = None

# ==================== Helper Functions ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, password_hash: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), password_hash.encode('utf-8'))

def create_jwt_token(user_id: str, email: str) -> str:
    payload = {
        'user_id': user_id,
        'email': email,
        'exp': datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get('user_id')
        email = payload.get('email')
        if not user_id:
            raise HTTPException(status_code=401, detail="Geçersiz token")
        return {"user_id": user_id, "email": email}
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token süresi dolmuş")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Geçersiz token")

async def require_admin(current_user: dict = Depends(get_current_user)):
    """Require admin privileges"""
    # Check if user is in database and has is_admin flag or is in ADMIN_EMAILS
    user = await db.users.find_one({"email": current_user["email"]})
    is_admin = (user and user.get("is_admin", False)) or (current_user["email"] in ADMIN_EMAILS)
    
    if not is_admin:
        raise HTTPException(
            status_code=403, 
            detail="Bu işlem için yetkiniz yok. Sadece admin kullanıcılar erişebilir."
        )
    return current_user

async def require_owner(current_user: dict = Depends(get_current_user)):
    """Require owner privileges (can manage users and admins)"""
    if current_user["email"] not in OWNER_EMAILS:
        raise HTTPException(
            status_code=403, 
            detail="Bu işlem için yetkiniz yok. Sadece sistem yöneticileri erişebilir."
        )
    return current_user

def generate_qr_code(data: str) -> str:
    """Generate QR code and return as base64 encoded string"""
    qr = qrcode.QRCode(version=1, box_size=10, border=5)
    qr.add_data(data)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    
    buffered = BytesIO()
    img.save(buffered, format="PNG")
    img_str = base64.b64encode(buffered.getvalue()).decode()
    return f"data:image/png;base64,{img_str}"

# ==================== Auth Routes ====================

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserRegister):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Bu email zaten kayıtlı")
    
    # Create user
    user = User(
        email=user_data.email,
        password_hash=hash_password(user_data.password),
        service_name=user_data.service_name,
        service_phone=user_data.service_phone
    )
    
    user_dict = user.model_dump()
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    await db.users.insert_one(user_dict)
    
    # Generate token
    token = create_jwt_token(user.id, user.email)
    return TokenResponse(token=token, email=user.email)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    # Find user
    user = await db.users.find_one({"email": credentials.email})
    if not user:
        raise HTTPException(status_code=401, detail="Email veya şifre hatalı")
    
    # Verify password
    if not verify_password(credentials.password, user['password_hash']):
        raise HTTPException(status_code=401, detail="Email veya şifre hatalı")
    
    # Generate token
    token = create_jwt_token(user['id'], user['email'])
    return TokenResponse(token=token, email=user['email'])

@api_router.post("/auth/forgot-password")
async def forgot_password(request: ForgotPasswordRequest):
    # Check if user exists
    user = await db.users.find_one({"email": request.email})
    if not user:
        # Return success even if user doesn't exist (security best practice)
        return {"message": "Eğer email sistemde kayıtlıysa, sıfırlama kodu gönderildi"}
    
    # Generate reset code
    reset_code = str(uuid.uuid4())[:8].upper()
    
    # Save reset code
    reset = PasswordReset(
        email=request.email,
        reset_code=reset_code,
        expires_at=datetime.now(timezone.utc) + timedelta(hours=24)
    )
    
    reset_dict = reset.model_dump()
    reset_dict['expires_at'] = reset_dict['expires_at'].isoformat()
    await db.password_resets.insert_one(reset_dict)
    
    # In production, send email here
    # For now, return the code (only for development)
    return {
        "message": "Sıfırlama kodu gönderildi",
        "reset_code": reset_code  # Remove this in production
    }

@api_router.post("/auth/reset-password")
async def reset_password(request: ResetPasswordRequest):
    # Find valid reset code
    reset = await db.password_resets.find_one({
        "email": request.email,
        "reset_code": request.reset_code,
        "used": False
    })
    
    if not reset:
        raise HTTPException(status_code=400, detail="Geçersiz sıfırlama kodu")
    
    # Check if expired
    expires_at = datetime.fromisoformat(reset['expires_at']) if isinstance(reset['expires_at'], str) else reset['expires_at']
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Sıfırlama kodu süresi dolmuş")
    
    # Update password
    new_password_hash = hash_password(request.new_password)
    await db.users.update_one(
        {"email": request.email},
        {"$set": {"password_hash": new_password_hash}}
    )
    
    # Mark reset code as used
    await db.password_resets.update_one(
        {"id": reset['id']},
        {"$set": {"used": True}}
    )
    
    return {"message": "Şifre başarıyla değiştirildi"}

# ==================== Vehicle Routes ====================

@api_router.get("/vehicles/brands")
async def get_brands():
    return {"brands": list(VEHICLE_DATA.keys())}

@api_router.get("/vehicles/models/{brand}")
async def get_models(brand: str):
    if brand not in VEHICLE_DATA:
        raise HTTPException(status_code=404, detail="Marka bulunamadı")
    return {"models": VEHICLE_DATA[brand]}

@api_router.get("/vehicles/types")
async def get_vehicle_types():
    return {"types": VEHICLE_TYPES}

@api_router.get("/maintenance/operations")
async def get_maintenance_operations():
    return {"operations": MAINTENANCE_OPERATIONS}

@api_router.post("/vehicles", response_model=Vehicle)
async def create_vehicle(vehicle_data: VehicleCreate, current_user: dict = Depends(get_current_user)):
    user_id = current_user["user_id"]
    # Check if license plate already exists for this user (case-insensitive, whitespace-insensitive)
    if vehicle_data.license_plate:
        # Normalize: remove spaces and convert to uppercase
        normalized_plate = vehicle_data.license_plate.replace(" ", "").upper()
        
        # Get all vehicles for this user
        user_vehicles = await db.vehicles.find({"user_id": user_id}, {"_id": 0, "license_plate": 1}).to_list(1000)
        
        # Check if any existing plate matches (normalized)
        for existing_vehicle in user_vehicles:
            if existing_vehicle.get('license_plate'):
                existing_normalized = existing_vehicle['license_plate'].replace(" ", "").upper()
                if existing_normalized == normalized_plate:
                    raise HTTPException(status_code=400, detail="Plaka Daha Önceden Eklenmiş.")
    
    vehicle = Vehicle(
        user_id=user_id,
        **vehicle_data.model_dump()
    )
    
    vehicle_dict = vehicle.model_dump()
    vehicle_dict['created_at'] = vehicle_dict['created_at'].isoformat()
    await db.vehicles.insert_one(vehicle_dict)
    
    return vehicle

@api_router.get("/vehicles", response_model=List[Vehicle])
async def get_vehicles(current_user: dict = Depends(get_current_user)):
    user_id = current_user["user_id"]
    vehicles = await db.vehicles.find({"user_id": user_id}, {"_id": 0}).to_list(1000)
    for vehicle in vehicles:
        if isinstance(vehicle.get('created_at'), str):
            vehicle['created_at'] = datetime.fromisoformat(vehicle['created_at'])
    return vehicles

@api_router.get("/vehicles/search/{license_plate}")
async def search_vehicle_by_plate(license_plate: str, current_user: dict = Depends(get_current_user)):
    """Search vehicles by license plate (case-insensitive, whitespace-insensitive)"""
    user_id = current_user["user_id"]
    # Normalize search query: remove spaces and convert to uppercase
    normalized_search = license_plate.replace(" ", "").upper()
    
    # Get all user vehicles
    vehicles = await db.vehicles.find({"user_id": user_id}, {"_id": 0}).to_list(1000)
    
    # Filter vehicles by normalized plate matching
    matching_vehicles = []
    for vehicle in vehicles:
        if vehicle.get('license_plate'):
            # Normalize existing plate
            normalized_plate = vehicle['license_plate'].replace(" ", "").upper()
            # Check if search query is in the normalized plate
            if normalized_search in normalized_plate:
                # Convert datetime if needed
                if isinstance(vehicle.get('created_at'), str):
                    vehicle['created_at'] = datetime.fromisoformat(vehicle['created_at'])
                matching_vehicles.append(vehicle)
    
    return matching_vehicles

@api_router.get("/vehicles/{vehicle_id}", response_model=Vehicle)
async def get_vehicle(vehicle_id: str, current_user: dict = Depends(get_current_user)):
    user_id = current_user["user_id"]
    vehicle = await db.vehicles.find_one({"id": vehicle_id, "user_id": user_id}, {"_id": 0})
    if not vehicle:
        raise HTTPException(status_code=404, detail="Araç bulunamadı")
    
    if isinstance(vehicle.get('created_at'), str):
        vehicle['created_at'] = datetime.fromisoformat(vehicle['created_at'])
    return vehicle

@api_router.put("/vehicles/{vehicle_id}", response_model=Vehicle)
async def update_vehicle(vehicle_id: str, vehicle_data: VehicleUpdate, current_user: dict = Depends(get_current_user)):
    user_id = current_user["user_id"]
    # Check if vehicle exists and belongs to user
    vehicle = await db.vehicles.find_one({"id": vehicle_id, "user_id": user_id})
    if not vehicle:
        raise HTTPException(status_code=404, detail="Araç bulunamadı")
    
    # Update only provided fields
    update_data = {k: v for k, v in vehicle_data.model_dump(exclude_unset=True).items() if v is not None}
    
    if update_data:
        await db.vehicles.update_one(
            {"id": vehicle_id},
            {"$set": update_data}
        )
    
    updated_vehicle = await db.vehicles.find_one({"id": vehicle_id}, {"_id": 0})
    if isinstance(updated_vehicle.get('created_at'), str):
        updated_vehicle['created_at'] = datetime.fromisoformat(updated_vehicle['created_at'])
    return updated_vehicle

@api_router.delete("/vehicles/{vehicle_id}")
async def delete_vehicle(vehicle_id: str, current_user: dict = Depends(get_current_user)):
    user_id = current_user["user_id"]
    result = await db.vehicles.delete_one({"id": vehicle_id, "user_id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Araç bulunamadı")
    
    # Also delete maintenance records
    await db.maintenance_records.delete_many({"vehicle_id": vehicle_id})
    
    return {"message": "Araç silindi"}

@api_router.get("/vehicles/{vehicle_id}/qr")
async def get_vehicle_qr(vehicle_id: str, current_user: dict = Depends(get_current_user)):
    user_id = current_user["user_id"]
    vehicle = await db.vehicles.find_one({"id": vehicle_id, "user_id": user_id}, {"_id": 0})
    if not vehicle:
        raise HTTPException(status_code=404, detail="Araç bulunamadı")
    
    # Generate QR code URL
    frontend_url = os.environ.get('FRONTEND_URL', 'https://carmaint-reminder.preview.emergentagent.com')
    qr_url = f"{frontend_url}/public/vehicle/{vehicle['qr_token']}"
    
    qr_code_image = generate_qr_code(qr_url)
    
    return {
        "qr_token": vehicle['qr_token'],
        "qr_url": qr_url,
        "qr_code_image": qr_code_image
    }

# ==================== Maintenance Routes ====================

@api_router.post("/maintenance", response_model=MaintenanceRecord)
async def create_maintenance(maintenance_data: MaintenanceCreate, current_user: dict = Depends(get_current_user)):
    user_id = current_user["user_id"]
    # Verify vehicle belongs to user
    vehicle = await db.vehicles.find_one({"id": maintenance_data.vehicle_id, "user_id": user_id})
    if not vehicle:
        raise HTTPException(status_code=404, detail="Araç bulunamadı")
    
    # Create maintenance record with proper date handling
    maintenance_dict = maintenance_data.model_dump()
    if not maintenance_dict.get('date'):
        maintenance_dict['date'] = datetime.now(timezone.utc)
    
    maintenance = MaintenanceRecord(**maintenance_dict)
    
    maintenance_dict = maintenance.model_dump()
    maintenance_dict['date'] = maintenance_dict['date'].isoformat()
    maintenance_dict['created_at'] = maintenance_dict['created_at'].isoformat()
    await db.maintenance_records.insert_one(maintenance_dict)
    
    # Update vehicle current km
    await db.vehicles.update_one(
        {"id": maintenance_data.vehicle_id},
        {"$set": {"current_km": maintenance_data.km_at_maintenance}}
    )
    
    return maintenance

@api_router.get("/maintenance/vehicle/{vehicle_id}", response_model=List[MaintenanceRecord])
async def get_maintenance_records(vehicle_id: str, current_user: dict = Depends(get_current_user)):
    user_id = current_user["user_id"]
    # Verify vehicle belongs to user
    vehicle = await db.vehicles.find_one({"id": vehicle_id, "user_id": user_id})
    if not vehicle:
        raise HTTPException(status_code=404, detail="Araç bulunamadı")
    
    records = await db.maintenance_records.find({"vehicle_id": vehicle_id}, {"_id": 0}).to_list(1000)
    for record in records:
        if isinstance(record.get('date'), str):
            record['date'] = datetime.fromisoformat(record['date'])
        if isinstance(record.get('created_at'), str):
            record['created_at'] = datetime.fromisoformat(record['created_at'])
    
    # Sort by date descending
    records.sort(key=lambda x: x['date'], reverse=True)
    return records

@api_router.put("/maintenance/{maintenance_id}", response_model=MaintenanceRecord)
async def update_maintenance(maintenance_id: str, maintenance_data: MaintenanceUpdate, current_user: dict = Depends(get_current_user)):
    user_id = current_user["user_id"]
    # Find maintenance record
    maintenance = await db.maintenance_records.find_one({"id": maintenance_id})
    if not maintenance:
        raise HTTPException(status_code=404, detail="Bakım kaydı bulunamadı")
    
    # Verify vehicle belongs to user
    vehicle = await db.vehicles.find_one({"id": maintenance['vehicle_id'], "user_id": user_id})
    if not vehicle:
        raise HTTPException(status_code=404, detail="Yetkiniz yok")
    
    # Update only provided fields
    update_data = {k: v for k, v in maintenance_data.model_dump(exclude_unset=True).items() if v is not None}
    
    if update_data:
        # Convert datetime to ISO string
        if 'date' in update_data:
            update_data['date'] = update_data['date'].isoformat()
        
        await db.maintenance_records.update_one(
            {"id": maintenance_id},
            {"$set": update_data}
        )
    
    updated_maintenance = await db.maintenance_records.find_one({"id": maintenance_id}, {"_id": 0})
    if isinstance(updated_maintenance.get('date'), str):
        updated_maintenance['date'] = datetime.fromisoformat(updated_maintenance['date'])
    if isinstance(updated_maintenance.get('created_at'), str):
        updated_maintenance['created_at'] = datetime.fromisoformat(updated_maintenance['created_at'])
    return updated_maintenance

@api_router.delete("/maintenance/{maintenance_id}")
async def delete_maintenance(maintenance_id: str, current_user: dict = Depends(get_current_user)):
    user_id = current_user["user_id"]
    # Find maintenance record
    maintenance = await db.maintenance_records.find_one({"id": maintenance_id})
    if not maintenance:
        raise HTTPException(status_code=404, detail="Bakım kaydı bulunamadı")
    
    # Verify vehicle belongs to user
    vehicle = await db.vehicles.find_one({"id": maintenance['vehicle_id'], "user_id": user_id})
    if not vehicle:
        raise HTTPException(status_code=404, detail="Yetkiniz yok")
    
    result = await db.maintenance_records.delete_one({"id": maintenance_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Bakım kaydı bulunamadı")
    
    return {"message": "Bakım kaydı silindi"}

@api_router.get("/maintenance/reminders", response_model=List[ReminderResponse])
async def get_reminders(current_user: dict = Depends(get_current_user)):
    user_id = current_user["user_id"]
    vehicles = await db.vehicles.find({"user_id": user_id}, {"_id": 0}).to_list(1000)
    reminders = []
    
    for vehicle in vehicles:
        # Get last maintenance record
        last_maintenance = await db.maintenance_records.find_one(
            {"vehicle_id": vehicle['id']},
            {"_id": 0},
            sort=[("date", -1)]  # Sort by date instead of km
        )
        
        if last_maintenance:
            last_km = last_maintenance['km_at_maintenance']
            last_date = last_maintenance['date']
            if isinstance(last_date, str):
                last_date = datetime.fromisoformat(last_date)
        else:
            last_km = 0
            last_date = None
        
        current_km = vehicle.get('current_km', 0)
        km_since_last = current_km - last_km
        next_maintenance_km = last_km + 10000  # Changed from 8000 to 10000
        
        # Determine warning level based on both KM and DATE
        warning_level = "ok"
        
        # Check KM criteria (10000 km)
        if km_since_last >= 10000:
            warning_level = "urgent"
        elif km_since_last >= 9000:
            warning_level = "warning"
        
        # Check DATE criteria (12 months)
        if last_date:
            months_since_last = (datetime.now(timezone.utc) - last_date).days / 30.44  # Average days per month
            if months_since_last >= 12:
                warning_level = "urgent"
            elif months_since_last >= 11:
                if warning_level == "ok":
                    warning_level = "warning"
        
        reminders.append(ReminderResponse(
            vehicle_id=vehicle['id'],
            vehicle_brand=vehicle['brand'],
            vehicle_model=vehicle['model'],
            license_plate=vehicle.get('license_plate'),
            current_km=current_km,
            last_maintenance_km=last_km,
            km_since_last_maintenance=km_since_last,
            next_maintenance_km=next_maintenance_km,
            warning_level=warning_level
        ))
    
    return reminders

# ==================== Public Routes ====================

@api_router.get("/public/vehicle/{qr_token}", response_model=PublicVehicleView)
async def get_public_vehicle(qr_token: str):
    vehicle = await db.vehicles.find_one({"qr_token": qr_token}, {"_id": 0})
    if not vehicle:
        raise HTTPException(status_code=404, detail="Araç bulunamadı")
    
    # Get vehicle owner's service info
    user = await db.users.find_one({"id": vehicle['user_id']}, {"_id": 0, "service_name": 1, "service_phone": 1})
    service_name = user.get('service_name') if user else None
    service_phone = user.get('service_phone') if user else None
    
    # Get maintenance records
    records = await db.maintenance_records.find({"vehicle_id": vehicle['id']}, {"_id": 0}).to_list(1000)
    for record in records:
        if isinstance(record.get('date'), str):
            record['date'] = datetime.fromisoformat(record['date'])
        if isinstance(record.get('created_at'), str):
            record['created_at'] = datetime.fromisoformat(record['created_at'])
    
    records.sort(key=lambda x: x['date'], reverse=True)
    
    return PublicVehicleView(
        brand=vehicle['brand'],
        model=vehicle['model'],
        year=vehicle.get('year'),
        license_plate=vehicle.get('license_plate'),
        maintenance_records=records,
        service_name=service_name,
        service_phone=service_phone
    )

# ==================== Admin/User Management Routes ====================

@api_router.get("/users")
async def get_all_users(admin_user: dict = Depends(require_admin)):
    """Get all registered users (admin only)"""
    users = await db.users.find({}, {"_id": 0, "password_hash": 0}).to_list(1000)
    for user in users:
        if isinstance(user.get('created_at'), str):
            user['created_at'] = datetime.fromisoformat(user['created_at'])
    return users

@api_router.post("/users/create", response_model=User)
async def create_user(user_data: UserRegister, admin_user: dict = Depends(require_admin)):
    """Create a new user (admin only)"""
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Bu e-posta adresi zaten kullanılıyor")
    
    # Hash password
    password_hash = bcrypt.hashpw(user_data.password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    
    # Create user
    user = User(
        email=user_data.email,
        password_hash=password_hash,
        service_name=user_data.service_name,
        service_phone=user_data.service_phone
    )
    
    user_dict = user.model_dump()
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    await db.users.insert_one(user_dict)
    
    return user

@api_router.put("/users/{user_id}", response_model=User)
async def update_user(user_id: str, user_data: UserUpdate, owner_user: dict = Depends(require_owner)):
    """Update a user (owner only)"""
    # Find user
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı")
    
    # Prepare update data
    update_data = {}
    
    if user_data.email is not None:
        # Check if email is already taken by another user
        existing_user = await db.users.find_one({"email": user_data.email, "id": {"$ne": user_id}})
        if existing_user:
            raise HTTPException(status_code=400, detail="Bu e-posta adresi zaten kullanılıyor")
        update_data["email"] = user_data.email
    
    if user_data.password is not None:
        # Hash new password
        password_hash = bcrypt.hashpw(user_data.password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
        update_data["password_hash"] = password_hash
    
    if user_data.is_admin is not None:
        update_data["is_admin"] = user_data.is_admin
    
    if user_data.service_name is not None:
        update_data["service_name"] = user_data.service_name
    
    if user_data.service_phone is not None:
        update_data["service_phone"] = user_data.service_phone
    
    if update_data:
        await db.users.update_one(
            {"id": user_id},
            {"$set": update_data}
        )
    
    # Get updated user
    updated_user = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
    if isinstance(updated_user.get('created_at'), str):
        updated_user['created_at'] = datetime.fromisoformat(updated_user['created_at'])
    
    # Return with password_hash for model validation
    updated_user['password_hash'] = user.get('password_hash', '')
    return User(**updated_user)

@api_router.delete("/users/{user_id}")
async def delete_user(user_id: str, admin_user: dict = Depends(require_admin)):
    """Delete a user and all their associated data (admin only)"""
    # Find user
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı")
    
    # Delete user's vehicles
    vehicles = await db.vehicles.find({"user_id": user_id}, {"_id": 0}).to_list(1000)
    for vehicle in vehicles:
        # Delete maintenance records for each vehicle
        await db.maintenance_records.delete_many({"vehicle_id": vehicle['id']})
    
    # Delete all vehicles
    await db.vehicles.delete_many({"user_id": user_id})
    
    # Delete password resets
    await db.password_resets.delete_many({"email": user['email']})
    
    # Delete user
    result = await db.users.delete_one({"id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Kullanıcı silinemedi")
    
    return {"message": "Kullanıcı ve tüm verileri silindi"}

# ==================== All Maintenance Records ====================

@api_router.get("/maintenance/all")
async def get_all_maintenance_records(current_user: dict = Depends(get_current_user)):
    """Get all maintenance records with vehicle info for the current user"""
    user_id = current_user["user_id"]
    vehicles = await db.vehicles.find({"user_id": user_id}, {"_id": 0}).to_list(1000)
    
    all_records = []
    for vehicle in vehicles:
        records = await db.maintenance_records.find({"vehicle_id": vehicle['id']}, {"_id": 0}).to_list(1000)
        for record in records:
            if isinstance(record.get('date'), str):
                record['date'] = datetime.fromisoformat(record['date'])
            if isinstance(record.get('created_at'), str):
                record['created_at'] = datetime.fromisoformat(record['created_at'])
            
            # Add vehicle info to the record
            record['vehicle_brand'] = vehicle['brand']
            record['vehicle_model'] = vehicle['model']
            record['vehicle_license_plate'] = vehicle.get('license_plate')
            all_records.append(record)
    
    # Sort by date descending
    all_records.sort(key=lambda x: x['date'], reverse=True)
    return all_records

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

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()