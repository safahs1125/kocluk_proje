from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime
import uuid

# Auth Models
class LoginRequest(BaseModel):
    username: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    hashed_password: str
    ad_soyad: str
    rol: str = "coach"  # coach or admin

# Ders (Subject) Models
class Ders(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    ad: str
    bolum: Optional[str] = None  # Sayısal, Eşit Ağırlık, Sözel or None for TYT
    sinav_tipi: str  # TYT or AYT
    sira: int = 0
    soru_sayisi: int = 0  # Sınav soru sayısı

class DersCreate(BaseModel):
    ad: str
    bolum: Optional[str] = None
    sinav_tipi: str
    sira: int = 0
    soru_sayisi: int = 0

# Konu (Topic) Models
class Konu(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    ders_id: str
    ad: str
    bolum: Optional[str] = None
    sinav_tipi: str
    sira: int = 0

class KonuCreate(BaseModel):
    ders_id: str
    ad: str
    bolum: Optional[str] = None
    sinav_tipi: str
    sira: int = 0

# Görev (Task) Models
class Gorev(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tarih: str
    aciklama: str
    sure_dakika: int = 0  # Tahmini süre (dakika)
    tamamlandi: bool = False
    tamamlanma_tarihi: Optional[str] = None

class GorevCreate(BaseModel):
    tarih: str
    aciklama: str
    sure_dakika: int = 0

class GorevUpdate(BaseModel):
    tamamlandi: bool
    tamamlanma_tarihi: Optional[str] = None
    tarih: Optional[str] = None  # Sürükle-bırak için

# Deneme Sonucu (Exam Result) Models - Tek Ders
class DersDenemeSonucu(BaseModel):
    ders_adi: str
    soru_sayisi: int
    dogru: int
    yanlis: int
    net: float = 0.0

class DersDenemeSonucuCreate(BaseModel):
    ders_adi: str
    soru_sayisi: int
    dogru: int
    yanlis: int

class DenemeSonucu(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tarih: str
    sinav_tipi: str  # TYT or AYT
    dersler: List[DersDenemeSonucu]  # Çoklu ders
    notlar: Optional[str] = None

class DenemeSonucuCreate(BaseModel):
    tarih: str
    sinav_tipi: str
    dersler: List[DersDenemeSonucuCreate]
    notlar: Optional[str] = None

# Öğrenci Konu İlerlemesi
class OgrenciKonu(BaseModel):
    konu_id: str
    konu_adi: str
    durum: str = "baslanmadi"  # baslanmadi, devam_ediyor, tamamlandi
    tamamlandi: bool = False
    tamamlanma_tarihi: Optional[str] = None
    notlar: Optional[str] = None  # Konu notu

class KonuIlerlemeUpdate(BaseModel):
    konu_id: str
    durum: str  # baslanmadi, devam_ediyor, tamamlandi
    tamamlandi: bool
    tamamlanma_tarihi: Optional[str] = None
    notlar: Optional[str] = None

# Çalışma Süresi
class CalismaKaydi(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tarih: str
    sure_dakika: int
    aciklama: Optional[str] = None

class CalismaKaydiCreate(BaseModel):
    tarih: str
    sure_dakika: int
    aciklama: Optional[str] = None

# Hedef
class Hedef(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tip: str  # konu, net, sure
    baslik: str
    hedef_deger: float
    gerceklesen_deger: float = 0
    baslangic_tarihi: str
    bitis_tarihi: str
    aktif: bool = True

class HedefCreate(BaseModel):
    tip: str
    baslik: str
    hedef_deger: float
    baslangic_tarihi: str
    bitis_tarihi: str

# Öğrenci (Student) Models
class Ogrenci(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    ad_soyad: str
    bolum: str  # Sayısal, Eşit Ağırlık, Sözel
    telefon: Optional[str] = None
    email: Optional[str] = None
    kayit_tarihi: str = Field(default_factory=lambda: datetime.now().isoformat())
    tyt_konular: List[OgrenciKonu] = []
    ayt_konular: List[OgrenciKonu] = []
    gorevler: List[Gorev] = []
    deneme_sonuclari: List[DenemeSonucu] = []
    calisma_kayitlari: List[CalismaKaydi] = []  # YENİ
    hedefler: List[Hedef] = []  # YENİ
    toplam_calisma_saati: float = 0
    guclu_yonler: List[str] = []
    zayif_yonler: List[str] = []
    motivasyon_mesaji: str = ""
    koc_notlari: str = ""  # YENİ - Koç yorumları

class OgrenciCreate(BaseModel):
    ad_soyad: str
    bolum: str
    telefon: Optional[str] = None
    email: Optional[str] = None

class OgrenciUpdate(BaseModel):
    ad_soyad: Optional[str] = None
    bolum: Optional[str] = None
    telefon: Optional[str] = None
    email: Optional[str] = None
    toplam_calisma_saati: Optional[float] = None
    guclu_yonler: Optional[List[str]] = None
    zayif_yonler: Optional[List[str]] = None
    motivasyon_mesaji: Optional[str] = None
    koc_notlari: Optional[str] = None  # YENİ

# Konu İlerleme Güncelleme
class KonuIlerlemeUpdate(BaseModel):
    konu_id: str
    tamamlandi: bool
    tamamlanma_tarihi: Optional[str] = None

# Dashboard Stats
class DashboardStats(BaseModel):
    toplam_ogrenci: int
    aktif_gorev: int
    tamamlanan_gorev: int
    ortalama_net: float

# Şifre Değiştirme
class PasswordChange(BaseModel):
    old_password: str
    new_password: str

# Takvim Notu
class TakvimNotu(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    tarih: str
    tip: str  # "not" veya "gorusme"
    ogrenci_id: Optional[str] = None
    baslik: str
    aciklama: Optional[str] = None
    renk: str = "blue"  # Takvimde görsel ayrım için

class TakvimNotuCreate(BaseModel):
    tarih: str
    tip: str
    ogrenci_id: Optional[str] = None
    baslik: str
    aciklama: Optional[str] = None
    renk: str = "blue"
