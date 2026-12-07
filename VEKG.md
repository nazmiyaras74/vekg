# Vektörel EKG Simülatörü — Tasarım Notları

**Proje:** Tıp Fakültesi 2. dönem "EKG Temelleri ve Einthoven Üçgeni" dersi için interaktif vektörel EKG simülatörü
**Sunum:** Prof. Dr. Nazmi Yaraş, Akdeniz Üniversitesi Tıp Fakültesi
**Tarih:** 16 Mayıs 2026 (ilk sürüm) · 2 Ekim 2026 (akademik kurul hazırlık turu — Sprint 1 + Sprint 2 Dalga A/B) · 7 Aralık 2026 (denetim ve düzeltme turu)
**Durum:** Çekirdek motor v4 (klinik ve görsel açıdan kalibre); yedi modül v1 güncel; üç dosyalı **pratik portalı** (açılış → pratik → portföy) + localStorage seans katmanı aktif; Sprint 1, Sprint 2 Dalga A + B ve Aralık 2026 düzeltme turu tamamlandı; Dalga C (modül-içi state persistance) kapsam dışı bırakıldı

---

## 1. Proje hedefi

Kalp dipol vektörünün anlık davranışını simüle eden bir programın **çekirdeği** ve bunun üzerine inşa edilecek **7 modüllü uygulama mimarisi**. Sınıfta canlı kullanım hedefli, web-tabanlı, kurulum gerektirmeyen.

Sunumdaki öğrenim hedefleriyle birebir örtüşür:
- Dipol ve elektriksel potansiyel vektörlerini tanıma
- Lokal dipollerin toplam dipole katkısını anlama
- Einthoven üçgeninde EKG dalgalarının oluşumu
- Ortalama QRS aksı hesaplama
- 12-derivasyon sisteminin 3 düzlemde projeksiyonu

---

## 2. Mimari: 7 modüllü yapı

Sunum akışıyla birebir eşleşen, kademeli olarak inşa edilen modüller:

| # | Modül | Sunum slaytı | Kategori | Durum |
|---|-------|--------------|----------|-------|
| 1 | Dipol ve voltmetre laboratuvarı | 11, 13, 15 | Hazırlık | **v1 güncel (3 voltaj modeli + canlı V etiketi)** |
| 2 | Lokal → toplam dipol | 12 | Hazırlık | **v1 güncel (manuel sürükle-bırak sıralama)** |
| 3 | Einthoven üçgeni (anlık) | 16, 18 | **Ana deneyim** | **v1 güncel (anatomik detay katmanı)** |
| 4 | Kalp döngüsü animasyonu | 19–27 | **Ana deneyim** | **v1 güncel (modülize UI + 7 faz butonu)** |
| 5 | Vektör loop (VKG) | 28 | Gelişmiş | **v1 güncel (çift ok vurgusu)** |
| 6 | Hekzaksiyel ve QRS aks hesabı | 29 | Gelişmiş | **v1 güncel (8 klinik durum)** |
| 7 | 12 derivasyon, 3 ortogonal düzlem | 30–31 | Gelişmiş | **v1 güncel (klinik durum sistemi + katlanabilir tablo)** |

**Geliştirme sırası:** 3 → 4 → 1 → 2 → 6 → 5 → 7 → Sprint 1 (M4 modülize, M7 klinik durum, hız harmonize) → Sprint 2 Dalga A (M7 katlanabilir, M1 V etiketi, M5 çift ok) → Dalga A ekstra (M1 sonlu dipol modu) → Dalga B (M2 sürükle-bırak, M3 anatomi, M6 3 yeni preset)
**Sınıfta anlatım sırası:** 1 → 2 → 3 → 4 → 5 → 6 → 7

---

## 3. Çekirdek motor

Tüm modüllerin temelinde tek bir matematiksel cümle:

$$V_{\text{derivasyon}}(t) = \vec{H}(t) \cdot \hat{l}_{\text{derivasyon}}$$

Yani her derivasyonun anlık voltajı, kalp dipol vektörünün o derivasyonun birim vektörüne izdüşümü.

```python
DERIVATIONS = {
    "I":   (cos(  0°), sin(  0°)),  # Hekzaksiyel 0°
    "II":  (cos( 60°), sin( 60°)),  # Hekzaksiyel +60°
    "III": (cos(120°), sin(120°)),  # Hekzaksiyel +120°
}

def lead_voltages(H_vec):
    return {lead: dot(H_vec, l_hat) for lead, l_hat in DERIVATIONS.items()}
```

