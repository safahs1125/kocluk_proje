import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Sparkles, TrendingUp, TrendingDown, Target, Brain } from 'lucide-react';

const AIAnalysis = ({ ogrenci }) => {
  // Calculate basic insights
  const totalTopics = ogrenci.tyt_konular.length + ogrenci.ayt_konular.length;
  const completedTopics = [...ogrenci.tyt_konular, ...ogrenci.ayt_konular].filter(k => k.tamamlandi).length;
  const progress = Math.round((completedTopics / totalTopics) * 100);

  // Calculate average net by subject - YENİ YAPI
  const netBySubject = {};
  ogrenci.deneme_sonuclari?.forEach(sonuc => {
    // Yeni yapı: dersler array'i var
    if (sonuc.dersler && Array.isArray(sonuc.dersler)) {
      sonuc.dersler.forEach(ders => {
        if (!netBySubject[ders.ders_adi]) {
          netBySubject[ders.ders_adi] = { total: 0, count: 0 };
        }
        netBySubject[ders.ders_adi].total += ders.net || 0;
        netBySubject[ders.ders_adi].count += 1;
      });
    }
    // Geriye dönük uyumluluk: eski yapı
    else if (sonuc.ders_adi && sonuc.net !== undefined) {
      if (!netBySubject[sonuc.ders_adi]) {
        netBySubject[sonuc.ders_adi] = { total: 0, count: 0 };
      }
      netBySubject[sonuc.ders_adi].total += sonuc.net;
      netBySubject[sonuc.ders_adi].count += 1;
    }
  });

  const averages = Object.entries(netBySubject).map(([ders, data]) => ({
    ders,
    avg: (data.total / data.count).toFixed(2)
  })).sort((a, b) => b.avg - a.avg);

  const strongSubjects = averages.slice(0, 3);
  const weakSubjects = averages.slice(-3).reverse();

  return (
    <div className="space-y-6">
      {/* AI Analysis Header */}
      <Card className="border-2 border-purple-200 bg-gradient-to-br from-purple-50 to-pink-50">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Brain className="w-6 h-6 text-purple-600" />
            <div>
              <CardTitle className="flex items-center gap-2">
                Yapay Zeka Destekli Analiz
                <Badge className="bg-gradient-to-r from-purple-500 to-pink-500 text-white">
                  <Sparkles className="w-3 h-3 mr-1" />
                  AI Beta
                </Badge>
              </CardTitle>
              <CardDescription>
                Öğrenci performansının otomatik analizi ve öneriler
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Performance Overview */}
          <div className="bg-white p-4 rounded-lg border-2 border-purple-200 shadow-sm">
            <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
              <Target className="w-5 h-5 text-purple-600" />
              Genel Performans Değerlendirmesi
            </h4>
            <div className="space-y-2 text-sm">
              <p className="flex items-start gap-2">
                <span className="text-2xl">📊</span>
                <span>
                  Öğrenci <strong>{progress}%</strong> konu tamamlama oranına sahip.
                  {progress >= 80 && " Mükemmel ilerleme! 🎉"}
                  {progress >= 50 && progress < 80 && " İyi bir ilerleme, devam! 💪"}
                  {progress < 50 && " Daha fazla çalışma gerekiyor. 📚"}
                </span>
              </p>
              {ogrenci.deneme_sonuclari?.length > 0 && (
                <p className="flex items-start gap-2">
                  <span className="text-2xl">📈</span>
                  <span>
                    Toplam <strong>{ogrenci.deneme_sonuclari.length}</strong> deneme sınavı yapıldı.
                    Düzenli deneme çözme başarı için kritik öneme sahiptir.
                  </span>
                </p>
              )}
            </div>
          </div>

          {/* Strong Subjects */}
          {strongSubjects.length > 0 && (
            <div className="bg-white p-4 rounded-lg border-2 border-green-200 shadow-sm">
              <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-green-600" />
                Güçlü Dersler
              </h4>
              <div className="space-y-2">
                {strongSubjects.map((subject, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 bg-green-50 rounded">
                    <span className="font-medium text-gray-700">{subject.ders}</span>
                    <Badge className="bg-green-600 text-white">{subject.avg} net</Badge>
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray-600 mt-3">
                💡 Bu derslerdeki başarınızı koruyun ve diğer derslere örnek alın!
              </p>
            </div>
          )}

          {/* Weak Subjects */}
          {weakSubjects.length > 0 && (
            <div className="bg-white p-4 rounded-lg border-2 border-orange-200 shadow-sm">
              <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                <TrendingDown className="w-5 h-5 text-orange-600" />
                Geliştirilmesi Gereken Dersler
              </h4>
              <div className="space-y-2">
                {weakSubjects.map((subject, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 bg-orange-50 rounded">
                    <span className="font-medium text-gray-700">{subject.ders}</span>
                    <Badge className="bg-orange-600 text-white">{subject.avg} net</Badge>
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray-600 mt-3">
                📚 Bu derslere daha fazla zaman ayırmanız önerilir. Test çözümüne ağırlık verin!
              </p>
            </div>
          )}

          {/* AI Recommendations */}
          <div className="bg-gradient-to-r from-purple-100 to-pink-100 p-4 rounded-lg border-2 border-purple-300">
            <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-600" />
              AI Önerileri
            </h4>
            <ul className="space-y-2 text-sm text-gray-700">
              <li className="flex items-start gap-2">
                <span>🎯</span>
                <span>Günde en az 2 saat düzenli çalışma programı oluşturun</span>
              </li>
              <li className="flex items-start gap-2">
                <span>📝</span>
                <span>Haftada 2-3 deneme sınavı çözerek pratik yapın</span>
              </li>
              <li className="flex items-start gap-2">
                <span>🔄</span>
                <span>Yanlış yaptığınız soruları mutlaka tekrar edin</span>
              </li>
              <li className="flex items-start gap-2">
                <span>⏰</span>
                <span>Pomodoro tekniği ile 25 dk çalışma, 5 dk mola verin</span>
              </li>
            </ul>
          </div>

          {/* Future AI Integration */}
          <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
            <p className="text-xs text-blue-800 flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              <span>
                <strong>Yakında:</strong> Gelişmiş AI analizleri, kişiselleştirilmiş çalışma planları ve akıllı soru önerileri!
              </span>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AIAnalysis;
