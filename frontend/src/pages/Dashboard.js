import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ogrenciAPI, dashboardAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Progress } from '../components/ui/progress';
import { LogOut, Plus, Users, CheckCircle, TrendingUp, Settings, BarChart3, Sparkles } from 'lucide-react';

const Dashboard = () => {
  const [ogrenciler, setOgrenciler] = useState([]);
  const [filteredOgrenciler, setFilteredOgrenciler] = useState([]);
  const [stats, setStats] = useState(null);
  const [filterBolum, setFilterBolum] = useState('all');
  const [loading, setLoading] = useState(true);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (filterBolum === 'all') {
      setFilteredOgrenciler(ogrenciler);
    } else {
      setFilteredOgrenciler(ogrenciler.filter(o => o.bolum === filterBolum));
    }
  }, [filterBolum, ogrenciler]);

  const fetchData = async () => {
    try {
      const [ogrencilerRes, statsRes] = await Promise.all([
        ogrenciAPI.getAll(),
        dashboardAPI.getStats()
      ]);
      
      setOgrenciler(ogrencilerRes.data);
      setFilteredOgrenciler(ogrencilerRes.data);
      setStats(statsRes.data);
    } catch (error) {
      console.error('Veri yükleme hatası:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateProgress = (ogrenci) => {
    const totalTopics = ogrenci.tyt_konular.length + ogrenci.ayt_konular.length;
    const completedTopics = [...ogrenci.tyt_konular, ...ogrenci.ayt_konular].filter(k => k.tamamlandi).length;
    return totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;
  };

  const calculateAverageNet = (ogrenci) => {
    if (!ogrenci.deneme_sonuclari || ogrenci.deneme_sonuclari.length === 0) return 0;
    const totalNet = ogrenci.deneme_sonuclari.reduce((sum, s) => sum + s.net, 0);
    return (totalNet / ogrenci.deneme_sonuclari.length).toFixed(2);
  };

  const getBolumColor = (bolum) => {
    switch (bolum) {
      case 'Sayısal': return 'bg-gradient-to-r from-blue-500 to-cyan-500';
      case 'Eşit Ağırlık': return 'bg-gradient-to-r from-purple-500 to-pink-500';
      case 'Sözel': return 'bg-gradient-to-r from-green-500 to-emerald-500';
      default: return 'bg-gradient-to-r from-gray-500 to-gray-600';
    }
  };

  const getProgressColor = (progress) => {
    if (progress >= 80) return 'bg-gradient-to-r from-green-500 to-emerald-500';
    if (progress >= 50) return 'bg-gradient-to-r from-yellow-500 to-orange-500';
    return 'bg-gradient-to-r from-red-500 to-pink-500';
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50">
      {/* Header */}
      <header className="bg-white shadow-lg border-b-4 border-gradient-to-r from-blue-500 to-purple-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                TYT/AYT Öğrenci Takip Sistemi
              </h1>
              <p className="text-sm text-gray-600 mt-1 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-yellow-500" />
                Hoş geldiniz, {user?.ad_soyad}
              </p>
            </div>
            <div className="flex gap-3">
              <Button 
                variant="outline" 
                onClick={() => navigate('/konu-yonetimi')}
                className="border-purple-300 hover:bg-purple-50"
                data-testid="manage-topics-button"
              >
                <Settings className="w-4 h-4 mr-2" />
                Konu Yönetimi
              </Button>
              <Button variant="outline" onClick={logout} data-testid="logout-button">
                <LogOut className="w-4 h-4 mr-2" />
                Çıkış Yap
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <Card className="shadow-xl border-2 border-blue-200 hover:shadow-2xl transition-shadow bg-gradient-to-br from-blue-500 to-cyan-500 text-white" data-testid="stats-total-students">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Toplam Öğrenci</CardTitle>
                <Users className="h-6 w-6" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stats.toplam_ogrenci}</div>
                <p className="text-xs text-blue-100 mt-1">Aktif öğrenciler</p>
              </CardContent>
            </Card>

            <Card className="shadow-xl border-2 border-purple-200 hover:shadow-2xl transition-shadow bg-gradient-to-br from-purple-500 to-pink-500 text-white" data-testid="stats-active-tasks">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Aktif Görevler</CardTitle>
                <BarChart3 className="h-6 w-6" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stats.aktif_gorev}</div>
                <p className="text-xs text-purple-100 mt-1">Bekleyen görevler</p>
              </CardContent>
            </Card>

            <Card className="shadow-xl border-2 border-green-200 hover:shadow-2xl transition-shadow bg-gradient-to-br from-green-500 to-emerald-500 text-white" data-testid="stats-completed-tasks">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Tamamlanan Görevler</CardTitle>
                <CheckCircle className="h-6 w-6" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stats.tamamlanan_gorev}</div>
                <p className="text-xs text-green-100 mt-1">Başarılı tamamlanan</p>
              </CardContent>
            </Card>

            <Card className="shadow-xl border-2 border-orange-200 hover:shadow-2xl transition-shadow bg-gradient-to-br from-orange-500 to-red-500 text-white" data-testid="stats-average-net">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Ortalama Net</CardTitle>
                <TrendingUp className="h-6 w-6" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stats.ortalama_net}</div>
                <p className="text-xs text-orange-100 mt-1">Genel başarı</p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Filters and Add Button */}
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-4">
            <Select value={filterBolum} onValueChange={setFilterBolum}>
              <SelectTrigger className="w-[200px]" data-testid="filter-department">
                <SelectValue placeholder="Bölüm Filtrele" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tüm Bölümler</SelectItem>
                <SelectItem value="Sayısal">Sayısal</SelectItem>
                <SelectItem value="Eşit Ağırlık">Eşit Ağırlık</SelectItem>
                <SelectItem value="Sözel">Sözel</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button onClick={() => navigate('/ogrenci/yeni')} className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-lg" data-testid="add-student-button">
            <Plus className="w-4 h-4 mr-2" />
            Yeni Öğrenci Ekle
          </Button>
        </div>

        {/* Students Grid */}
        {filteredOgrenciler.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Users className="w-16 h-16 text-gray-300 mb-4" />
              <p className="text-gray-500">Henüz öğrenci eklenmemiş</p>
              <Button className="mt-4" onClick={() => navigate('/ogrenci/yeni')}>
                İlk Öğrenciyi Ekle
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredOgrenciler.map((ogrenci) => (
              <Card 
                key={ogrenci.id} 
                className="hover:shadow-2xl transition-all cursor-pointer border-2 hover:border-blue-400 transform hover:scale-105"
                onClick={() => navigate(`/ogrenci/${ogrenci.id}`)}
                data-testid={`student-card-${ogrenci.id}`}
              >
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg text-gray-800">{ogrenci.ad_soyad}</CardTitle>
                      <CardDescription className="text-gray-600">{ogrenci.email || 'Email yok'}</CardDescription>
                    </div>
                    <Badge className={`${getBolumColor(ogrenci.bolum)} text-white px-3 py-1 shadow-md`}>
                      {ogrenci.bolum}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-gray-700 font-medium">Konu İlerlemesi</span>
                      <span className="font-bold text-lg">{calculateProgress(ogrenci)}%</span>
                    </div>
                    <div className="relative h-3 bg-gray-200 rounded-full overflow-hidden shadow-inner">
                      <div 
                        className={`absolute inset-y-0 left-0 ${getProgressColor(calculateProgress(ogrenci))} rounded-full transition-all duration-500 shadow-lg`}
                        style={{ width: `${calculateProgress(ogrenci)}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="bg-gradient-to-br from-blue-50 to-cyan-50 p-3 rounded-lg border border-blue-200">
                      <p className="text-gray-600 text-xs">Ortalama Net</p>
                      <p className="text-2xl font-bold text-blue-600">
                        {calculateAverageNet(ogrenci)}
                      </p>
                    </div>
                    <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-3 rounded-lg border border-purple-200">
                      <p className="text-gray-600 text-xs">Deneme Sayısı</p>
                      <p className="text-2xl font-bold text-purple-600">
                        {ogrenci.deneme_sonuclari?.length || 0}
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-gray-200">
                    <div className="flex justify-between text-xs">
                      <span className="flex items-center gap-1 text-gray-600">
                        <CheckCircle className="w-3 h-3" />
                        Aktif Görev: <span className="font-bold">{ogrenci.gorevler?.filter(g => !g.tamamlandi).length || 0}</span>
                      </span>
                      <span className="flex items-center gap-1 text-gray-600">
                        <TrendingUp className="w-3 h-3" />
                        Çalışma: <span className="font-bold">{ogrenci.toplam_calisma_saati || 0} saat</span>
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