Geri kalan her şey (aVR/aVL/aVF, VKG loop'u, dalga formları, eksen sapması, patolojiler) bu denklemin üzerine kuruluyor.

---

## 4. Dipol vektörünün üretimi: bölgesel kaynak modeli

H(t)'yi nasıl üretiriz? Sunumdaki **slayt 12**'nin matematiksel karşılığı:

$$\vec{H}(t) = \sum_{i} w_i \cdot \hat{d}_i \cdot g_i(t)$$

Her bölge $i$ için 4 parametre:
- $w_i$ — kütle ağırlığı (sol ventrikül duvarı kalın → daha ağır)
- $\hat{d}_i$ — lokal depolarizasyon dalga cephesi yönü
- $t_i^{onset}$ — aktivasyon başlangıç zamanı
- $\tau_i$ — aktivasyon süresi

**Aktivasyon zarfı** (sin² bump):
$$g_i(t) = \sin^2\!\left(\frac{\pi(t - t_i)}{\tau_i}\right), \quad t \in [t_i,\ t_i + \tau_i],\ \text{aksi halde}\ 0$$

### Neden bu model?

- **Sunumdaki slayt 12 ile birebir uyum:** "Kardiyak dipol lokal dipollerin toplamıdır"
- **Her parametre anatomik:** Öğrenci "LBBB'de ne olur?" sorduğunda → τ_LV'yi 2 katına çıkar
- **Patoloji simülasyonu yan ürün:** aks sapması = LV/RV ağırlık oranı; MI = bir bölgenin w'sini 0'a indir; hasar akımı = baseline kayması
- **Mod-aware refactor (Sprint 1):** Modül 5, 6, 7'de ortak `dip(t, mods)` imzası — her bölge id'siyle anılır, mods `{id: {w, dir}}` haritasıyla preset'ler tanımlanır. Üç modülde klinik durum sistemi aynı mods yapısını kullanır → pedagojik tutarlılık matematiksel.

---

## 5. Parametre seti (v4)

10 anatomik bölge, sağlıklı sinüs ritmi (HR ≈ 75/dk, cycle = 800 ms):

| Bölge | id | t₀ (ms) | τ (ms) | Yön (°) | Hz | w | EKG katkısı |
|-------|-----|---------|--------|---------|------|---|-------------|
| Sağ atriyum | RA | 5 | 120 | +75 | 0.00 | 0.165 | P başlangıcı |
| Sol atriyum | LA | 35 | 110 | +95 | 0.00 | 0.137 | P sonu |
| Septum | S | 195 | 25 | −130 | +0.20 | 0.20 | Q dalgası |
| Sağ ventrikül | RV | 200 | 45 | +95 | +0.25 | 0.45 | R yükselişi |
| LV apeks | LVA | 210 | 45 | +65 | +0.12 | **0.85** | **R zirvesi** |
| LV mid | LVM | 225 | 45 | +20 | −0.08 | 0.55 | R geçişi |
| LV bazal | LVB | 245 | 42 | −30 | −0.18 | 0.40 | S inişi |
| LV posterior | LVP | 265 | 35 | −80 | −0.16 | 0.20 | S tepesi |
| T erken | T1 | 380 | 220 | +75 | −0.03 | 0.185 | T yükselişi |
| T geç | T2 | 415 | 200 | +50 | −0.03 | 0.165 | T inişi |

Hz bileşeni Modül 7 ihtiyacından türedi (bk. §7 Modül 7); frontal düzlem değerleri (Hx, Hy) v4 kalibrasyonundan değişmedi.

**Hekzaksiyel konvansiyon:** 0° = hastanın solu, +60° = Lead II yönü, +90° = aşağı.

**Repolarizasyonun yön sezgisi:** T₁ ve T₂'nin yönü pozitif (depolarizasyonla aynı), çünkü ventriküler repolarizasyon **epikardiyumdan endokardiyuma** yayılır — bu yön tersliği dipolün yönünü koruyarak T dalgasını pozitif yapar.

---

## 6. Çekirdek motor: v1 → v4 iterasyon özeti

Dört ana sürüm. Her birinin tam gerekçesi, metrik tabloları ve literatür kontrolü eski VEKG.md kayıtlarında (Mayıs 2026 ilk tur dokümantasyonu); bu güncellemede özet tablo bırakıldı.

| Sürüm | Değişiklik | Çözdüğü sorun |
|-------|-----------|----------------|
| v1 | 7 bölgeli ilk model | Baz model |
| v2 | 7 → 10 bölge (LVA/LVM/LVB/LVP + T1/T2 ayrımı) | QRS kapalı loop çizmiyordu; T düz çizgi — çözüm |
| v3 | QRS sıkıştırma (τ 55→45 ms) + septum ayarı (−150°→−130°, w 0.30→0.20) | QRS süresi 116 → 93 ms; Q/R Lead I 0.41 → 0.21 (klinik normale) |
| v4 | Atriyal + T bölgelerinde τ ×1.55 + w ×0.92 kompansasyon | P süresi 68 → 90 ms; T 113 → 157 ms; QT 319 → 379 ms (hepsi klinik normalde) |

v4 kalibrasyonu Modül 7'nin Hz uzantısıyla korundu (frontal düzlem değişmedi); Sprint 1'de Modül 5, 6, 7'ye klinik durum presetleri eklendiğinde Normal preset v4 metrikleriyle birebir aynı — Y-ölçekleri Normal'den sabitlenerek pathologic amplitüd farkları görsel olarak okunabilir kalıyor.

---

## 7. Modül mockup'larının gelişimi

### Modül 3 v1 — Einthoven Üçgeni (anlık)

Ana deneyimin "anlık snapshot" yarısı (slayt 16, 18). Bedensel üçgeni, dipol vektörünü ve üç derivasyon projeksiyonunu birlikte gösterir. v4 motoru (kardiyak döngü) entegre.

**Tasarım tercihleri (ilk tur):**
- Beden + üçgen birlikte: anatomik çizgi-art beden, eşkenar üçgen (kenar 290 px), kalp tam centroidde
- Lead renkleri: Lead I altın, Lead II terrakota, Lead III zeytin
- İki mod: *Manuel dipol* (sürüklenebilir tutamacı + magnitude/açı slider'ları) ve *Kardiyak döngü* (v4 motoru entegre)
- İzdüşüm görselleştirmesi: dipol ucundan kenara kesik perpendiküler → projeksiyon geometrisi

**Geometri doğruluğu:** Üçgen tam eşkenar; l̂_I + l̂_III ≡ l̂_II; Einthoven yasası görsel olarak yapısal.

**Dalga B — anatomik detay katmanı (Ekim 2026):** Beden figürünün hemen altında, Einthoven üçgeninin arkasında render edilen yeni `anatomic-detail` SVG grubu:
- Klavikulalar — omuzdan sternum üst köşesine kavisli (opacity 0.42)
- Sternum — orta hat manubrium + corpus, sternal angle işaretiyle
- Kostalar — 5 çift, sternumdan yana kavisli, ~30° anatomik eğim (opacity 0.32)
- Kalp — anatomik konumda (sternumun arkasında, hafif sola eğimli), üçgenimsi-yumurta şekli, soluk pembe doldurma, sol ventrikül ana kütlesini gösteren noktalı yön çizgisi

Tüm anatomik detay opaklığı 0.32–0.55 aralığında — pedagojik vurgu Einthoven üçgeninde kalıyor, anatomi sadece bağlam veriyor.

### Modül 1 v1 — Dipol ve Voltmetre Laboratuvarı

Einthoven'a girmeden önce sezgi kurulumu (slayt 11, 13, 15). Tek dipol + tek prob = voltaj okuması.

**Tasarım tercihleri (ilk tur):**
- Soyut dipol kaynak (anatomi Modül 3'e bırakıldı); sürüklenebilir prob + 4 preset düğme (eksen, dik, karşı eksen, sıfırla)
- İki toggle: *Voltaj modeli* (V = H·r̂ ↔ V = (H·r̂)·r_ref/|r|) + *Eş-potansiyel halkalar* (varsayılan kapalı)
- Yan panel: voltmetre kartı + dipol/prob bilgisi + canlı formül kartı (mod değişince kendini günceller)

**İki düzeltme turu (Mayıs 2026):** (1) Dipol kutup yerleşimi (ok origin'de simetrik, |H|·50 px kutup uzaklığı → eş-potansiyel yakınsama noktası matematiksel merkezle örtüştü), (2) Eş-potansiyeller moda duyarlı (yön modunda radyal ışınlar, uzaklık modunda teğet çemberler) — mod toggle `drawEquipotentials()`'i de tetikliyor.

**Dalga A (Sprint 2) — canlı V etiketi:** Prob SVG grubuna dinamik etiket eklendi (`probe-v-label`). Öğrenci probu sürüklerken hem sağdaki büyük voltmetreyi hem de probun yanında anlık "+0.72 mV" etiketi eş zamanlı görüyor. Renk koduyla (pozitif = kırmızı/`--pos`, negatif = mor/`--neg`, sıfır = gri) işaret bilgisi pekiştiriliyor. 3 px arka plan stroke (`paint-order: stroke`) ile dipol eksenleri üzerinde okunaklı kalıyor.

**Dalga A ekstra (Prof. Yaraş geri bildirimi) — 3. voltaj modeli: Sonlu dipol:** İlk eş-potansiyel implementasyonu "yön modunda radyal ışınlar + uzaklık modunda ideal nokta dipol çemberleri" veriyordu. Prof. Yaraş gerçek iki-nokta-yük dipolünün eş-potansiyel kalıbını (kutupların etrafında yoğunlaşan loblar + ortada V=0 dik çizgisi) gösterdi.

İki seçenek yerine **üç modlu çözüm** tercih edildi: üçüncü mod "Sonlu dipol" eklendi; mevcut iki mod korundu. Pedagojik akış:
1. *V = H · r̂* (yön): cos θ kavramı saf, mesafe önemsiz → radyal ışınlar
2. *V = (H · r̂) / r²* (yön + uzaklık, ideal nokta dipol, 3B): dipol merkezinden geçen kapalı loblar — Aralık 2026'da 1/r'den düzeltildi
3. *Sonlu dipol* (YENİ): V = k · q · (1/r₊ − 1/r₋), gerçek iki nokta yük → yüklerin etrafında yoğunlaşan klasik kontur kalıbı

**Implementasyon detayı:**
- Mod buton: toggle bar'a üçüncü `data-mode="finite"` butonu
- V hesabı dalı: r₊ = Math.hypot(probe − pos_pole), r₋ = Math.hypot(probe − neg_pole), V = K_FINITE × (1/r₊ − 1/r₋). K_FINITE = 460 (kalibrasyon: H_mag=1, probe (440,230), kutuplar (170,230)/(270,230) → V_target = 1.00 mV)
- Formül kartı: iki ayrı kart (`formula-card-ideal` + `formula-card-finite`) — mod'a göre `display` toggle. Finite kart satırları: r₊, r₋, 1/r₊ − 1/r₋, V (satır sayısı 4; ideal karttaki |H|/cos θ/(r_ref/r)²/V dengelemesi)
- **Eş-potansiyel konturları: marching squares algoritması**. Grid 74×56 (8 px adım, viewbox 0–600 × 0–460). Her 2×2 hücre için 16-case lookup table (ambiguous case'ler 5 ve 10 merkez-değer testiyle çözüldü). 10 kontur seviyesi: ±0.2, ±0.5, ±1.0, ±2.0, ±4.0 mV. V=0 düzlemi için dipole dik tam çizgi (kutuplar arası orta nokta).

**Sayısal doğrulama (Python ile birebir replika):**

| Nokta | V hesabı | Beklenen |
|-------|----------|----------|
| Pozitif kutup üstü (270, 230) | +10.73 mV | Yüksek pozitif yakın değer ✓ |
| Negatif kutup üstü (170, 230) | −10.73 mV | Simetrik ✓ |
| Orta düzlem (x=220, her y) | 0.00 mV | V=0 dik çizgisi ✓ |
| Probe başlangıcı (440, 230) | +1.00 mV | Kalibrasyon hedefi birebir ✓ |

Kontur seviyeleri: ±4 mV küçük halkalar kutuplara yakın; ±0.5 mV geniş eğriler uzak alanda — kullanıcının görselindeki kademeli dağılım birebir yakalandı. Marching squares kapalı eğri garantisi vermez — kontur SVG canvas kenarından çıkarsa açık kalır (doğal davranış).

**Pedagojik değer:** Modül 3'e geçişte "kalp = makroskopik dipol" soyutlamasının meşruiyeti. Öğrenci sonlu dipolden ideal dipole limitin uzak alanda ortaya çıktığını üç modu sırayla karşılaştırarak görür.

### Modül 2 v1 — Lokal → Toplam Dipol

Slayt 12'nin canlı karşılığı: kalbi 10 anatomik bölgenin lokal dipollerinin toplamı olarak gösteriyor. v4 motorunun "donmuş" hali — bir t anı seçilir, o anda aktif bölgeler ve vektörel toplamları görünür.

**Tasarım tercihleri (ilk tur):**
- İki panel yan yana: *Sol — kalp paneli* (10 bölge anatomik konumlarda, anlık dipol katkıları okla), *Sağ — vektörel toplam* (aktif bölgelerin katkıları t₀ sırasıyla uçtan-uca)
- 7 preset (Diastol, P başlangıcı, P zirvesi, Q, R zirvesi, S, T tepesi)
- 10 toggle + 3 toplu eylem ("Tümünü aç", "Tümünü kapat", "Sadece aktif olanları")

R zirvesinde |H| = 1.18 — Lead II R amplitüdü 1.17 mV ile birebir tutarlı (v4 kalibrasyonu üzerinden Modül 2 ↔ 3/4 sayısal bağ).

**Dalga B — manuel sürükle-bırak sıralama:** "Bölge aç/kapat" panelinin üstüne yeni `chain-order` widget. Üç parçalı:
1. Başlık: *"Toplam sırası — sürükle bırak ile değiştir (vektörel toplama kommütatiftir: yol değişse de sonuç H aynı kalır)"* — pedagojik mesaj doğrudan UI'da
2. Sürüklenebilir öğeler: aktif bölgeler için renkli chip'ler (depolarizasyon = turuncu border-left, repolarizasyon = mor), grip simgesi (⋮⋮) + bölge id + sıra numarası
3. Reset butonu (↺ Otomatik sıraya dön → t₀ sırasına geri çevirir)

**`syncChainOrder()` mantığı:** Aktif liste değiştiğinde (preset/toggle/animasyon) yeni eklenenler sona t₀ sırasında eklenir, çıkanlar kaldırılır, **öğrencinin yaptığı mevcut sıralama korunur**. `lastOrderHash` ile DOM sadece sıra değiştiğinde yeniden çiziliyor — drag-and-drop sırasında DOM bozulmasın diye kritik. HTML5 Drag and Drop API (dragstart/dragover/drop) kullanıldı; `drop-target` CSS sınıfıyla hedef chip'in sol border'ı 3→6 px'e kalınlaşır + 2 px translateX ile visual feedback.

**Pedagojik kazanım:** Chain panelindeki H vektörü (sağ panelde kalın lacivert ok) sıra değişince **değişmiyor** — kommütativite mesajı canlı. Öğrenci "RA→LA→S→RV→LVA" sırasını "LVA→S→RA→RV→LA" yapsa bile aynı H çıkıyor; yol değişti, varış noktası aynı.

### Modül 6 v1 — Hekzaksiyel ve QRS Aksı

Slayt 29'un canlı karşılığı. İki mod: *Geometri* (manuel sürükle veya |H|/α slider'ları) ve *Klinik durum* (preset butonlarıyla v4 motorunu patolojik bölge çarpanlarıyla çalıştırır).

**İlk tur preset'leri (5):**

| Preset | Klinik etiket | Aks | Lead I | Lead aVF |
|--------|---------------|-----|--------|----------|
| Normal | Sağlıklı sinüs ritmi | +41° | + | + |
| LAD | Sol ön fasiküler blok | −38° | + | − |
| RAD | Sağ ventrikül hipertrofisi | +101° | − | + |
| MI | Geçirilmiş ön yüz MI + remodeling (Aralık 2026'da yeniden kalibre) | −36° | + | − |
| Ekstrem | Ventriküler erken atım, PVC (apikal ektopik odak) | −118° | − | − |

5 preset, iki derivasyon yönteminin (Lead I + aVF işaretleri) 4 imzasını eksiksiz veriyor + aynı zonda (LAD) iki farklı mekanizma (LAD vs. MI).

**Dalga B — 3 yeni preset:** LBBB + RBBB + Hiperkalemi. Python ile frontal aks birebir kalibre edildi (QRS window 195–305 ms üzerinden ortalama vektör açısı):

| Yeni preset | Mods | Hesaplanan aks | Klinik beklenti |
|-------------|------|----------------|-----------------|
| LBBB | S:{w:0.1}, RV:{w:0.3}, LVA:{w:0.85}, LVM:{w:0.85,dir:5}, LVB:{w:0.85,dir:−25}, LVP:{w:0.85} | +27° | Normal/hafif sola ✓ |
| RBBB | RV:{w:2.2,dir:105}, LVP:{w:0.8} | +60° | Normal/hafif sağa ✓ |
| Hiperkalemi | T1:{w:2.2}, T2:{w:2.0} | +41° | Değişmez (= Normal) ✓ |

**Hiperkalemi sınırlama notu — şeffaf pedagojik hamle:** Modül 6 sadece QRS frontal aksı gösterir; hiperkaleminin klasik bulgusu T-dalgasında. Preset'in klinik not panelinde açıkça yazıyor: *"Frontal QRS aksı değişmez — Modül 6'da Normal preset'iyle birebir aynı görünür. Klasik bulgu T morfolojisindedir; Modül 7'de gözlemlenir."* Benzer şekilde LBBB ve RBBB için: *"Klasik bulgular V₁'de… ve V₆'da… — bu Modül 7'de gözlemlenir."* Modül 6 → Modül 7 geçişi klinik mantıkla köprülenmiş.

Toplam 8 preset: Normal, LAD, RAD, MI, Ekstrem, LBBB, RBBB, Hiperkalemi.

### Modül 5 v1 — Vektör Loop (VKG)

Slayt 28'in canlı karşılığı. Statik tam loop + cursor + replay; 3 renk-kodlu sub-loop (P/QRS/T); aynı klinik durum preset'leri Modül 6 ile paylaşılıyor.

**İlk tur sonuçları:** LAD'de diskordant T (QRS-T açı 102°), Ekstrem'de loop yönü tersinmesi (CW), RAD'de loop büyümesi — üçü de modelden doğal çıktı. QRS Mean açıları Modül 6'nın aks değerleriyle birebir aynı (model → modül matematiksel bağ).

**Dalga A — çift ok yön vurgusu:** Tek ok/faz → **iki ok/faz** sistemi. Yörüngenin **%30 ve %70** noktalarında yön okları (önceden sadece %55). Marker boyutları da büyütüldü:

| Marker | Eski | Yeni |
|--------|------|------|
| qrs-tip | 6×6 | 8×8 |
| p-tip, t-tip | 5×5 | 7×7 |

Akış yönü iki kez vurgulandığı için "CCW akıyor" mesajı net. Ekstrem preset'inde QRS loop'u CW'ye döndüğünde ters yönlü iki ok dramatik kontrast oluşturuyor — sinüs vs. non-sinüs ritim ayrımının görsel sinyali güçlendi.

### Modül 4 v1 — Kardiyak Döngü (Sprint 1 kritik iş)

Ana deneyimin "animasyon" yarısı (slayt 19–27). İlk sürümde pratik akışı `ekg_mockup_v4.html`'i (çekirdek motor mockup'ı) iframe ediyordu — öğrenci "Modül 4"e tıklayınca karşısına geliştirici notu + v4 parametre tablosu çıkıyordu. Öğrenciye konuşan modül UI'ı yoktu.

**Sprint 1 modülizasyonu:** `ekg_module4_v1.html` olarak yeniden doğdu. Çekirdek motor (regions, dipole, env, project, kalp/frontal/EKG çizimi, hız slider'ı) dokunulmadı; sadece kabuk öğrenci diline çevrildi.

**Değişiklikler:**
- **Header:** "Modül 4 — Kardiyak döngü" + 3 cümlelik pedagojik intro (*"Kalp tek bir vektör değil — her an değişen bir vektör..."*)
- **"v3'ten farklar" geliştirici notu çıkarıldı**
- **Faz zıplama satırı (yeni) — 7 buton:** P başı (5 ms) · P zirve (55) · Q (207) · R zirve (240) · S (282) · T başı (380) · T zirve (497). Faz rengiyle kodlu (P coral, QRS turuncu, T mor). Tıklayınca animasyon durur, slider o değere atlar, buton kısa süreli aktif vurgusu alır. Oynat/sıfırla/slider'a dokununca vurgu temizlenir.
- **Genişletilmiş faz paneli:** Eski tek satırlık "Faz: ..." yerine üç parçalı bant — sol kenar faza göre renk değiştiriyor (coral/kırmızı-turuncu/mor/gri), büyük faz adı, mikro-açıklama (örn. T için *"ventriküler repolarizasyon — epikardiyumdan endokardiyuma"* — yansıtma Q2'nin anahtar kavramı), sağda zaman
- **Bölge parametreleri tablosu `<details>` içine katlandı** (varsayılan kapalı, başlıkta "meraklı olanlar için referans tablo")
- **Footer modül dilinde**

**Pedagojik destek:** Yansıtma soruları *"Q dalgası sırasında dipol hangi yöne bakıyor?"* ve *"T dalgası süresince dipol R zirvesindekiyle aynı yönde mi?"* — artık öğrenci el yordamıyla t-slider'da aramak zorunda değil, Q butonuna tıklayıp dipolü Q konumunda dondurup inceler.

**Pratik dosyası entegrasyonu:** `vekg_hub_practice_v1.html`'de Modül 4 iframe path'i `ekg_mockup_v4.html` → `ekg_module4_v1.html` olarak güncellendi. Eski mockup v4 çekirdek motor arşivi olarak yerinde duruyor.

### Modül 7 v1 — 12 Derivasyon ve 3 Ortogonal Düzlem

Slayt 30–31. v4 motoruna her bölge için **Hz (anterior+/posterior−) bileşeni** eklendi; frontal düzlem bilgisi (ve v4 kalibrasyonu) tamamen korundu. V(t) = Hx·vx + Hy·vy + Hz·vz.

**İlk tur başarıları:** Einthoven yasası ε = 2.2×10⁻¹⁶ (kayan-nokta sıfır); V₁ paterni rS (ilk r +0.124 → derin S −0.314); V₆ qR (ilk q −0.137 → R +0.443); T V₁'de hafif negatif, V₆'da pozitif.

**Sprint 1 kritik iş — klinik durum sistemi:** İlk sürümde Modül 7 tek-state (sadece Normal) idi. Mehmet (MI)/Fatma (LAD)/Selin (ektopik) hastalarını seçen öğrenci Modül 7'ye gelince hastasını göremiyordu, V₁ Normal'a göre değişti mi sorusu cevapsız kalıyordu — pratik akışının **en kritik deliği**.

**Değişiklikler:**
- **REGIONS array'ine `id` eklendi** (RA, LA, S, RV, LVA, LVM, LVB, LVP, T1, T2 — Modül 5/6 ile birebir eşleşme)
- **`dip(t)` → `dip(t, mods)` refactor** — w (çarpan) ve dir (replacement) destekli, Modül 5/6 ile aynı imza
- **`recompute(mods)` fonksiyonu** — tüm precomputed arrayler (AHX/AHY/AHZ/TR_F/TR_H) yeniden hesaplanabilir
- **`rebuildAllPanels()`** — 5 SVG'yi temizleyip yeniden çiziyor (3 VCG + 2 ECG)
- **Y-ölçeği sabit (pedagojik karar):** YSF ve YSH **ilk yüklemede Normal preset'ten hesaplanıyor, preset değiştiğinde sabit kalıyor** (Modül 5 mantığının birebir kopyası). Öğrenci RAD seçtiğinde V₁'in büyüdüğünü, MI seçtiğinde V₂-V₄'te R'lerin küçüldüğünü görsel olarak okuyabiliyor — yoksa hepsi aynı boyda görünür, klinik genlik imzaları kaybolurdu.
- **Preset bar** (5 buton: Normal/LAD/RAD/MI/Ekstrem) stage panelinin altında
- **Klinik not paneli** — her preset için V₁-V₆ üzerine vurgu yapan açıklama
- **Animasyon değişkeni** `t` → `currentT` olarak yeniden adlandırıldı (preset değişiminde anlık t korunsun diye)

**Klinik kalıplar (Python ile birebir hesaplandı — QRS window 195–305 ms):**

| Preset | Aks | V₁ R/S | V₃ R/S | V₅ R/S | Klinik imza |
|--------|-----|--------|--------|--------|-------------|
| Normal | +41° | +0.14/−0.33 | +0.44/−0.03 | +0.65/−0.12 | Klasik R progresyonu |
| LAD | −38° | +0.11/−0.83 | — | +1.11/−0.11 | — |
| **RAD** | +101° | **+0.72**/−0.25 | — | +0.33/**−0.60** | V₁ baskın R + V₅ derin S (RVH) |
| **MI** | −36° | +0.14/−0.33 (değişmez) | +0.44→**+0.21** | +0.45/−0.12 | V₂–V₄ R kaybı (yarıya) |
| Ekstrem | −118° | +0.36/−0.07 | +0.03/−0.24 | +0.05/−0.49 | V₁ pozitif, V₄–V₆ derin S |

Yansıtma sorularına doğrudan cevap üretiyor.

**Dalga A — Katlanabilir parametre tablosu:** Modül 4 ile aynı pattern — `.params` div'i `<details>` elementine çevrildi. Başlık: *"Bölge parametreleri — v4 + Hz bileşeni · meraklı olanlar için referans"*. Varsayılan kapalı; summary'de ▸→▾ rotasyon animasyonu. Öğrenci 12-derivasyon ana akışında dikkat dağıtıcı parametrelerle karşılaşmıyor.

---

## 8. Teknik kararlar

| Karar | Seçim | Gerekçe |
|-------|-------|---------|
| Platform | Standalone HTML + JS + SVG | Kurulum yok, sınıfta projeksiyondan çalışır |
| Tipografi | Spectral (başlık) + IBM Plex Sans (gövde) + IBM Plex Mono (sayı) | Akademik ton |
| Renk paleti | Sıcak nötr ana + koyu coral vurgu + lacivert | Tıbbi/akademik |
| Repol. ayrımı | Mor renk paleti | Depolarizasyondan görsel ayrım |
| Lead ayrımı (Modül 3) | Altın / terrakota / zeytin | Üç derivasyonu birbirinden ayırt etmek |
| Yörünge çözünürlüğü | 401 örnek / cycle | Smooth render, hesap maliyeti düşük |
| Aktivasyon zarfı | sin² bump | Bounded, smooth, sonlu destek |
| Modül 1 voltaj modelleri | 3 mod (yön / ideal dipol / sonlu dipol) | Pedagojik karşılaştırma; makroskopik dipol soyutlamasının meşruiyeti |
| Modül 5/6/7 mods şeması | `{id: {w, dir}}` haritası, ortak `dip(t, mods)` | Üç modülde klinik durum tutarlılığı matematiksel |
| Modül 7 Y-ölçeği | Normal'den sabit kalibre | Patolojik amplitüd farkları görsel olarak okunabilir |
| Hız slider spec | 0.1–1.0, step 0.1, default 0.5 | Sadece yavaşlatma; pedagojik olarak varsayılan yarı hız |

---

## 9. Mevcut dosyalar (Ekim 2026 güncel paket)

**Çekirdek motor (arşiv + aktif):**
- `ekg_mockup_v1.html` — 7 bölgeli ilk model (arşiv)
- `ekg_mockup_v2.html` — 10 bölgeli, loop sorunları çözüldü (arşiv)
- `ekg_mockup_v3.html` — klinik kalibrasyon QRS 93 ms (arşiv)
- `ekg_mockup_v4.html` — görsel süre kalibrasyonu (arşiv; artık pratikte iframe edilmiyor, Modül 4 modülize edildi)

**Modül dosyaları (hepsi v1 güncel):**
- `ekg_module1_v1.html` — **3 voltaj modeli (yön / ideal dipol / sonlu dipol) + canlı V etiketi + marching squares konturları**
- `ekg_module2_v1.html` — **lokal → toplam dipol + manuel sürükle-bırak sıralama widget'ı**
- `ekg_module3_v1.html` — **Einthoven üçgeni + anatomik detay katmanı (klavikula/sternum/kostalar/kalp)**
- `ekg_module4_v1.html` — **modülize UI + 7 faz zıplama butonu + katlanabilir referans tablo** (yeni, mockup v4'ten modülize edildi)
- `ekg_module5_v1.html` — **VKG loop + çift ok yön vurgusu (%30 ve %70) + 5 klinik durum**
- `ekg_module6_v1.html` — **hekzaksiyel + 8 klinik durum (Normal/LAD/RAD/MI/Ekstrem/LBBB/RBBB/Hiperkalemi)**
- `ekg_module7_v1.html` — **12-derivasyon + 5 klinik durum sistemi + katlanabilir parametre tablosu**

**Pratik portalı:**
- `vekg_hub_opening_v1.html` — açılış: 4-adımlı flow (hoş geldin → kimlik → hasta seçimi → onay)
- `vekg_hub_practice_v1.html` — ana pratik: header + sidebar (7 modül + kapanış) + iframe + yansıtma paneli (Modül 4 iframe path Sprint 1'de `ekg_module4_v1.html`'e yönlendirildi)
- `vekg_hub_export_v1.html` — klinik portföy çıktısı

**Toplam 11 dosya** (modüller + hub + proje notları) + `index.html` (açılışa yönlendirir) + `vekg_test_bank.js` (ön/son test bankası ve bileşeni) + `fonts/` klasörü (yerel yazı tipleri, internet gerekmez). Hoca kılavuzu ve yanıt anahtarı ayrı bir Claude belgesi olarak tutuluyor.

---

## 10. Açık konular ve sonraki adımlar

### Tamamlanan
- [x] Çekirdek motor v3 klinik kalibrasyonu (QRS 116 → 93 ms, Q/R Lead I 0.41 → 0.21)
- [x] Çekirdek motor v4 görsel süre kalibrasyonu (P/T/QT klinik normalde)
- [x] Modül 3 v1 — Einthoven üçgeni (anlık)
- [x] Modül 1 v1 — dipol ve voltmetre (iki düzeltme turu)
- [x] Modül 2 v1 — lokal → toplam dipol
- [x] Modül 6 v1 — hekzaksiyel & QRS aksı (4 patoloji + MI)
- [x] Modül 5 v1 — vektör loop (VKG) (aynı 5 klinik durum)
- [x] Modül 7 v1 — 12 derivasyon & 3 ortogonal düzlem (sadece Normal, Sprint 1'de klinik durum eklendi)
- [x] Görsel ve animasyon iyileştirmeleri (post-Modül 7): VKG scale ↑, ECG hibrit, hız slider
- [x] Pratik portalı (3-dosyalı hub + localStorage seans katmanı)
- [x] MI klinik durumu Modül 5 ve 6'da (Mehmet için kompansatuar remodeling)
- [x] Pratik ekranında iframe entegrasyonu
- [x] Türkçe rötuş hub dosyalarında

### Sprint 1 — Akademik kurul kritik delikleri (Ekim 2026)
- [x] **Modül 4 modülizasyonu** — `ekg_mockup_v4.html` → `ekg_module4_v1.html`. Öğrenciye konuşan UI, 7 faz zıplama butonu, katlanabilir referans tablo, pedagojik intro, geliştirici notu kaldırıldı. Pratik dosyası iframe path güncellendi.
- [x] **Modül 7'ye klinik durum sistemi** — REGIONS array'inde id'ler, `dip(t, mods)` refactor, 5 preset (Normal/LAD/RAD/MI/Ekstrem), preset değişince `recompute(mods)` + `rebuildAllPanels()`, sabit Y-ölçeği, klinik not paneli. Pratikteki Mehmet/Fatma/Selin Modül 7 soruları artık cevaplanabilir.
- [x] **Hız slider spec harmonizasyonu** — 4 modülde (3, 4, 5, 7): 0.25–2.0/default 1.0 → **0.1–1.0, step 0.1, default 0.5** (sadece yavaşlatma, pedagojik yarım hız varsayılan). Modül 1/2/6 statik — slider yok, dokunulmadı.

### Sprint 2 — Akademik kurul polish (Ekim 2026)

**Dalga A (yapısal cila):**
- [x] **Modül 7 katlanabilir parametre tablosu** — Modül 4 ile aynı `<details>` pattern'i
- [x] **Modül 1 canlı V etiketi** — prob'un yanında dinamik "+0.72 mV" etiketi (pozitif/negatif/sıfır renk kodlu)
- [x] **Modül 5 çift ok yön vurgusu** — tek ok (%55) → iki ok (%30, %70) + marker boyutu artışı

**Dalga A ekstra (Prof. Yaraş geri bildirimi):**
- [x] **Modül 1 3. voltaj modeli: Sonlu dipol** — V = k·(1/r₊ − 1/r₋), gerçek iki nokta yük. Marching squares algoritması (74×56 grid, 10 kontur seviyesi), ikinci formül kartı, Python ile birebir sayısal doğrulama.

**Dalga B (tasarım kararlı polish):**
- [x] **Modül 2 manuel sürükle-bırak sıralama** — `chain-order` widget, HTML5 Drag and Drop API, `syncChainOrder()` + `renderChainOrder()` DOM hash guard, reset butonu. Kommütativite mesajı doğrudan UI'da.
- [x] **Modül 6 3 yeni preset** — LBBB (+27°), RBBB (+60°), Hiperkalemi (+41°, = Normal). Toplam 8 preset. Hiperkalemi/LBBB/RBBB için **"Modül 7'de gözlemlenir"** şeffaf köprü notu.
- [x] **Modül 3 anatomik detay katmanı** — klavikulalar, sternum (sternal angle ile), 5 çift kosta, anatomik konumda kalp (opacity 0.32–0.55). Pedagojik vurgu Einthoven üçgeninde kalıyor.

### Aralık 2026 — Denetim ve düzeltme turu (7 Aralık 2026)

**Kök sorun:** Proje bilgi tabanındaki HTML dosyaları Mayıs sürümünde kalmıştı; 2 Ekim'de üretilen Sprint 1/2 dosyalarından yalnızca Modül 4 ve VEKG.md projeye yüklenmişti. Ekim dosyaları kullanıcının İndirilenler klasöründen geri alındı ve bu turun temeli yapıldı. Ders: her turun sonunda güncel dosyaların tamamı proje bilgi tabanına yazılmalı.

**Klinik düzeltmeler:**
- [x] **MI yeniden kalibre edildi.** Önceki parametreler (`LVM 0.2, LVB 1.4, LVP 2.0`) aksı −18.5°'ye (normal zon) koyuyordu; açılış, Modül 5/6 ve portföy ise "LAD zonu" diyordu. Yeni parametreler `LVA 0, LVM 0.1, LVB 1.4, LVP 3.0` → aks **−36°** (Modül 6'da LAD olarak doğrulandı), QRS loop maks 0.67 mV. Modül 5, 6, 7'de birlikte değişti.
- [x] **Modül 7 MI metni ölçüme göre düzeltildi.** Model V₁'i değiştirmiyor ve patolojik Q üretmiyor; metin artık "V₂–V₄'te R yaklaşık yarıya iner, Q dalgası bu modelde canlandırılmaz" diyor.
- [x] **Ekstrem = PVC.** Selin senaryosu (tek erken atım) ile uyum için Modül 5/6/7'de "Ventriküler taşikardi" başlığı "Ventriküler erken atım (PVC)" oldu; portföydeki Selin metninden açılışta olmayan presenkop/Holter ayrıntısı çıkarıldı.
- [x] **Örnek (demo) Ahmet portföyü modül çıktılarıyla hizalandı:** QRS-T açısı ~115° diskordant → **38° konkordan**; Modül 2 LVA kapatma "yarıya" → **dörtte birine (1.18 → 0.33 mV)**; septum yönü "sağ-aşağı" → **hastanın sağı-yukarı (−130°)**; Modül 1'deki 1/r² ifadesi kaldırıldı; Modül 3 yanıtları açılarla netleştirildi.
- [x] Modül 2 Q dalgası notu: "sola-yukarı" (ekran yönü) → "hastanın sağına ve yukarı (ekranda sol-üst)".
- [x] Terim birliği: COPD → KOAH, discordans → diskordans.
- [x] Modül 3 hız slider'ı diğerleriyle eşitlendi (0.1–1.0, varsayılan 0.5) — Sprint 1'de atlanmıştı.

**Modül 1 — voltaj modelleri düzeltmesi (7 Aralık 2026, Prof. Yaraş gözlemi):**
- [x] **İdeal dipol modu 2B çizgi dipolden (1/r) 3B nokta dipole (1/r²) çevrildi:** V = |H|·cos θ·(r_ref/r)². Önceki 1/r yasası sonlu dipolün uzak alanıyla (1/r²) uyuşmuyordu; "sonlu dipol uzakta ideal dipole yaklaşır" iddiası bu yüzden geçersizdi. Şimdi 240 px'te ideal 0.84 / sonlu 0.83 mV, 330 px'te 0.44 / 0.43 mV. Eş-potansiyeller teğet çemberler yerine r = r_ref·√(|H|·cos θ / V) kapalı lobları; seviyeler sonlu dipolle aynı (±0.2, 0.5, 1, 2, 4 mV). Düğme etiketi "V = (H · r̂) / r²".
- [x] **Formül kartı:** "(r_ref/|r|)²" yazıyordu ama hesap karesiz yapılıyordu; artık ikisi de kareli.
- [x] **Yön modu (V = H · r̂) uzaklığı yok sayar;** çizdiği radyal çizgiler gerçek eş-potansiyel değildir. Bu modda onay kutusunun adı "Eşit okuma yönleri (cos θ sabit)" oldu ve açılınca "gerçek eş-potansiyeller için diğer modlara geç" notu görünüyor. Diğer modlarda ad "Eş-potansiyel eğriler".
- [x] Yanıt anahtarı ve örnek portföydeki Modül 1 Q2 yanıtı 1/r² ile güncellendi.

**Ön test ve son test (7 Aralık 2026):**
- [x] `vekg_test_bank.js` (yeni, ortak dosya): 10 soruluk banka (M1, M2, M4, M5'ten birer; M3, M6, M7'den ikişer), puanlama, 0/1 sonuç kodu, Hake normalize kazancı ve test arayüzü. Açılış, pratik ve portföy sayfaları bu dosyayı yükler; sorular tek yerde tutulur.
- [x] Ön test kimlik ekranından sonra, hasta seçiminden önce (hasta kartlarındaki ipuçları aks sorularını ele verdiği için). Açılış artık 5 adım.
- [x] Son test kapanış sentezinden sonra: aynı sorular, karışık sırayla (öğrenci numarasından türetilen tohumla). Seçeneklerin sırası her iki testte de karışık. İki test de gönderilince kilitlenir.
- [x] Her sorudan sonra güven düzeyi: Tahmin ettim / Biraz eminim / Eminim.
- [x] Sonuç ekranı: ön/son puan, kazanç g = (son − ön) / (10 − ön), madde madde karşılaştırma, doğru yanıt ve açıklama. Doğru yanıtlar ancak son testten sonra görünür.
- [x] Portföyde "Ön test · Son test" bölümü ve sonuç kodu.
- [x] **PDF dosya adı sonuç kodunu taşır:** `VEKG_<numara>_<Ad>_<Soyad>_<ön test kodu>_<son test kodu>`. Kodlar 10 haneli 0/1 dizileri (soru 1→10); yapılmamış test `xxxxxxxxxx`. PDF / Yazdır düğmesi yazdırma öncesinde sayfa başlığını bu ada çeviriyor (tarayıcılar başlığı dosya adı olarak önerir). HTML yedeği de aynı adla iner.
- [x] Portföyler öğrencilerin e-postasıyla toplanıyor; adres sistemde kayıtlı değil (herkese açık sitede spam riskinden dolayı vazgeçildi). Firebase/Firestore'a geçiş bu dönem için ertelendi (süre ve KVKK yurt dışı aktarım koşulları).

**Seans mantığı:**
- [x] Açılış sayfası kayıtlı seansı algılar: "Devam eden bir seansın var" kartı (devam et / yeni seans başlat); yanıt varsa silmeden önce onay ister.
- [x] Demo modunda (açılış atlanınca) hiçbir şey kaydedilmez; pratik sayfasında sarı uyarı bandı görünür.
- [x] Seans başlangıç zamanı korunuyor; portföy kapağındaki tarih seans tarihidir.
- [x] Son açık modül ve görünüm (modül/kapanış) kaydediliyor; öğrenci kaldığı yerden devam eder.
- [x] Pratik, Modül 5/6/7'yi hastanın klinik durumuyla açar (`?durum=rad|lad|mi|extreme`); Modül 6 otomatik olarak klinik durum moduna geçer.
- [x] Türkçe ek: `{{patient}}'in` → Ahmet'in / **Fatma'nın** / Mehmet'in / Selin'in.
- [x] Portföy HTML dosya adı öğrenci numarasını içerir; çıktı sayfasında teslim notu var. Kullanılmayan `moduleDescriptions` kaldırıldı.

**Erişim ve dağıtım:**
- [x] Telefon (≤760 px) düzeni: tüm sayfalarda yatay taşma 0 px (önce Modül 7'de 325 px). Pratik sayfasında modül listesi yatay şeride dönüşür, panel alt alta dizilir.
- [x] Yazı tipleri yerel: `fonts/fonts.css` + 22 woff2 (Spectral, IBM Plex Sans/Mono; latin + latin-ext, Türkçe karakterler dahil; SIL OFL). Google Fonts bağlantısı kaldırıldı, paket internetsiz çalışır.
- [x] `index.html` eklendi; paket tek bir web adresinden açılabilir.
- [x] Hoca kılavuzu + yanıt anahtarı + puanlama önerisi (ayrı belge).

### Sprint 2 — Dalga C (kapsam dışı)
- [—] **Modül-içi state persistance** — Aralık 2026'da Prof. Yaraş'ın kararıyla gerek görülmedi; modül değişince ayarlar sıfırlanır, yanıtlar korunur. Eski kapsam notu: — modüllerin kendi state'lerini (slider pozisyonu, açık preset, faz butonu seçimi, chain sıralaması, mod toggle, vb.) localStorage'a yazması. Modüller arası geçişlerde durumun korunması. Scope kararı gerekiyor: hangi state'ler saklanacak? Hasta değişince reset mi? Preset değişikliği de autosave mi?

### Orta vadeli
- [ ] Modül 4 tam üretim UI'ı (v4 mockup'tan üretim arayüzüne — derivasyon paneli, faz vurgulamaları, kontrol setinin yeniden düzeni)
- [ ] Patoloji modu genişlemesi: tüm modüllerde yeni durumlar (anterior MI akut, hasar akımı ST elevasyonu, Brugada paterni, vb.)
- [ ] Modül 6 ek "aynı zon, farklı etiyoloji" preset'leri (Sol arka fasiküler blok → RAD, vs.)

### Uzun vadeli
- [ ] Modül 5: 3D VKG (frontal + sagittal + transvers)
- [ ] Modül 6: öğrenci pratiği için aks hesabı modu
- [ ] Sınıf yöneticisi modu (öğretmen kontrol, öğrenciler senkron izlem)

---

## 11. Referanslar

### Birincil kaynak
- Yaraş, N. (2022). *Kalp Dipolü ve Einthoven Üçgeni*. Akdeniz Üniversitesi Tıp Fakültesi ders sunumu.

### Literatür
- Jin et al. (2012). *Advances in Physiology Education* — Einthoven üçgeninin pil + voltmetre ile fiziksel demonstrasyonu.
- ECGSIM (Radboud University, Nijmegen) — referans eğitsel EKG simülatörü.
- ScienceDirect, *Vectorcardiography overview* — VKG loop morfolojisi, kapalı loop özelliği.
- AHA *Circulation: Arrhythmia and Electrophysiology* — ventriküler repolarizasyonun uzaysal haritası.
- *Quantitative Assessment of Vectorcardiographic Loop Morphology* — QRS loop yuvarlaklığı, düzlemselliği, rotasyon açıları.
- StatPearls *ECG T Wave* — T dalgası genel referans.

---

*Bu belge, simülatörün gelişim sürecinin yaşayan kaydıdır. Parametre setinde, mimaride veya modül davranışlarında değişiklik olduğunda güncellenir. Son güncelleme: 7 Aralık 2026 — denetim ve düzeltme turu (MI −36°, PVC, seans koruması, telefon düzeni, yerel yazı tipleri, hoca kılavuzu). Önceki: 2 Ekim 2026 — Sprint 1 (M4 modülize, M7 klinik durum, hız harmonize) + Sprint 2 Dalga A (M7 katlanabilir, M1 V etiketi + sonlu dipol modu, M5 çift ok) + Dalga B (M2 sürükle-bırak, M3 anatomi, M6 LBBB/RBBB/Hiperkalemi) tamamlandı; Dalga C (modül-içi state persistance) bekliyor.*
