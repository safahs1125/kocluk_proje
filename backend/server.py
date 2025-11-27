from fastapi import FastAPI, APIRouter, Depends, HTTPException, status
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from typing import List, Optional
from datetime import datetime

from models import (
    LoginRequest, TokenResponse, User,
    Ders, DersCreate, Konu, KonuCreate,
    Ogrenci, OgrenciCreate, OgrenciUpdate, OgrenciKonu,
    Gorev, GorevCreate, GorevUpdate,
    DenemeSonucu, DenemeSonucuCreate, DersDenemeSonucu, DersDenemeSonucuCreate,
    KonuIlerlemeUpdate, DashboardStats,
    PasswordChange, TakvimNotu, TakvimNotuCreate,
    CalismaKaydi, CalismaKaydiCreate, Hedef, HedefCreate
)
from auth import create_access_token, get_current_user, get_password_hash, verify_password
from predefined_data import (
    TYT_DERSLER, TYT_KONULAR,
    AYT_SAYISAL_DERSLER, AYT_SAYISAL_KONULAR,
    AYT_ESIT_AGIRLIK_DERSLER, AYT_ESIT_AGIRLIK_KONULAR,
    AYT_SOZEL_DERSLER, AYT_SOZEL_KONULAR
)

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ==================== HELPER FUNCTIONS ====================

async def initialize_default_data():
    """Initialize default admin user and subjects/topics"""
    # Check if admin exists
    admin = await db.users.find_one({"username": "admin"})
    if not admin:
        admin_user = {
            "id": "admin-001",
            "username": "admin",
            "hashed_password": get_password_hash("admin123"),
            "ad_soyad": "Sistem Yöneticisi",
            "rol": "admin"
        }
        await db.users.insert_one(admin_user)
        logger.info("Default admin user created: admin/admin123")
    
    # Check if subjects exist
    ders_count = await db.dersler.count_documents({})
    if ders_count == 0:
        # Add TYT subjects
        for ders_data in TYT_DERSLER:
            ders = Ders(**ders_data)
            await db.dersler.insert_one(ders.model_dump())
            
            # Add topics for this subject
            if ders.ad in TYT_KONULAR:
                for idx, konu_adi in enumerate(TYT_KONULAR[ders.ad]):
                    konu = Konu(
                        ders_id=ders.id,
                        ad=konu_adi,
                        bolum=None,
                        sinav_tipi="TYT",
                        sira=idx
                    )
                    await db.konular.insert_one(konu.model_dump())
        
        # Add AYT Sayısal subjects
        for ders_data in AYT_SAYISAL_DERSLER:
            ders = Ders(**ders_data)
            await db.dersler.insert_one(ders.model_dump())
            
            if ders.ad in AYT_SAYISAL_KONULAR:
                for idx, konu_adi in enumerate(AYT_SAYISAL_KONULAR[ders.ad]):
                    konu = Konu(
                        ders_id=ders.id,
                        ad=konu_adi,
                        bolum="Sayısal",
                        sinav_tipi="AYT",
                        sira=idx
                    )
                    await db.konular.insert_one(konu.model_dump())
        
        # Add AYT Eşit Ağırlık subjects
        for ders_data in AYT_ESIT_AGIRLIK_DERSLER:
            ders = Ders(**ders_data)
            await db.dersler.insert_one(ders.model_dump())
            
            if ders.ad in AYT_ESIT_AGIRLIK_KONULAR:
                for idx, konu_adi in enumerate(AYT_ESIT_AGIRLIK_KONULAR[ders.ad]):
                    konu = Konu(
                        ders_id=ders.id,
                        ad=konu_adi,
                        bolum="Eşit Ağırlık",
                        sinav_tipi="AYT",
                        sira=idx
                    )
                    await db.konular.insert_one(konu.model_dump())
        
        # Add AYT Sözel subjects
        for ders_data in AYT_SOZEL_DERSLER:
            ders = Ders(**ders_data)
            await db.dersler.insert_one(ders.model_dump())
            
            if ders.ad in AYT_SOZEL_KONULAR:
                for idx, konu_adi in enumerate(AYT_SOZEL_KONULAR[ders.ad]):
                    konu = Konu(
                        ders_id=ders.id,
                        ad=konu_adi,
                        bolum="Sözel",
                        sinav_tipi="AYT",
                        sira=idx
                    )
                    await db.konular.insert_one(konu.model_dump())
        
        logger.info("Default subjects and topics created")

