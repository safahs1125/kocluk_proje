import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { dersAPI, konuAPI } from '../services/api';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import { ArrowLeft, Plus, Trash2, ArrowUp, ArrowDown, BookOpen } from 'lucide-react';

const TopicManagement = () => {
  const [dersler, setDersler] = useState([]);
  const [konular, setKonular] = useState([]);
  const [selectedDers, setSelectedDers] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newKonu, setNewKonu] = useState({ ad: '' });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchDersler();
  }, []);

  useEffect(() => {
    if (selectedDers) {
      fetchKonular(selectedDers.id);
    }
  }, [selectedDers]);

  const fetchDersler = async () => {
    try {
      const response = await dersAPI.getAll();
      setDersler(response.data);
      if (response.data.length > 0) {
        setSelectedDers(response.data[0]);
      }
    } catch (error) {
      console.error('Ders yükleme hatası:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchKonular = async (dersId) => {
    try {
      const response = await konuAPI.getAll({ ders_id: dersId });
      setKonular(response.data.sort((a, b) => a.sira - b.sira));
    } catch (error) {
      console.error('Konu yükleme hatası:', error);
    }
  };

  const handleAddKonu = async (e) => {
    e.preventDefault();
    try {
      const nextSira = konular.length > 0 ? Math.max(...konular.map(k => k.sira)) + 1 : 0;
      await konuAPI.create({
        ders_id: selectedDers.id,
        ad: newKonu.ad,
        bolum: selectedDers.bolum,
        sinav_tipi: selectedDers.sinav_tipi,
        sira: nextSira
      });
      setNewKonu({ ad: '' });
      setShowAddForm(false);
      fetchKonular(selectedDers.id);
    } catch (error) {
      console.error('Konu ekleme hatası:', error);
    }
  };

  const handleDeleteKonu = async (konuId) => {
    if (window.confirm('Bu konuyu silmek istediğinize emin misiniz?')) {
      try {
        await konuAPI.delete(konuId);
        fetchKonular(selectedDers.id);
      } catch (error) {
        console.error('Konu silme hatası:', error);
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <Button 
          variant="ghost" 
          onClick={() => navigate('/dashboard')}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Dashboard'a Dön
        </Button>

        <div className="grid grid-cols-12 gap-6">
          {/* Ders Listesi */}
          <div className="col-span-3">
            <Card className="shadow-xl border-2 border-purple-200">
              <CardHeader className="bg-gradient-to-r from-purple-500 to-pink-500 text-white">
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5" />
                  Dersler
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y">
                  {dersler.map((ders) => (
                    <div
                      key={ders.id}
                      onClick={() => setSelectedDers(ders)}
                      className={`p-4 cursor-pointer hover:bg-purple-50 transition-colors ${
                        selectedDers?.id === ders.id ? 'bg-purple-100 border-l-4 border-purple-500' : ''
                      }`}
                    >
                      <div className="font-semibold">{ders.ad}</div>
                      <div className="flex gap-2 mt-1">
                        <Badge className={ders.sinav_tipi === 'TYT' ? 'bg-blue-500' : 'bg-green-500'}>
                          {ders.sinav_tipi}
                        </Badge>
                        {ders.bolum && (
                          <Badge variant="outline">{ders.bolum}</Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Konu Listesi */}
          <div className="col-span-9">
            <Card className="shadow-xl border-2 border-blue-200">
              <CardHeader className="bg-gradient-to-r from-blue-500 to-cyan-500 text-white">
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle className="text-2xl">
                      {selectedDers?.ad} Konuları
                    </CardTitle>
                    <CardDescription className="text-blue-100">
                      {konular.length} konu mevcut
                    </CardDescription>
                  </div>
                  <Button 
                    onClick={() => setShowAddForm(!showAddForm)}
                    className="bg-white text-blue-600 hover:bg-blue-50"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Yeni Konu
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                {showAddForm && (
                  <form onSubmit={handleAddKonu} className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-lg border-2 border-blue-200">
                    <div className="flex gap-3">
                      <Input
                        value={newKonu.ad}
                        onChange={(e) => setNewKonu({ ad: e.target.value })}
                        placeholder="Konu adı..."
                        className="flex-1"
                        required
                      />
                      <Button type="submit" className="bg-blue-600">Ekle</Button>
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => setShowAddForm(false)}
                      >
                        İptal
                      </Button>
                    </div>
                  </form>
                )}

                <div className="space-y-2">
                  {konular.map((konu, index) => (
                    <div
                      key={konu.id}
                      className="flex items-center gap-3 p-4 bg-white rounded-lg border-2 border-gray-200 hover:border-blue-300 hover:shadow-md transition-all"
                    >
                      <div className="flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 text-white font-bold">
                        {index + 1}
                      </div>
                      <div className="flex-1">
                        <div className="font-semibold text-gray-800">{konu.ad}</div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteKonu(konu.id)}
                          className="text-red-500 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                  
                  {konular.length === 0 && (
                    <div className="text-center py-12 text-gray-400">
                      <BookOpen className="w-16 h-16 mx-auto mb-4 opacity-50" />
                      <p>Henüz konu eklenmemiş</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TopicManagement;
