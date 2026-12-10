# AegisSat Nasıl Oynanır? (Oyuncu Kılavuzu)

Canlı Simülatör: **[https://aegissat.space/](https://aegissat.space/)**  
English Guide: **[How to Play (EN)](HOW_TO_PLAY_EN.md)**

## Amaç

1U (`100 x 100 x 113.5 mm`, azami `1,330 g`) bir KüpSat uzay görevi tasarlayın, **8 NASA Sistem Mühendisliği kısıt kapısının** tamamını yeşile çevirerek **JPL CML-4** seviyesine ulaşın, güneş proton fırtınaları ile sahte komut (spoofing) saldırılarında hayatta kalın ve en yüksek Görev Tasarım Skorunu (`0` ile `1000` arası) elde edin.

---

## Adım Adım Oynanış

### 1. Görev Senaryosunu Seçin
Üst çubuktaki 4 moddan birini seçin:
- **Seviye 1: Aday (Stratosfer Sondası)** (`$22,000` bütçe, en az `40` bilim puanı, `25.64 km` balon fırlatması). Gerçek **KÜPSAT-01** uçuşundan modellenen başlangıç görevidir.
- **Seviye 2: Uçuş Mühendisi (Artemis Ay)** (`$74,000` bütçe, en az `65` bilim puanı, güneş fırtınası aktif, cislunar fırlatma).
- **Seviye 3: Baş Araştırmacı (Mars Derin Uzay)** (`$95,000` bütçe, en az `90` bilim puanı, güneş fırtınası aktif, güneş ışınımı `%45`'e düşer).
- **Serbest Mod (Sandbox)** (bütçe sınırı olmadan Stratosfer, LEO, Ay ve Mars yörüngelerinde serbest mühendislik denemeleri).

### 2. 4 NASA Görev Segmentini Dengeleyin
3B görünümün altındaki 5 canlı kaynak göstergesini takip ederek sol panelden donanımınızı kurun:
1. **Fırlatma Segmenti:** Hedef yörüngeye uygun roketi seçin ve `14.1 Grms` titreşim sınırını sağlayın.
2. **Uzay Segmenti:** **Şasi** (`AA7075-T6 + CFRP + Rigid 10K Seramik` hibrit, `CFRP` veya `Al-6061`), **Aviyonik** (`WERR 24-Bayt Sabit-Depolamalı 0-SRAM`, `Rad-Hard TMR` veya `COTS ARM 64 MB SRAM`), **Güneş Paneli (EPS)** ve **Bilim Cihazlarını** (çoklu seçim) belirleyin.
3. **Yer Segmenti:** Seçtiğiniz bilim cihazlarının ürettiği günlük veriyi (`MB/gün`) indirebilmek için **UHF 9.6k**, **S-Band** veya **Ka/Optik** hattını seçin.
4. **Kullanıcı Segmenti:** Senaryonun asgari bilim puanı hedefini yakalayın veya aşın.

### 3. 3B İkizi İnceleyin ve Stres Testi Yapın
- 3B KüpSat'ı döndürmek için sürükleyin; yakınlaştırmak için fare tekerleğini (mobilde iki parmak kıstırma hareketini) kullanın.
- **Patlatılmış Görünüm** ile yapısal ve termal kalkan katmanlarını ayrıntılı görün.
- **3D Yörünge (Mission Viz)** sekmesine geçerek Dünya-Ay-Mars transfer yörüngesini izleyin.
- Canlı hata ve anomali enjeksiyonlarını deneyin:
  - **Güneş Fırtınası** ve **Spoofing / AI Saldırısı** düğmeleriyle radyasyon ve siber dayanımı test edin.
  - **KÜPSAT-01 Savrulma (3,647.58 derece/sn)** ile 3 eksenli Negatif Schwarzian + Koenigs ADCS enerji sönümlemesini (`10` çevrimde `%94.37` sönümleme) izleyin.
  - **24B Çerçevede 1 Bit Çevir (SEU)** ile 192-bitlik çerçevede tek bitlik radyasyon hatası oluşturun ve `CRC-16/CCITT-FALSE` yakalamasını `0 B` ağırlık SRAM bozulmasıyla canlı görün.

### 4. 8 Kısıt Kapısını Geçin ve 4 Oyunculu Ortak Mod (+50 Bonus)
Sağ paneldeki 8 mühendislik kapısının tamamını yeşile çevirin:
1. **1U Kütle** (`<= 1,330 g`)
2. **Roket & GEVS 14.1 Grms Uyumu**
3. **Güç Dengesi** (`üretim >= tüketim`, Mars `%45` güneş faktörü dahil)
4. **Veri İndirme Kapasitesi** (`indirme >= bilim verisi`)
5. **Senaryo Bütçesi** (bütçe tavanı içinde)
6. **Termal Sınır** (iç minimum sıcaklık `>= -30 C`)
7. **Radyasyon & Siber Kapısı** (günlük `0` SRAM bit-flip hatası ve aktif spoofing bariyeri)
8. **Bilim Hedefi** (senaryo asgari bilim puanı)

Tüm 8 kapıyı geçtiğinizde tasarımınız **CML-4 (Uçuşa Hazır)** aşamasına yükselir. İsterseniz **Ortak Mod (1-4 Oyuncu NASA MDL)** panelini açıp 4 rol imzasını onaylayarak **+50 sinerji bonusu** (azami `1000` puan) kazanabilirsiniz.

### 5. Fırlatın, Canlı Skor Tablosuna Kaydedin ve Kıyaslayın
- **Görevi Başlat** (mobilde alt çubuktaki **Fırlat!**) düğmesiyle fırlatma zaman çizelgesini ve rastgele uçuş anomalisi testini çalıştırın.
- Çağrı adınızı veya takım adınızı girip **Canlı Tabloya Kaydet**'e basın. Cloudflare Edge API (`/api/leaderboard`), gönderilen donanım ayarını sunucuda `AegisCore` ile yeniden hesaplayarak doğrular ve küresel tabloda `LIVE` rozetiyle yayınlar.
- İstediğiniz zaman **Skor Tablosu**'nu açıp **10 Referans Mimariden (`REF`)** veya gerçek oyuncuların **`LIVE`** kayıtlarından herhangi birinin yanındaki **Yükle** düğmesine basarak o tasarımı tek tıkla 3B simülatörde inceleyebilirsiniz.
- **Tasarımı Paylaş** ile ürettiğiniz `#design=` bağlantısını ekip arkadaşlarınıza göndererek birebir aynı tasarımı tarayıcılarında açmalarını sağlayabilirsiniz.

---

## Kontroller Özeti

| Cihaz | 3B Görünüm | Gezinme ve Pencereler |
|:---|:---|:---|
| **Masaüstü** | Sürükleyerek döndürme, fare tekerleğiyle yakınlaştırma | Üst menü, `TR / EN` dil geçişi, pencereleri `Esc` ile kapatma |
| **Mobil / Tablet** | Tek parmakla döndürme, iki parmakla yakınlaştırma | Sabit alt çubuk (**3D İkiz · Ayarlar · Skor · Fırlat!**), kaydırılabilir üst senaryo çubuğu |
