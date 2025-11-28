import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ogrenciAPI, gorevAPI, denemeSonucuAPI, dersAPI, konuAPI, calismaAPI, examTemplateAPI } from '../services/api';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Progress } from '../components/ui/progress';
import { Badge } from '../components/ui/badge';
import { Checkbox } from '../components/ui/checkbox';
import { Input } from '../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { ArrowLeft, Plus, FileText, Trash2, Sparkles, Clock, Target, TrendingUp } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import jsPDF from 'jspdf';
import AIAnalysis from '../components/AIAnalysis';

const StudentDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [ogrenci, setOgrenci] = useState(null);
  const [dersler, setDersler] = useState([]);
  const [konularByDers, setKonularByDers] = useState({});
  const [son7GunOzeti, setSon7GunOzeti] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showGorevForm, setShowGorevForm] = useState(false);
  const [showSonucForm, setShowSonucForm] = useState(false);
  const [showCalismaForm, setShowCalismaForm] = useState(false);
  const [gorevForm, setGorevForm] = useState({ tarih: '', aciklama: '', sure_dakika: 0 });
  const [calismaForm, setCalismaForm] = useState({ tarih: new Date().toISOString().split('T')[0], sure_dakika: 0, aciklama: '' });
  const [sonucForm, setSonucForm] = useState({
    tarih: '',
    sinav_tipi: 'TYT',
    dersler: [],
    notlar: ''
  });

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const [ogrenciRes, derslerRes, ozetRes] = await Promise.all([
        ogrenciAPI.getById(id),
        dersAPI.getAll(),
        calismaAPI.getOzet(id, 7)
      ]);
      
      setOgrenci(ogrenciRes.data);
      setDersler(derslerRes.data);
      setSon7GunOzeti(ozetRes.data);
      
      // Group konular by ders
      const grouped = {};
      for (const ders of derslerRes.data) {
        const konularRes = await konuAPI.getAll({ ders_id: ders.id });
        grouped[ders.id] = konularRes.data.sort((a, b) => a.sira - b.sira);
      }
      setKonularByDers(grouped);
    } catch (error) {
      console.error('Veri yükleme hatası:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchOgrenci = async () => {
    try {
      const response = await ogrenciAPI.getById(id);
      setOgrenci(response.data);
    } catch (error) {
      console.error('Öğrenci yüklenirken hata:', error);
    }
  };

  const handleKonuToggle = async (konuId, isTyt, currentStatus, currentDurum) => {
    try {
      // Otomatik durum belirleme
      let yeniDurum = currentDurum;
      if (!currentStatus && currentDurum === 'baslanmadi') {
        yeniDurum = 'devam_ediyor';
      } else if (currentStatus) {
        yeniDurum = 'tamamlandi';
      }

      const data = {
        konu_id: konuId,
        durum: yeniDurum,
        tamamlandi: !currentStatus,
        tamamlanma_tarihi: !currentStatus ? new Date().toISOString().split('T')[0] : null
      };

      if (isTyt) {
        await ogrenciAPI.updateTytKonu(id, konuId, data);
      } else {
        await ogrenciAPI.updateAytKonu(id, konuId, data);
      }

      fetchData();
    } catch (error) {
      console.error('Konu güncellenirken hata:', error);
    }
  };

  const handleKonuDurumDegistir = async (konuId, isTyt, yeniDurum) => {
    try {
      const tamamlandi = yeniDurum === 'tamamlandi';
      const data = {
        konu_id: konuId,
        durum: yeniDurum,
        tamamlandi: tamamlandi,
        tamamlanma_tarihi: tamamlandi ? new Date().toISOString().split('T')[0] : null
      };

      if (isTyt) {
        await ogrenciAPI.updateTytKonu(id, konuId, data);
      } else {
        await ogrenciAPI.updateAytKonu(id, konuId, data);
      }

      fetchData();
    } catch (error) {
      console.error('Konu durumu güncellenirken hata:', error);
    }
  };

  const handleAddCalisma = async (e) => {
    e.preventDefault();
    try {
      await calismaAPI.create(id, calismaForm);
      setCalismaForm({ tarih: new Date().toISOString().split('T')[0], sure_dakika: 0, aciklama: '' });
      setShowCalismaForm(false);
      fetchData();
    } catch (error) {
      console.error('Çalışma kaydı eklenirken hata:', error);
    }
  };

  const handleAddGorev = async (e) => {
    e.preventDefault();
    try {
      await gorevAPI.create(id, gorevForm);
      setGorevForm({ tarih: '', aciklama: '', sure_dakika: 0 });
      setShowGorevForm(false);
      fetchData();
    } catch (error) {
      console.error('Görev eklenirken hata:', error);
    }
  };

  const handleToggleGorev = async (gorevId, currentStatus) => {
    try {
      await gorevAPI.update(id, gorevId, {
        tamamlandi: !currentStatus,
        tamamlanma_tarihi: !currentStatus ? new Date().toISOString().split('T')[0] : null
      });
      fetchOgrenci();
    } catch (error) {
      console.error('Görev güncellenirken hata:', error);
    }
  };

  const handleDeleteGorev = async (gorevId) => {
    if (window.confirm('Bu görevi silmek istediğinize emin misiniz?')) {
      try {
        await gorevAPI.delete(id, gorevId);
        fetchOgrenci();
      } catch (error) {
        console.error('Görev silinirken hata:', error);
      }
    }
  };

  const handleAddSonuc = async (e) => {
    e.preventDefault();
    try {
      await denemeSonucuAPI.create(id, sonucForm);
      setSonucForm({
        tarih: '',
        sinav_tipi: 'TYT',
        ders_adi: '',
        dogru: 0,
        yanlis: 0,
        notlar: ''
      });
      setShowSonucForm(false);
      fetchOgrenci();
    } catch (error) {
      console.error('Deneme sonucu eklenirken hata:', error);
    }
  };

  const handleDeleteSonuc = async (sonucId) => {
    if (window.confirm('Bu deneme sonucunu silmek istediğinize emin misiniz?')) {
      try {
        await denemeSonucuAPI.delete(id, sonucId);
        fetchOgrenci();
      } catch (error) {
        console.error('Deneme sonucu silinirken hata:', error);
      }
    }
  };

  const generatePDF = () => {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(20);
    doc.text('Öğrenci Özet Raporu', 105, 20, { align: 'center' });
    
    // Student Info
    doc.setFontSize(12);
    doc.text(`Ad Soyad: ${ogrenci.ad_soyad}`, 20, 40);
    doc.text(`Bölüm: ${ogrenci.bolum}`, 20, 50);
    
    // Progress
    const totalTopics = ogrenci.tyt_konular.length + ogrenci.ayt_konular.length;
    const completedTopics = [...ogrenci.tyt_konular, ...ogrenci.ayt_konular].filter(k => k.tamamlandi).length;
    const progress = Math.round((completedTopics / totalTopics) * 100);
    
    doc.text(`İlerleme: %${progress}`, 20, 60);
    doc.text(`Tamamlanan Konu: ${completedTopics} / ${totalTopics}`, 20, 70);
    
    // Average Net
    if (ogrenci.deneme_sonuclari.length > 0) {
      const avgNet = (ogrenci.deneme_sonuclari.reduce((sum, s) => sum + s.net, 0) / ogrenci.deneme_sonuclari.length).toFixed(2);
      doc.text(`Ortalama Net: ${avgNet}`, 20, 80);
    }
    
    // Strengths & Weaknesses
    doc.setFontSize(14);
    doc.text('Güçlü Yönler:', 20, 100);
    doc.setFontSize(11);
    (ogrenci.guclu_yonler || []).forEach((guclu, idx) => {
      doc.text(`• ${guclu}`, 25, 110 + (idx * 8));
    });
    
    doc.setFontSize(14);
    doc.text('Zayıf Yönler:', 20, 140);
    doc.setFontSize(11);
    (ogrenci.zayif_yonler || []).forEach((zayif, idx) => {
      doc.text(`• ${zayif}`, 25, 150 + (idx * 8));
    });
    
    // Motivation Message
    if (ogrenci.motivasyon_mesaji) {
      doc.setFontSize(14);
      doc.text('Motivasyon Mesajı:', 20, 180);
      doc.setFontSize(11);
      doc.text(ogrenci.motivasyon_mesaji, 20, 190, { maxWidth: 170 });
    }
    
    doc.save(`${ogrenci.ad_soyad}_rapor.pdf`);
  };

  const getChartData = () => {
    if (!ogrenci || !ogrenci.deneme_sonuclari) return [];
    
    // Group by date and exam type - YENİ YAPI
    const dataMap = {};
    ogrenci.deneme_sonuclari.forEach(sonuc => {
      const key = `${sonuc.tarih}-${sonuc.sinav_tipi}`;
      if (!dataMap[key]) {
        dataMap[key] = {
          tarih: sonuc.tarih,
          tip: sonuc.sinav_tipi,
          toplam_net: 0,
          ders_sayisi: 0
        };
      }
      
      // Yeni yapı: dersler array'i var
      if (sonuc.dersler && Array.isArray(sonuc.dersler)) {
        sonuc.dersler.forEach(ders => {
          dataMap[key].toplam_net += ders.net || 0;
          dataMap[key].ders_sayisi += 1;
        });
      }
      // Geriye dönük uyumluluk: eski yapı
      else if (sonuc.net !== undefined) {
        dataMap[key].toplam_net += sonuc.net;
        dataMap[key].ders_sayisi += 1;
      }
    });
    
    return Object.values(dataMap)
      .filter(d => d.ders_sayisi > 0)
      .map(d => ({
        tarih: d.tarih,
        tip: d.tip,
        ortalama_net: (d.toplam_net / d.ders_sayisi).toFixed(2)
      }))
      .sort((a, b) => new Date(a.tarih) - new Date(b.tarih));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (!ogrenci) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Öğrenci bulunamadı</p>
          <Button onClick={() => navigate('/dashboard')} className="mt-4">
            Dashboard'a Dön
          </Button>
        </div>
      </div>
    );
  }

  const totalTopics = ogrenci.tyt_konular.length + ogrenci.ayt_konular.length;
  const completedTopics = [...ogrenci.tyt_konular, ...ogrenci.ayt_konular].filter(k => k.tamamlandi).length;
  const progress = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <Button 
          variant="ghost" 
          onClick={() => navigate('/dashboard')}
          className="mb-4"
          data-testid="back-to-dashboard-button"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Dashboard'a Dön
        </Button>

        {/* Student Header */}
        <Card className="mb-6 shadow-2xl border-2 border-purple-200">
          <CardHeader className="bg-gradient-to-r from-purple-500 to-pink-500 text-white">
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="text-3xl flex items-center gap-2">
                  {ogrenci.ad_soyad}
                  <Sparkles className="w-6 h-6" />
                </CardTitle>
                <CardDescription className="mt-2 text-purple-100">
                  <div className="flex gap-4 text-sm">
                    <span>📧 {ogrenci.email || 'Email yok'}</span>
                    <span>📞 {ogrenci.telefon || 'Telefon yok'}</span>
                  </div>
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Badge className="text-base px-4 py-2 bg-white text-purple-600">{ogrenci.bolum}</Badge>
                <Button onClick={generatePDF} className="bg-white text-purple-600 hover:bg-purple-50" data-testid="generate-pdf-button">
                  <FileText className="w-4 h-4 mr-2" />
                  PDF İndir
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <div className="grid grid-cols-4 gap-4">
              <div className="bg-gradient-to-br from-blue-50 to-cyan-50 p-4 rounded-lg border-2 border-blue-200">
                <p className="text-sm text-gray-600 mb-2">Konu İlerlemesi</p>
                <div className="relative h-4 bg-gray-200 rounded-full overflow-hidden mb-2">
                  <div 
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-bold text-blue-600">{progress}%</span>
                  <span className="text-xs text-gray-500">{completedTopics} / {totalTopics}</span>
                </div>
              </div>
              <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-4 rounded-lg border-2 border-purple-200">
                <p className="text-sm text-gray-600">Çalışma Saati</p>
                <p className="text-3xl font-bold text-purple-600">{ogrenci.toplam_calisma_saati || 0}</p>
              </div>
              <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-4 rounded-lg border-2 border-green-200">
                <p className="text-sm text-gray-600">Aktif Görev</p>
                <p className="text-3xl font-bold text-green-600">
                  {ogrenci.gorevler?.filter(g => !g.tamamlandi).length || 0}
                </p>
              </div>
              <div className="bg-gradient-to-br from-orange-50 to-red-50 p-4 rounded-lg border-2 border-orange-200">
                <p className="text-sm text-gray-600">Deneme Sayısı</p>
                <p className="text-3xl font-bold text-orange-600">
                  {ogrenci.deneme_sonuclari?.length || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Son 7 Gün Özeti Widget */}
        {son7GunOzeti && (
          <Card className="mb-6 shadow-xl border-2 border-indigo-200">
            <CardHeader className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white">
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-6 h-6" />
                Son 7 Gün Özeti
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-gradient-to-br from-blue-50 to-cyan-50 p-4 rounded-lg border-2 border-blue-200 text-center">
                  <Clock className="w-8 h-8 mx-auto mb-2 text-blue-600" />
                  <p className="text-sm text-gray-600">Toplam Çalışma</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {Math.floor(son7GunOzeti.toplam_calisma_dakika / 60)}s {son7GunOzeti.toplam_calisma_dakika % 60}dk
                  </p>
                </div>
                
                <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-4 rounded-lg border-2 border-green-200 text-center">
                  <Target className="w-8 h-8 mx-auto mb-2 text-green-600" />
                  <p className="text-sm text-gray-600">Tamamlanan Görev</p>
                  <p className="text-2xl font-bold text-green-600">{son7GunOzeti.tamamlanan_gorev}</p>
                </div>
                
                <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-4 rounded-lg border-2 border-purple-200 text-center">
                  <FileText className="w-8 h-8 mx-auto mb-2 text-purple-600" />
                  <p className="text-sm text-gray-600">Deneme Sayısı</p>
                  <p className="text-2xl font-bold text-purple-600">{son7GunOzeti.deneme_sayisi}</p>
                </div>
                
                <div className="bg-gradient-to-br from-orange-50 to-red-50 p-4 rounded-lg border-2 border-orange-200 text-center">
                  <TrendingUp className="w-8 h-8 mx-auto mb-2 text-orange-600" />
                  <p className="text-sm text-gray-600">Ortalama Net</p>
                  <p className="text-2xl font-bold text-orange-600">{son7GunOzeti.ortalama_net}</p>
                </div>
              </div>
              
              {/* Çalışma Kaydı Ekleme Butonu */}
              <div className="mt-4 pt-4 border-t">
                <Button 
                  onClick={() => setShowCalismaForm(!showCalismaForm)}
                  className="w-full bg-gradient-to-r from-indigo-600 to-purple-600"
                  data-testid="add-study-session-button"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Çalışma Kaydı Ekle
                </Button>
                
                {showCalismaForm && (
                  <form onSubmit={handleAddCalisma} className="mt-4 p-4 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-sm font-medium">Tarih</label>
                        <Input
                          type="date"
                          value={calismaForm.tarih}
                          onChange={(e) => setCalismaForm({...calismaForm, tarih: e.target.value})}
                          className="mt-1"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Süre (dakika)</label>
                        <Input
                          type="number"
                          value={calismaForm.sure_dakika}
                          onChange={(e) => setCalismaForm({...calismaForm, sure_dakika: parseInt(e.target.value)})}
                          className="mt-1"
                          min="0"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Açıklama (Opsiyonel)</label>
                      <Input
                        value={calismaForm.aciklama}
                        onChange={(e) => setCalismaForm({...calismaForm, aciklama: e.target.value})}
                        className="mt-1"
                        placeholder="Ne çalıştığını yazabilirsin..."
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button type="submit" className="flex-1 bg-indigo-600">Kaydet</Button>
                      <Button type="button" variant="outline" onClick={() => setShowCalismaForm(false)}>
                        İptal
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tabs */}
        <Tabs defaultValue="konular" className="space-y-4">
          <TabsList className="bg-white shadow-lg border-2">
            <TabsTrigger value="konular" data-testid="tab-topics" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-purple-500 data-[state=active]:text-white">
              Konular
            </TabsTrigger>
            <TabsTrigger value="gorevler" data-testid="tab-tasks" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-green-500 data-[state=active]:to-emerald-500 data-[state=active]:text-white">
              Görevler
            </TabsTrigger>
            <TabsTrigger value="denemeler" data-testid="tab-exams" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-orange-500 data-[state=active]:to-red-500 data-[state=active]:text-white">
              Deneme Sonuçları
            </TabsTrigger>
            <TabsTrigger value="grafikler" data-testid="tab-charts" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-500 data-[state=active]:to-purple-500 data-[state=active]:text-white">
              Grafikler
            </TabsTrigger>
            <TabsTrigger value="ai-analiz" data-testid="tab-ai" className="data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500 data-[state=active]:to-pink-500 data-[state=active]:text-white">
              <Sparkles className="w-4 h-4 mr-1" />
              AI Analiz
            </TabsTrigger>
          </TabsList>

          {/* Konular Tab */}
          <TabsContent value="konular">
            <div className="space-y-6">
              {/* TYT Dersleri */}
              {dersler
                .filter(ders => ders.sinav_tipi === 'TYT')
                .sort((a, b) => a.sira - b.sira)
                .map((ders) => {
                  const dersKonulari = konularByDers[ders.id] || [];
                  const ogrenciKonulari = ogrenci.tyt_konular.filter(ok => 
                    dersKonulari.some(dk => dk.id === ok.konu_id)
                  );
                  const completedCount = ogrenciKonulari.filter(k => k.tamamlandi).length;
                  const totalCount = ogrenciKonulari.length;
                  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

                  return (
                    <Card key={ders.id} className="shadow-lg border-2 border-blue-200">
                      <CardHeader className="bg-gradient-to-r from-blue-500 to-cyan-500 text-white">
                        <div className="flex justify-between items-center">
                          <div>
                            <CardTitle className="text-xl flex items-center gap-2">
                              📚 {ders.ad}
                              <Badge className="bg-white text-blue-600 ml-2">TYT</Badge>
                            </CardTitle>
                            <CardDescription className="text-blue-100 mt-1">
                              {completedCount} / {totalCount} konu tamamlandı
                            </CardDescription>
                          </div>
                          <div className="text-right">
                            <div className="text-3xl font-bold">{progressPercent}%</div>
                            <div className="text-xs text-blue-100">İlerleme</div>
                          </div>
                        </div>
                        <div className="mt-3 h-2 bg-blue-200 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-white rounded-full transition-all"
                            style={{ width: `${progressPercent}%` }}
                          />
                        </div>
                      </CardHeader>
                      <CardContent className="p-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {dersKonulari.map((konu) => {
                            const ogrenciKonu = ogrenciKonulari.find(ok => ok.konu_id === konu.id);
                            if (!ogrenciKonu) return null;

                            return (
                              <div
                                key={konu.id}
                                className="flex items-center gap-3 p-3 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-lg border border-blue-200 hover:shadow-md transition-all"
                                data-testid={`tyt-topic-${konu.id}`}
                              >
                                <Checkbox
                                  checked={ogrenciKonu.tamamlandi}
                                  onCheckedChange={() => handleKonuToggle(konu.id, true, ogrenciKonu.tamamlandi, ogrenciKonu.durum || 'baslanmadi')}
                                  className="border-2 border-blue-400"
                                />
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-1">
                                    <span className={`font-medium ${ogrenciKonu.tamamlandi ? 'line-through text-gray-400' : 'text-gray-800'}`}>
                                      {konu.ad}
                                    </span>
                                    <Select 
                                      value={ogrenciKonu.durum || 'baslanmadi'}
                                      onValueChange={(value) => handleKonuDurumDegistir(konu.id, true, value)}
                                    >
                                      <SelectTrigger className={`w-[140px] h-7 text-xs font-semibold ${
                                        ogrenciKonu.durum === 'tamamlandi' ? 'bg-green-600 text-white border-green-700' :
                                        ogrenciKonu.durum === 'devam_ediyor' ? 'bg-yellow-600 text-white border-yellow-700' :
                                        'bg-gray-400 text-white border-gray-500'
                                      }`}>
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="baslanmadi">○ Başlanmadı</SelectItem>
                                        <SelectItem value="devam_ediyor">⟳ Devam Ediyor</SelectItem>
                                        <SelectItem value="tamamlandi">✓ Tamamlandı</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  {ogrenciKonu.tamamlanma_tarihi && (
                                    <div className="text-xs text-green-600 flex items-center gap-1">
                                      ✅ {ogrenciKonu.tamamlanma_tarihi}
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        {dersKonulari.length === 0 && (
                          <div className="text-center py-8 text-gray-400">
                            Bu ders için henüz konu eklenmemiş
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}

              {/* AYT Dersleri - Sadece öğrencinin bölümüne ait */}
              {dersler
                .filter(ders => ders.sinav_tipi === 'AYT' && ders.bolum === ogrenci.bolum)
                .sort((a, b) => a.sira - b.sira)
                .map((ders) => {
                  const dersKonulari = konularByDers[ders.id] || [];
                  const ogrenciKonulari = ogrenci.ayt_konular.filter(ok => 
                    dersKonulari.some(dk => dk.id === ok.konu_id)
                  );
                  const completedCount = ogrenciKonulari.filter(k => k.tamamlandi).length;
                  const totalCount = ogrenciKonulari.length;
                  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

                  // Bölüme göre renk seçimi
                  const getBolumGradient = () => {
                    switch(ogrenci.bolum) {
                      case 'Sayısal': return 'from-blue-600 to-indigo-600';
                      case 'Eşit Ağırlık': return 'from-purple-600 to-pink-600';
                      case 'Sözel': return 'from-green-600 to-emerald-600';
                      default: return 'from-gray-600 to-gray-700';
                    }
                  };

                  const getBolumBg = () => {
                    switch(ogrenci.bolum) {
                      case 'Sayısal': return 'from-blue-50 to-indigo-50';
                      case 'Eşit Ağırlık': return 'from-purple-50 to-pink-50';
                      case 'Sözel': return 'from-green-50 to-emerald-50';
                      default: return 'from-gray-50 to-gray-100';
                    }
                  };

                  const getBolumBorder = () => {
                    switch(ogrenci.bolum) {
                      case 'Sayısal': return 'border-blue-200';
                      case 'Eşit Ağırlık': return 'border-purple-200';
                      case 'Sözel': return 'border-green-200';
                      default: return 'border-gray-200';
                    }
                  };

                  return (
                    <Card key={ders.id} className={`shadow-lg border-2 ${getBolumBorder()}`}>
                      <CardHeader className={`bg-gradient-to-r ${getBolumGradient()} text-white`}>
                        <div className="flex justify-between items-center">
                          <div>
                            <CardTitle className="text-xl flex items-center gap-2">
                              📖 {ders.ad}
                              <Badge className="bg-white text-purple-600 ml-2">AYT - {ogrenci.bolum}</Badge>
                            </CardTitle>
                            <CardDescription className="text-white opacity-90 mt-1">
                              {completedCount} / {totalCount} konu tamamlandı
                            </CardDescription>
                          </div>
                          <div className="text-right">
                            <div className="text-3xl font-bold">{progressPercent}%</div>
                            <div className="text-xs opacity-90">İlerleme</div>
                          </div>
                        </div>
                        <div className="mt-3 h-2 bg-white bg-opacity-30 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-white rounded-full transition-all"
                            style={{ width: `${progressPercent}%` }}
                          />
                        </div>
                      </CardHeader>
                      <CardContent className="p-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {dersKonulari.map((konu) => {
                            const ogrenciKonu = ogrenciKonulari.find(ok => ok.konu_id === konu.id);
                            if (!ogrenciKonu) return null;

                            return (
                              <div
                                key={konu.id}
                                className={`flex items-center gap-3 p-3 bg-gradient-to-r ${getBolumBg()} rounded-lg border ${getBolumBorder()} hover:shadow-md transition-all`}
                                data-testid={`ayt-topic-${konu.id}`}
                              >
                                <Checkbox
                                  checked={ogrenciKonu.tamamlandi}
                                  onCheckedChange={() => handleKonuToggle(konu.id, false, ogrenciKonu.tamamlandi, ogrenciKonu.durum || 'baslanmadi')}
                                  className="border-2"
                                />
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-1">
                                    <span className={`font-medium ${ogrenciKonu.tamamlandi ? 'line-through text-gray-400' : 'text-gray-800'}`}>
                                      {konu.ad}
                                    </span>
                                    <Select 
                                      value={ogrenciKonu.durum || 'baslanmadi'}
                                      onValueChange={(value) => handleKonuDurumDegistir(konu.id, false, value)}
                                    >
                                      <SelectTrigger className={`w-[140px] h-7 text-xs font-semibold ${
                                        ogrenciKonu.durum === 'tamamlandi' ? 'bg-green-600 text-white border-green-700' :
                                        ogrenciKonu.durum === 'devam_ediyor' ? 'bg-yellow-600 text-white border-yellow-700' :
                                        'bg-gray-400 text-white border-gray-500'
                                      }`}>
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="baslanmadi">○ Başlanmadı</SelectItem>
                                        <SelectItem value="devam_ediyor">⟳ Devam Ediyor</SelectItem>
                                        <SelectItem value="tamamlandi">✓ Tamamlandı</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  {ogrenciKonu.tamamlanma_tarihi && (
                                    <div className="text-xs text-green-600 flex items-center gap-1">
                                      ✅ {ogrenciKonu.tamamlanma_tarihi}
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        {dersKonulari.length === 0 && (
                          <div className="text-center py-8 text-gray-400">
                            Bu ders için henüz konu eklenmemiş
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
            </div>
          </TabsContent>

          {/* Görevler Tab */}
          <TabsContent value="gorevler">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle className="flex items-center gap-3">
                      Görevler
                      {ogrenci.gorevler && ogrenci.gorevler.length > 0 && (
                        <Badge className="bg-gradient-to-r from-purple-600 to-pink-600 text-white text-base px-4 py-1">
                          <Clock className="w-4 h-4 mr-2" />
                          Toplam: {ogrenci.gorevler.reduce((sum, g) => sum + (g.sure_dakika || 0), 0)} dk
                        </Badge>
                      )}
                    </CardTitle>
                    <CardDescription>
                      Öğrenciye atanan günlük/haftalık görevler
                    </CardDescription>
                  </div>
                  <Button onClick={() => setShowGorevForm(!showGorevForm)} data-testid="add-task-button">
                    <Plus className="w-4 h-4 mr-2" />
                    Yeni Görev
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {showGorevForm && (
                  <form onSubmit={handleAddGorev} className="border rounded-lg p-4 bg-gradient-to-r from-green-50 to-emerald-50 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-sm font-medium">Tarih *</label>
                        <input
                          type="date"
                          value={gorevForm.tarih}
                          onChange={(e) => setGorevForm({...gorevForm, tarih: e.target.value})}
                          className="w-full mt-1 px-3 py-2 border rounded-md"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Süre (dakika) *</label>
                        <input
                          type="number"
                          value={gorevForm.sure_dakika}
                          onChange={(e) => setGorevForm({...gorevForm, sure_dakika: parseInt(e.target.value) || 0})}
                          className="w-full mt-1 px-3 py-2 border rounded-md"
                          min="0"
                          placeholder="60"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Açıklama *</label>
                      <textarea
                        value={gorevForm.aciklama}
                        onChange={(e) => setGorevForm({...gorevForm, aciklama: e.target.value})}
                        className="w-full mt-1 px-3 py-2 border rounded-md"
                        rows="3"
                        placeholder="Matematik test çöz..."
                        required
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button type="submit" size="sm" className="bg-green-600">Kaydet</Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => setShowGorevForm(false)}>
                        İptal
                      </Button>
                    </div>
                  </form>
                )}

                <div className="space-y-2">
                  {ogrenci.gorevler && ogrenci.gorevler.length > 0 ? (
                    ogrenci.gorevler.map((gorev) => (
                      <div 
                        key={gorev.id} 
                        className="flex items-start gap-3 p-4 border-2 rounded-lg hover:shadow-md transition-all bg-gradient-to-r from-white to-gray-50"
                        data-testid={`task-${gorev.id}`}
                      >
                        <Checkbox
                          checked={gorev.tamamlandi}
                          onCheckedChange={() => handleToggleGorev(gorev.id, gorev.tamamlandi)}
                          className="mt-1"
                        />
                        <div className="flex-1">
                          <div className="flex items-start justify-between mb-2">
                            <p className={`font-semibold ${gorev.tamamlandi ? 'line-through text-gray-400' : 'text-gray-800'}`}>
                              {gorev.aciklama}
                            </p>
                            {gorev.sure_dakika > 0 && (
                              <Badge className="bg-purple-600 ml-2">
                                <Clock className="w-3 h-3 mr-1" />
                                {gorev.sure_dakika} dk
                              </Badge>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-3 text-xs text-gray-600">
                            <span className="flex items-center gap-1">
                              📅 Tarih: <strong>{gorev.tarih}</strong>
                            </span>
                            {gorev.tamamlanma_tarihi && (
                              <span className="flex items-center gap-1 text-green-600">
                                ✅ Tamamlandı: <strong>{gorev.tamamlanma_tarihi}</strong>
                              </span>
                            )}
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteGorev(gorev.id)}
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </div>
                    ))
                  ) : (
                    <p className="text-center text-gray-500 py-8">Henüz görev eklenmemiş</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Denemeler Tab */}
          <TabsContent value="denemeler">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>Deneme Sınav Sonuçları</CardTitle>
                    <CardDescription>
                      Öğrencinin deneme sınavı performansı
                    </CardDescription>
                  </div>
                  <Button onClick={() => setShowSonucForm(!showSonucForm)} data-testid="add-exam-result-button">
                    <Plus className="w-4 h-4 mr-2" />
                    Yeni Sonuç
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {showSonucForm && (
                  <form onSubmit={handleAddSonuc} className="border rounded-lg p-4 bg-gray-50 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-sm font-medium">Tarih</label>
                        <input
                          type="date"
                          value={sonucForm.tarih}
                          onChange={(e) => setSonucForm({...sonucForm, tarih: e.target.value})}
                          className="w-full mt-1 px-3 py-2 border rounded-md"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Sınav Tipi</label>
                        <select
                          value={sonucForm.sinav_tipi}
                          onChange={(e) => setSonucForm({...sonucForm, sinav_tipi: e.target.value})}
                          className="w-full mt-1 px-3 py-2 border rounded-md"
                        >
                          <option value="TYT">TYT</option>
                          <option value="AYT">AYT</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Ders Adı</label>
                      <input
                        type="text"
                        value={sonucForm.ders_adi}
                        onChange={(e) => setSonucForm({...sonucForm, ders_adi: e.target.value})}
                        className="w-full mt-1 px-3 py-2 border rounded-md"
                        placeholder="Örn: Matematik"
                        required
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-sm font-medium">Doğru</label>
                        <input
                          type="number"
                          value={sonucForm.dogru}
                          onChange={(e) => setSonucForm({...sonucForm, dogru: parseInt(e.target.value)})}
                          className="w-full mt-1 px-3 py-2 border rounded-md"
                          min="0"
                          required
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Yanlış</label>
                        <input
                          type="number"
                          value={sonucForm.yanlis}
                          onChange={(e) => setSonucForm({...sonucForm, yanlis: parseInt(e.target.value)})}
                          className="w-full mt-1 px-3 py-2 border rounded-md"
                          min="0"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Notlar</label>
                      <textarea
                        value={sonucForm.notlar}
                        onChange={(e) => setSonucForm({...sonucForm, notlar: e.target.value})}
                        className="w-full mt-1 px-3 py-2 border rounded-md"
                        rows="2"
                        placeholder="Opsiyonel notlar..."
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button type="submit" size="sm">Kaydet</Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => setShowSonucForm(false)}>
                        İptal
                      </Button>
                    </div>
                  </form>
                )}

                <div className="overflow-x-auto">
                  <div className="space-y-4">
                    {ogrenci.deneme_sonuclari && ogrenci.deneme_sonuclari.length > 0 ? (
                      ogrenci.deneme_sonuclari.map((sonuc) => (
                        <div key={sonuc.id} className="border-2 rounded-lg p-4 bg-gradient-to-r from-blue-50 to-purple-50" data-testid={`exam-result-${sonuc.id}`}>
                          {/* Deneme Başlığı */}
                          <div className="flex justify-between items-center mb-3 pb-2 border-b">
                            <div className="flex items-center gap-3">
                              <Badge className={sonuc.sinav_tipi === 'TYT' ? 'bg-blue-600' : 'bg-purple-600'}>
                                {sonuc.sinav_tipi}
                              </Badge>
                              <span className="font-semibold text-gray-700">📅 {sonuc.tarih}</span>
                              {sonuc.notlar && (
                                <span className="text-sm text-gray-500">💬 {sonuc.notlar}</span>
                              )}
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteSonuc(sonuc.id)}
                              className="text-red-500 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>

                          {/* Dersler */}
                          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                            {sonuc.dersler && sonuc.dersler.map((ders, idx) => (
                              <div key={idx} className="bg-white p-3 rounded-lg border border-gray-200 shadow-sm">
                                <div className="font-medium text-gray-800 mb-2">{ders.ders_adi}</div>
                                <div className="text-xs text-gray-500 mb-2">Soru: {ders.soru_sayisi}</div>
                                <div className="flex justify-between text-sm">
                                  <span className="text-green-600">✓ {ders.dogru}</span>
                                  <span className="text-red-600">✗ {ders.yanlis}</span>
                                </div>
                                <div className="mt-2 pt-2 border-t">
                                  <span className="text-lg font-bold text-blue-600">
                                    {ders.net.toFixed(2)} net
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center text-gray-500 py-8">
                        Henüz deneme sonucu eklenmemiş
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Grafikler Tab */}
          <TabsContent value="grafikler">
            <Card>
              <CardHeader>
                <CardTitle>Performans Grafikleri</CardTitle>
                <CardDescription>
                  Deneme sınavı net değerlerinin zamana göre değişimi
                </CardDescription>
              </CardHeader>
              <CardContent>
                {getChartData().length > 0 ? (
                  <ResponsiveContainer width="100%" height={400}>
                    <LineChart data={getChartData()}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="tarih" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line 
                        type="monotone" 
                        dataKey="ortalama_net" 
                        stroke="#8884d8" 
                        name="Ortalama Net" 
                        strokeWidth={2}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-center text-gray-500 py-12">
                    Grafik göstermek için yeterli deneme sonucu bulunmuyor
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* AI Analiz Tab */}
          <TabsContent value="ai-analiz">
            <AIAnalysis ogrenci={ogrenci} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default StudentDetail;