@app.on_event("startup")
async def startup_event():
    await initialize_default_data()

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(request: LoginRequest):
    user = await db.users.find_one({"username": request.username}, {"_id": 0})
    if not user or not verify_password(request.password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Kullanıcı adı veya şifre hatalı"
        )
    
    access_token = create_access_token(data={"sub": user["username"], "id": user["id"]})
    return TokenResponse(access_token=access_token)

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    user = await db.users.find_one({"username": current_user["sub"]}, {"_id": 0, "hashed_password": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı")
    return user

@api_router.post("/auth/change-password")
async def change_password(password_data: PasswordChange, current_user: dict = Depends(get_current_user)):
    user = await db.users.find_one({"username": current_user["sub"]})
    if not user:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı")
    
    # Verify old password
    if not verify_password(password_data.old_password, user["hashed_password"]):
        raise HTTPException(status_code=400, detail="Mevcut şifre hatalı")
    
    # Update password
    new_hashed_password = get_password_hash(password_data.new_password)
    await db.users.update_one(
        {"username": current_user["sub"]},
        {"$set": {"hashed_password": new_hashed_password}}
    )
    
    return {"message": "Şifre başarıyla değiştirildi"}

# ==================== DERS ROUTES ====================

@api_router.get("/dersler", response_model=List[Ders])
async def get_dersler(
    sinav_tipi: Optional[str] = None,
    bolum: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    if sinav_tipi:
        query["sinav_tipi"] = sinav_tipi
    if bolum:
        query["bolum"] = bolum
    
    dersler = await db.dersler.find(query, {"_id": 0}).sort("sira", 1).to_list(1000)
    return dersler

@api_router.post("/dersler", response_model=Ders)
async def create_ders(ders: DersCreate, current_user: dict = Depends(get_current_user)):
    new_ders = Ders(**ders.model_dump())
    await db.dersler.insert_one(new_ders.model_dump())
    return new_ders

@api_router.delete("/dersler/{ders_id}")
async def delete_ders(ders_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.dersler.delete_one({"id": ders_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Ders bulunamadı")
    # Also delete related topics
    await db.konular.delete_many({"ders_id": ders_id})
    return {"message": "Ders silindi"}

# ==================== KONU ROUTES ====================

@api_router.get("/konular", response_model=List[Konu])
async def get_konular(
    ders_id: Optional[str] = None,
    sinav_tipi: Optional[str] = None,
    bolum: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    if ders_id:
        query["ders_id"] = ders_id
    if sinav_tipi:
        query["sinav_tipi"] = sinav_tipi
    if bolum:
        query["bolum"] = bolum
    
    konular = await db.konular.find(query, {"_id": 0}).sort("sira", 1).to_list(10000)
    return konular

@api_router.post("/konular", response_model=Konu)
async def create_konu(konu: KonuCreate, current_user: dict = Depends(get_current_user)):
    new_konu = Konu(**konu.model_dump())
    await db.konular.insert_one(new_konu.model_dump())
    return new_konu

@api_router.delete("/konular/{konu_id}")
async def delete_konu(konu_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.konular.delete_one({"id": konu_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Konu bulunamadı")
    return {"message": "Konu silindi"}

@api_router.put("/konular/{konu_id}/reorder")
async def reorder_konu(konu_id: str, new_sira: int, current_user: dict = Depends(get_current_user)):
    # Update the topic's order
    result = await db.konular.update_one({"id": konu_id}, {"$set": {"sira": new_sira}})
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Konu bulunamadı")
    return {"message": "Konu sırası güncellendi"}

# ==================== ÖĞRENCI ROUTES ====================

@api_router.get("/ogrenciler", response_model=List[Ogrenci])
async def get_ogrenciler(
    bolum: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    if bolum:
        query["bolum"] = bolum
    
    ogrenciler = await db.ogrenciler.find(query, {"_id": 0}).to_list(1000)
    return ogrenciler

@api_router.get("/ogrenciler/{ogrenci_id}", response_model=Ogrenci)
async def get_ogrenci(ogrenci_id: str, current_user: dict = Depends(get_current_user)):
    ogrenci = await db.ogrenciler.find_one({"id": ogrenci_id}, {"_id": 0})
    if not ogrenci:
        raise HTTPException(status_code=404, detail="Öğrenci bulunamadı")
    return ogrenci

@api_router.post("/ogrenciler", response_model=Ogrenci)
async def create_ogrenci(ogrenci: OgrenciCreate, current_user: dict = Depends(get_current_user)):
    # Get TYT topics (same for all students)
    tyt_konular_db = await db.konular.find({"sinav_tipi": "TYT"}, {"_id": 0}).sort("sira", 1).to_list(10000)
    tyt_konular = [OgrenciKonu(konu_id=k["id"], konu_adi=k["ad"]) for k in tyt_konular_db]
    
    # Get AYT topics based on department
    ayt_konular_db = await db.konular.find(
        {"sinav_tipi": "AYT", "bolum": ogrenci.bolum},
        {"_id": 0}
    ).sort("sira", 1).to_list(10000)
    ayt_konular = [OgrenciKonu(konu_id=k["id"], konu_adi=k["ad"]) for k in ayt_konular_db]
    
    new_ogrenci = Ogrenci(
        **ogrenci.model_dump(),
        tyt_konular=tyt_konular,
        ayt_konular=ayt_konular
    )
    
    await db.ogrenciler.insert_one(new_ogrenci.model_dump())
    return new_ogrenci

@api_router.put("/ogrenciler/{ogrenci_id}", response_model=Ogrenci)
async def update_ogrenci(
    ogrenci_id: str,
    ogrenci_update: OgrenciUpdate,
    current_user: dict = Depends(get_current_user)
):
    ogrenci = await db.ogrenciler.find_one({"id": ogrenci_id}, {"_id": 0})
    if not ogrenci:
        raise HTTPException(status_code=404, detail="Öğrenci bulunamadı")
    
    update_data = {k: v for k, v in ogrenci_update.model_dump().items() if v is not None}
    
    if update_data:
        await db.ogrenciler.update_one({"id": ogrenci_id}, {"$set": update_data})
    
    updated_ogrenci = await db.ogrenciler.find_one({"id": ogrenci_id}, {"_id": 0})
    return updated_ogrenci

@api_router.delete("/ogrenciler/{ogrenci_id}")
async def delete_ogrenci(ogrenci_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.ogrenciler.delete_one({"id": ogrenci_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Öğrenci bulunamadı")
    return {"message": "Öğrenci silindi"}

# ==================== KONU İLERLEME ROUTES ====================

@api_router.put("/ogrenciler/{ogrenci_id}/tyt-konular/{konu_id}")
async def update_tyt_konu_ilerleme(
    ogrenci_id: str,
    konu_id: str,
    ilerleme: KonuIlerlemeUpdate,
    current_user: dict = Depends(get_current_user)
):
    ogrenci = await db.ogrenciler.find_one({"id": ogrenci_id})
    if not ogrenci:
        raise HTTPException(status_code=404, detail="Öğrenci bulunamadı")
    
    # Update the specific topic
    update_fields = {
        "tyt_konular.$.durum": ilerleme.durum,
        "tyt_konular.$.tamamlandi": ilerleme.tamamlandi,
        "tyt_konular.$.tamamlanma_tarihi": ilerleme.tamamlanma_tarihi
    }
    
    if ilerleme.notlar is not None:
        update_fields["tyt_konular.$.notlar"] = ilerleme.notlar
    
    await db.ogrenciler.update_one(
        {"id": ogrenci_id, "tyt_konular.konu_id": konu_id},
        {"$set": update_fields}
    )
    
    return {"message": "TYT konu ilerlemesi güncellendi"}

@api_router.put("/ogrenciler/{ogrenci_id}/ayt-konular/{konu_id}")
async def update_ayt_konu_ilerleme(
    ogrenci_id: str,
    konu_id: str,
    ilerleme: KonuIlerlemeUpdate,
    current_user: dict = Depends(get_current_user)
):
    ogrenci = await db.ogrenciler.find_one({"id": ogrenci_id})
    if not ogrenci:
        raise HTTPException(status_code=404, detail="Öğrenci bulunamadı")
    
    # Update the specific topic
    update_fields = {
        "ayt_konular.$.durum": ilerleme.durum,
        "ayt_konular.$.tamamlandi": ilerleme.tamamlandi,
        "ayt_konular.$.tamamlanma_tarihi": ilerleme.tamamlanma_tarihi
    }
    
    if ilerleme.notlar is not None:
        update_fields["ayt_konular.$.notlar"] = ilerleme.notlar
    
    await db.ogrenciler.update_one(
        {"id": ogrenci_id, "ayt_konular.konu_id": konu_id},
        {"$set": update_fields}
    )
            "ayt_konular.$.tamamlandi": ilerleme.tamamlandi,
            "ayt_konular.$.tamamlanma_tarihi": ilerleme.tamamlanma_tarihi
        }}
    )
    
    return {"message": "AYT konu ilerlemesi güncellendi"}

# ==================== GÖREV ROUTES ====================

@api_router.post("/ogrenciler/{ogrenci_id}/gorevler", response_model=Gorev)
async def create_gorev(
    ogrenci_id: str,
    gorev: GorevCreate,
    current_user: dict = Depends(get_current_user)
):
    ogrenci = await db.ogrenciler.find_one({"id": ogrenci_id})
    if not ogrenci:
        raise HTTPException(status_code=404, detail="Öğrenci bulunamadı")
    
    new_gorev = Gorev(**gorev.model_dump())
    await db.ogrenciler.update_one(
        {"id": ogrenci_id},
        {"$push": {"gorevler": new_gorev.model_dump()}}
    )
    
    return new_gorev

@api_router.put("/ogrenciler/{ogrenci_id}/gorevler/{gorev_id}")
async def update_gorev(
    ogrenci_id: str,
    gorev_id: str,
    gorev_update: GorevUpdate,
    current_user: dict = Depends(get_current_user)
):
    ogrenci = await db.ogrenciler.find_one({"id": ogrenci_id})
    if not ogrenci:
        raise HTTPException(status_code=404, detail="Öğrenci bulunamadı")
    
    update_fields = {
        "gorevler.$.tamamlandi": gorev_update.tamamlandi,
        "gorevler.$.tamamlanma_tarihi": gorev_update.tamamlanma_tarihi
    }
    
    # Tarih değişikliği varsa
    if gorev_update.tarih:
        update_fields["gorevler.$.tarih"] = gorev_update.tarih
    
    await db.ogrenciler.update_one(
        {"id": ogrenci_id, "gorevler.id": gorev_id},
        {"$set": update_fields}
    )
    
    return {"message": "Görev güncellendi"}

@api_router.delete("/ogrenciler/{ogrenci_id}/gorevler/{gorev_id}")
async def delete_gorev(
    ogrenci_id: str,
    gorev_id: str,
    current_user: dict = Depends(get_current_user)
):
    result = await db.ogrenciler.update_one(
        {"id": ogrenci_id},
        {"$pull": {"gorevler": {"id": gorev_id}}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Görev bulunamadı")
    
    return {"message": "Görev silindi"}

# ==================== DENEME SONUCU ROUTES ====================

@api_router.post("/ogrenciler/{ogrenci_id}/deneme-sonuclari", response_model=DenemeSonucu)
async def create_deneme_sonucu(
    ogrenci_id: str,
    sonuc: DenemeSonucuCreate,
    current_user: dict = Depends(get_current_user)
):
    ogrenci = await db.ogrenciler.find_one({"id": ogrenci_id})
    if not ogrenci:
        raise HTTPException(status_code=404, detail="Öğrenci bulunamadı")
    
    # Calculate net scores for each subject
    dersler_with_net = []
    for ders in sonuc.dersler:
        net = ders.dogru - (ders.yanlis * 0.25)
        ders_sonuc = DersDenemeSonucu(
            ders_adi=ders.ders_adi,
            soru_sayisi=ders.soru_sayisi,
            dogru=ders.dogru,
            yanlis=ders.yanlis,
            net=round(net, 2)
        )
        dersler_with_net.append(ders_sonuc)
    
    new_sonuc = DenemeSonucu(
        tarih=sonuc.tarih,
        sinav_tipi=sonuc.sinav_tipi,
        dersler=dersler_with_net,
        notlar=sonuc.notlar
    )
    
    await db.ogrenciler.update_one(
        {"id": ogrenci_id},
        {"$push": {"deneme_sonuclari": new_sonuc.model_dump()}}
    )
    
    return new_sonuc

@api_router.delete("/ogrenciler/{ogrenci_id}/deneme-sonuclari/{sonuc_id}")
async def delete_deneme_sonucu(
    ogrenci_id: str,
    sonuc_id: str,
    current_user: dict = Depends(get_current_user)
):
    result = await db.ogrenciler.update_one(
        {"id": ogrenci_id},
        {"$pull": {"deneme_sonuclari": {"id": sonuc_id}}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Deneme sonucu bulunamadı")
    
    return {"message": "Deneme sonucu silindi"}

# ==================== DASHBOARD ROUTES ====================

@api_router.get("/dashboard/stats", response_model=DashboardStats)
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    # Get all students
    ogrenciler = await db.ogrenciler.find({}, {"_id": 0}).to_list(1000)
    
    toplam_ogrenci = len(ogrenciler)
    
    # Calculate task statistics
    aktif_gorev = 0
    tamamlanan_gorev = 0
    total_net = 0
    total_exam_count = 0
    
    for ogrenci in ogrenciler:
        for gorev in ogrenci.get("gorevler", []):
            if gorev.get("tamamlandi"):
                tamamlanan_gorev += 1
            else:
                aktif_gorev += 1
        
        for sonuc in ogrenci.get("deneme_sonuclari", []):
            # Çoklu ders yapısı
            if "dersler" in sonuc:
                for ders in sonuc["dersler"]:
                    total_net += ders.get("net", 0)
                    total_exam_count += 1
            # Eski tek ders yapısı (geriye dönük uyumluluk)
            elif "net" in sonuc:
                total_net += sonuc.get("net", 0)
                total_exam_count += 1
    
    ortalama_net = total_net / total_exam_count if total_exam_count > 0 else 0
    
    return DashboardStats(
        toplam_ogrenci=toplam_ogrenci,
        aktif_gorev=aktif_gorev,
        tamamlanan_gorev=tamamlanan_gorev,
        ortalama_net=round(ortalama_net, 2)
    )

# ==================== TAKVİM ROUTES ====================

@api_router.get("/takvim")
async def get_takvim_notlari(
    baslangic: Optional[str] = None,
    bitis: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    if baslangic and bitis:
        query["tarih"] = {"$gte": baslangic, "$lte": bitis}
    
    notlar = await db.takvim_notlari.find(query, {"_id": 0}).to_list(1000)
    return notlar

@api_router.post("/takvim", response_model=TakvimNotu)
async def create_takvim_notu(
    not_data: TakvimNotuCreate,
    current_user: dict = Depends(get_current_user)
):
    new_not = TakvimNotu(**not_data.model_dump())
    await db.takvim_notlari.insert_one(new_not.model_dump())
    return new_not

@api_router.put("/takvim/{not_id}")
async def update_takvim_notu(
    not_id: str,
    not_data: TakvimNotuCreate,
    current_user: dict = Depends(get_current_user)
):
    result = await db.takvim_notlari.update_one(
        {"id": not_id},
        {"$set": not_data.model_dump()}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Not bulunamadı")
    return {"message": "Not güncellendi"}

@api_router.delete("/takvim/{not_id}")
async def delete_takvim_notu(
    not_id: str,
    current_user: dict = Depends(get_current_user)
):
    result = await db.takvim_notlari.delete_one({"id": not_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Not bulunamadı")
    return {"message": "Not silindi"}

# ==================== EXAM TEMPLATES ROUTE ====================

@api_router.get("/exam-templates/{sinav_tipi}")
async def get_exam_templates(
    sinav_tipi: str,
    bolum: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    """Sınav şablonunu döndürür - TYT/AYT için otomatik ders listesi"""
    query = {"sinav_tipi": sinav_tipi}
    if bolum:
        query["bolum"] = bolum
    else:
        # TYT için bolum None olmalı
        query["bolum"] = None
    
    dersler = await db.dersler.find(query, {"_id": 0}).sort("sira", 1).to_list(100)
    
    # Sadece ad ve soru_sayisi döndür
    template = [{"ad": d["ad"], "soru": d.get("soru_sayisi", 0)} for d in dersler]
    
    return template

# ==================== ÇALIŞMA KAYDI ROUTES ====================

@api_router.post("/ogrenciler/{ogrenci_id}/calisma-kayitlari", response_model=CalismaKaydi)
async def create_calisma_kaydi(
    ogrenci_id: str,
    kayit: CalismaKaydiCreate,
    current_user: dict = Depends(get_current_user)
):
    ogrenci = await db.ogrenciler.find_one({"id": ogrenci_id})
    if not ogrenci:
        raise HTTPException(status_code=404, detail="Öğrenci bulunamadı")
    
    new_kayit = CalismaKaydi(**kayit.model_dump())
    
    # Toplam çalışma saatini güncelle
    toplam_sure = ogrenci.get("toplam_calisma_saati", 0) + (kayit.sure_dakika / 60.0)
    
    await db.ogrenciler.update_one(
        {"id": ogrenci_id},
        {
            "$push": {"calisma_kayitlari": new_kayit.model_dump()},
            "$set": {"toplam_calisma_saati": round(toplam_sure, 2)}
        }
    )
    
    return new_kayit

@api_router.get("/ogrenciler/{ogrenci_id}/calisma-ozeti")
async def get_calisma_ozeti(
    ogrenci_id: str,
    gun_sayisi: int = 7,
    current_user: dict = Depends(get_current_user)
):
    """Son N günün çalışma özeti"""
    from datetime import datetime, timedelta
    
    ogrenci = await db.ogrenciler.find_one({"id": ogrenci_id}, {"_id": 0})
    if not ogrenci:
        raise HTTPException(status_code=404, detail="Öğrenci bulunamadı")
    
    today = datetime.now().date()
    start_date = today - timedelta(days=gun_sayisi - 1)
    
    # Son N gün içindeki çalışma kayıtları
    calisma_kayitlari = ogrenci.get("calisma_kayitlari", [])
    filtered_kayitlar = [
        k for k in calisma_kayitlari
        if datetime.fromisoformat(k["tarih"]).date() >= start_date
    ]
    
    toplam_sure = sum(k["sure_dakika"] for k in filtered_kayitlar)
    
    # Tamamlanan görevler
    gorevler = ogrenci.get("gorevler", [])
    tamamlanan = [
        g for g in gorevler
        if g.get("tamamlandi") and g.get("tamamlanma_tarihi") and
        datetime.fromisoformat(g["tamamlanma_tarihi"]).date() >= start_date
    ]
    
    # Denemeler
    denemeler = ogrenci.get("deneme_sonuclari", [])
    son_denemeler = [
        d for d in denemeler
        if datetime.fromisoformat(d["tarih"]).date() >= start_date
    ]
    
    # Ortalama net hesapla
    total_net = 0
    ders_sayisi = 0
    for deneme in son_denemeler:
        if "dersler" in deneme:
            for ders in deneme["dersler"]:
                total_net += ders.get("net", 0)
                ders_sayisi += 1
    
    ortalama_net = round(total_net / ders_sayisi, 2) if ders_sayisi > 0 else 0
    
    return {
        "gun_sayisi": gun_sayisi,
        "toplam_calisma_dakika": toplam_sure,
        "tamamlanan_gorev": len(tamamlanan),
        "deneme_sayisi": len(son_denemeler),
        "ortalama_net": ortalama_net
    }

# ==================== HEDEF ROUTES ====================

@api_router.post("/ogrenciler/{ogrenci_id}/hedefler", response_model=Hedef)
async def create_hedef(
    ogrenci_id: str,
    hedef: HedefCreate,
    current_user: dict = Depends(get_current_user)
):
    ogrenci = await db.ogrenciler.find_one({"id": ogrenci_id})
    if not ogrenci:
        raise HTTPException(status_code=404, detail="Öğrenci bulunamadı")
    
    new_hedef = Hedef(**hedef.model_dump())
    await db.ogrenciler.update_one(
        {"id": ogrenci_id},
        {"$push": {"hedefler": new_hedef.model_dump()}}
    )
    
    return new_hedef

# ==================== ROOT ROUTE ====================

@api_router.get("/")
async def root():
    return {"message": "TYT/AYT Öğrenci Takip Sistemi API"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()