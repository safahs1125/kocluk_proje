import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ogrenciAPI } from '../services/api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { ArrowLeft } from 'lucide-react';

const AddStudent = () => {
  const [formData, setFormData] = useState({
    ad_soyad: '',
    bolum: '',
    telefon: '',
    email: ''
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await ogrenciAPI.create(formData);
      navigate('/dashboard');
    } catch (error) {
      console.error('Öğrenci eklenirken hata:', error);
      alert('Öğrenci eklenirken bir hata oluştu');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto px-4">
        <Button 
          variant="ghost" 
          onClick={() => navigate('/dashboard')}
          className="mb-4"
          data-testid="back-button"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Geri Dön
        </Button>

        <Card>
          <CardHeader>
            <CardTitle>Yeni Öğrenci Ekle</CardTitle>
            <CardDescription>
              Yeni bir öğrenci ekleyin. Konular otomatik olarak bölüme göre atanacaktır.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Ad Soyad *</label>
                <Input
                  type="text"
                  value={formData.ad_soyad}
                  onChange={(e) => setFormData({...formData, ad_soyad: e.target.value})}
                  placeholder="Örn: Ahmet Yılmaz"
                  required
                  data-testid="student-name-input"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Bölüm *</label>
                <Select 
                  value={formData.bolum} 
                  onValueChange={(value) => setFormData({...formData, bolum: value})}
                >
                  <SelectTrigger data-testid="student-department-select">
                    <SelectValue placeholder="Bölüm seçin" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Sayısal">Sayısal</SelectItem>
                    <SelectItem value="Eşit Ağırlık">Eşit Ağırlık</SelectItem>
                    <SelectItem value="Sözel">Sözel</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Telefon</label>
                <Input
                  type="tel"
                  value={formData.telefon}
                  onChange={(e) => setFormData({...formData, telefon: e.target.value})}
                  placeholder="Örn: 0555 123 4567"
                  data-testid="student-phone-input"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Email</label>
                <Input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  placeholder="Örn: ahmet@example.com"
                  data-testid="student-email-input"
                />
              </div>

              <div className="flex gap-4 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => navigate('/dashboard')}
                  className="flex-1"
                >
                  İptal
                </Button>
                <Button 
                  type="submit" 
                  disabled={loading || !formData.bolum}
                  className="flex-1"
                  data-testid="submit-student-button"
                >
                  {loading ? 'Ekleniyor...' : 'Öğrenci Ekle'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AddStudent;
