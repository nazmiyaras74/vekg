/* ============================================================
   VEKG Pratiği — Ön test / Son test ortak bileşeni
   Tek kaynak: soru bankası, puanlama, sonuç kodu ve test arayüzü.
   Açılış (ön test), pratik (son test + sonuç) ve portföy sayfaları
   bu dosyayı <script src="vekg_test_bank.js"> ile yükler.
   ============================================================ */
(function () {
  'use strict';

  // ---------- Soru bankası ----------
  // Sonuç kodunun bit sırası her zaman id sırasıdır (1 → 10),
  // soruların ekranda hangi sırayla gösterildiğinden bağımsızdır.
  const QUESTIONS = [
    { id: 1, modul: 1, kisa: `Dik konumdaki prob`,
      soru: `Bir dipolün eksenine tam dik (90°) doğrultuda duran bir prob ne okur?`,
      secenekler: [
        { id: 'a', t: `Maksimum pozitif` },
        { id: 'b', t: `Maksimum negatif` },
        { id: 'c', t: `Sıfır` },
        { id: 'd', t: `Probun uzaklığına göre pozitif ya da negatif` }
      ],
      dogru: 'c',
      aciklama: `Okuma, dipolün prob yönüne izdüşümüdür (cos θ). θ = 90° iken cos θ = 0; uzaklık değişse de işaret değişmez.` },

    { id: 2, modul: 2, kisa: `Toplam dipolün oluşumu`,
      soru: `Kalbin bir andaki toplam dipol vektörü (H) nasıl oluşur?`,
      secenekler: [
        { id: 'a', t: `O anda en büyük bölgenin dipolüne eşittir` },
        { id: 'b', t: `O anda aktif olan bölgelerin lokal dipollerinin vektörel toplamıdır` },
        { id: 'c', t: `Bölgelerin dipol büyüklüklerinin yön gözetmeksizin toplamıdır` },
        { id: 'd', t: `Sinüs düğümünden apekse uzanan, zamanla değişmeyen bir vektördür` }
      ],
      dogru: 'b',
      aciklama: `H(t) = Σ wᵢ · d̂ᵢ · gᵢ(t). Hem büyüklük hem yön toplanır; zıt yönlü katkılar birbirini kısmen siler ve H her an değişir.` },

    { id: 3, modul: 3, kisa: `Einthoven yasası`,
      soru: `Bir anda Lead I = +0.3 mV ve Lead III = +0.6 mV ölçülüyor. Lead II kaçtır?`,
      secenekler: [
        { id: 'a', t: `+0.3 mV` },
        { id: 'b', t: `+0.9 mV` },
        { id: 'c', t: `−0.3 mV` },
        { id: 'd', t: `+0.45 mV` }
      ],
      dogru: 'b',
      aciklama: `Einthoven yasası: V(I) + V(III) = V(II). 0.3 + 0.6 = 0.9 mV. Ortalama almak (+0.45) ya da çıkarmak (+0.3) yaygın hatalardır.` },

    { id: 4, modul: 3, kisa: `En büyük okuma`,
      soru: `Dipol vektörü +60° yönündeyse en büyük pozitif okuma hangi derivasyonda görülür?`,
      secenekler: [
        { id: 'a', t: `Lead I` },
        { id: 'b', t: `Lead II` },
        { id: 'c', t: `Lead III` },
        { id: 'd', t: `Üçü eşittir` }
      ],
      dogru: 'b',
      aciklama: `Lead II'nin ekseni +60°'dedir; dipolle aynı yöndeki derivasyon en büyük izdüşümü verir (cos 0° = 1). Lead I ve Lead III dipolle 60° açı yapar, ikisi de yarı değeri okur.` },

    { id: 5, modul: 4, kisa: `T dalgasının işareti`,
      soru: `Normal EKG'de T dalgasının çoğu derivasyonda pozitif olmasının nedeni nedir?`,
      secenekler: [
        { id: 'a', t: `Repolarizasyon depolarizasyonla aynı sırada (endokarttan epikarda) ilerler` },
        { id: 'b', t: `Repolarizasyon ters sırada (epikarttan endokarda) ilerler; yük de ters olduğundan dipol yönü depolarizasyondakiyle aynı kalır` },
        { id: 'c', t: `T dalgasını atriyumların repolarizasyonu üretir` },
        { id: 'd', t: `Repolarizasyonda dipol oluşmaz; T dalgası elektrotlardan kaynaklanır` }
      ],
      dogru: 'b',
      aciklama: `İki terslik birbirini dengeler: yayılma yönü ters, yük işareti ters. Sonuçta dipol depolarizasyondakiyle aynı yöne bakar ve T, R ile aynı işarette görünür.` },

    { id: 6, modul: 5, kisa: `VKG loop'u`,
      soru: `Vektörkardiyogramdaki (VKG) QRS loop'u neyi gösterir?`,
      secenekler: [
        { id: 'a', t: `Dipol vektörünün ucunun QRS süresince çizdiği yolu` },
        { id: 'b', t: `Dipolün büyüklüğünün zamana karşı grafiğini` },
        { id: 'c', t: `Lead I ve aVF trasesinin üst üste çizilmiş hâlini` },
        { id: 'd', t: `Kalpteki ileti yollarının anatomik haritasını` }
      ],
      dogru: 'a',
      aciklama: `Loop, H(t)'nin ucunun izidir. Zaman ekseni yoktur; yönü (saat yönü / tersi), büyüklüğü ve eğimi klinik bilgi taşır.` },

    { id: 7, modul: 6, kisa: `Lead I + / aVF −`,
      soru: `Ortalama QRS vektörü Lead I'de pozitif, aVF'de negatif. Aks için ne söylenebilir?`,
      secenekler: [
        { id: 'a', t: `0° ile +90° arasındadır; normal akstır` },
        { id: 'b', t: `0° ile −90° arasındadır; Lead II de negatifse sol aks sapmasıdır` },
        { id: 'c', t: `+90° ile 180° arasındadır; sağ aks sapmasıdır` },
        { id: 'd', t: `−90° ile 180° arasındadır; ekstrem akstır` }
      ],
      dogru: 'b',
      aciklama: `Lead I + ise vektör sol yarıda, aVF − ise üst yarıda: 0° ile −90° arası. 0° ile −30° hâlâ normal sayıldığı için ayrımı Lead II yapar.` },

    { id: 8, modul: 6, kisa: `Kütle ve aks`,
      soru: `Sağ ventrikülün kütlesi belirgin artarsa (sağ ventrikül hipertrofisi) ortalama QRS aksı hangi yöne kayar?`,
      secenekler: [
        { id: 'a', t: `Sola ve yukarı` },
        { id: 'b', t: `Sağa ve aşağı` },
        { id: 'c', t: `Değişmez; aks yalnızca ileti sırasına bağlıdır` },
        { id: 'd', t: `Sola ve aşağı` }
      ],
      dogru: 'b',
      aciklama: `Kütlesi artan bölgenin dipole katkısı büyür; toplam vektör o bölgeye doğru döner. RV sağ-aşağıda olduğundan aks sağa kayar (sağ aks sapması).` },

    { id: 9, modul: 7, kisa: `V₁'de rS paterni`,
      soru: `Normal bir EKG'de V₁'de küçük r ve derin S görülmesinin nedeni nedir?`,
      secenekler: [
        { id: 'a', t: `V₁ sağ-önde durur; ventrikül kütlesinin çoğu sola-arkaya depolarize olduğu için vektör V₁'den uzaklaşır` },
        { id: 'b', t: `V₁ sol ventrikülün tam üzerindedir` },
        { id: 'c', t: `V₁ yalnızca atriyumların aktivitesini görür` },
        { id: 'd', t: `Derin S dalgasını septumun depolarizasyonu üretir` }
      ],
      dogru: 'a',
      aciklama: `Küçük r, septumun V₁'e doğru erken depolarizasyonundan; derin S ise baskın sol ventrikülün V₁'den uzaklaşan aktivasyonundan gelir.` },

    { id: 10, modul: 7, kisa: `Prekordiyal düzlem`,
      soru: `Prekordiyal derivasyonlar (V₁–V₆) kalp vektörünün hangi düzlemdeki bileşenlerini ölçer?`,
      secenekler: [
        { id: 'a', t: `Frontal düzlem (sağ–sol, yukarı–aşağı)` },
        { id: 'b', t: `Horizontal düzlem (sağ–sol, ön–arka)` },
        { id: 'c', t: `Sagittal düzlem (ön–arka, yukarı–aşağı)` },
        { id: 'd', t: `Yalnızca yukarı–aşağı bileşen` }
      ],
      dogru: 'b',
      aciklama: `Ekstremite derivasyonları frontal düzlemi, göğüs derivasyonları horizontal düzlemi görür. İkisi birlikte vektörün üç boyutlu yönünü verir.` }
  ];

  const CONF = ['Tahmin ettim', 'Biraz eminim', 'Eminim'];

  // ---------- Puanlama ve sonuç kodu ----------
  function isCorrect(q, result) {
    return !!(result && result.answers && result.answers[q.id] === q.dogru);
  }
  function score(result) {
    if (!result) return null;
    return QUESTIONS.filter(q => isCorrect(q, result)).length;
  }
  // 10 haneli 0/1 kodu, soru id sırasıyla. Test yoksa null.
  function bits(result) {
    if (!result) return null;
    return QUESTIONS.map(q => (isCorrect(q, result) ? '1' : '0')).join('');
  }
  // Hake normalize kazancı: (son − ön) / (maks − ön)
  function gain(pre, post) {
    const a = score(pre), b = score(post), n = QUESTIONS.length;
    if (a === null || b === null) return null;
    if (a === n) return null;
    return (b - a) / (n - a);
  }

  // ---------- Tekrarlanabilir karıştırma ----------
  function seedFrom(str) {
    let h = 2166136261;
    for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffled(arr, rand) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // ---------- Stil (bir kez eklenir) ----------
  const CSS = `
  .vt-q { background:#fff; border:1px solid #E8E3D7; border-radius:4px; padding:16px 18px; margin-bottom:12px; }
  .vt-q.done { border-left:3px solid #6B2C1A; }
  .vt-num { font-family:'IBM Plex Mono',monospace; font-size:11px; color:#6B2C1A; letter-spacing:.08em; margin-bottom:4px; }
  .vt-stem { font-size:14px; line-height:1.55; color:#2C2C2A; margin-bottom:10px; }
  .vt-opts { display:flex; flex-direction:column; gap:6px; }
  .vt-opt { text-align:left; font:inherit; font-size:13.5px; line-height:1.45; padding:9px 12px; background:#FAF8F3; color:#2C2C2A;
            border:1px solid #C8C0A8; border-radius:3px; cursor:pointer; display:flex; gap:10px; align-items:flex-start; }
  .vt-opt:hover { border-color:#C97052; background:#FAECE7; }
  .vt-opt.sel { border-color:#6B2C1A; background:#FAECE7; box-shadow:0 0 0 1px #6B2C1A; }
  .vt-opt .vt-l { font-family:'IBM Plex Mono',monospace; font-weight:500; color:#6B2C1A; flex:none; }
  .vt-conf { display:none; margin-top:10px; padding-top:10px; border-top:1px dashed #E8E3D7; align-items:center; gap:8px; flex-wrap:wrap; }
  .vt-conf.show { display:flex; }
  .vt-conf .vt-cl { font-family:'Spectral',serif; font-style:italic; font-size:12.5px; color:#6B6B65; margin-right:4px; }
  .vt-cbtn { font:inherit; font-size:12.5px; padding:6px 12px; border:1px solid #C8C0A8; background:#fff; border-radius:999px; cursor:pointer; color:#6B6B65; }
  .vt-cbtn.sel { background:#2E2C6B; border-color:#2E2C6B; color:#fff; }
  .vt-foot { display:flex; justify-content:space-between; align-items:center; gap:12px; margin-top:18px; flex-wrap:wrap; }
  .vt-prog { font-family:'IBM Plex Mono',monospace; font-size:12px; color:#9A9A92; }
  .vt-note { font-family:'Spectral',serif; font-style:italic; font-size:13px; color:#6B6B65; background:#FFF8E5;
             border-left:2px solid #E8D89C; padding:8px 12px; border-radius:2px; margin-bottom:16px; }
  .vt-done { background:#fff; border:1px solid #E8E3D7; border-left:3px solid #5A7340; border-radius:4px; padding:16px 18px; }
  .vt-done b { color:#5A7340; }
  .vt-cards { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:12px; margin:6px 0 18px; }
  .vt-card { background:#fff; border:1px solid #E8E3D7; border-radius:3px; padding:12px 14px; }
  .vt-card .k { font-family:'Spectral',serif; font-style:italic; font-size:12px; color:#9A9A92; }
  .vt-card .v { font-family:'IBM Plex Mono',monospace; font-size:22px; color:#6B2C1A; font-weight:500; }
  .vt-card .v small { font-size:13px; color:#9A9A92; }
  .vt-table { width:100%; border-collapse:collapse; font-size:13px; }
  .vt-table th { text-align:left; font-family:'Spectral',serif; font-style:italic; font-weight:500; color:#6B6B65; padding:6px 8px; border-bottom:1px solid #C8C0A8; }
  .vt-table td { padding:7px 8px; border-bottom:1px solid #F0EBE0; vertical-align:top; }
  .vt-ok { color:#5A7340; font-weight:600; } .vt-no { color:#993C1D; font-weight:600; } .vt-na { color:#9A9A92; }
  .vt-cf { display:block; font-size:11px; color:#9A9A92; font-family:'IBM Plex Mono',monospace; }
  .vt-exp { font-size:12.5px; color:#6B6B65; line-height:1.5; margin-top:3px; }
  .vt-code { font-family:'IBM Plex Mono',monospace; font-size:13px; background:#FAF8F3; border:1px dashed #C8C0A8; padding:8px 12px; border-radius:3px; word-break:break-all; }
  @media (max-width:760px){ .vt-cards{ grid-template-columns:1fr; } .vt-table{ font-size:12px; } }
  @media print { .vt-q, .vt-card { break-inside:avoid; } }
  `;
  function injectCSS() {
    if (document.getElementById('vt-style')) return;
    const st = document.createElement('style');
    st.id = 'vt-style'; st.textContent = CSS;
    document.head.appendChild(st);
  }

  // ---------- Test arayüzü ----------
  // opts: { mode: 'pre'|'post', seed: string, submitLabel, note, onSubmit(result) }
  function mount(el, opts) {
    injectCSS();
    const shuffle = opts.mode === 'post';
    const rand = rng(seedFrom((opts.seed || '') + '|' + opts.mode));
    const order = shuffle ? shuffled(QUESTIONS, rand) : QUESTIONS.slice();
    const optOrder = {};
    // Seçenekler her iki testte de karıştırılır (doğru şık deseni ezberlenmesin); soru sırası yalnızca son testte
    order.forEach(q => { optOrder[q.id] = shuffled(q.secenekler, rand); });
    const answers = {}, conf = {};
    const letters = ['A', 'B', 'C', 'D'];

    let html = opts.note ? `<div class="vt-note">${opts.note}</div>` : '';
    order.forEach((q, i) => {
      html += `<div class="vt-q" data-q="${q.id}">
        <div class="vt-num">SORU ${i + 1} / ${order.length}</div>
        <div class="vt-stem">${esc(q.soru)}</div>
        <div class="vt-opts">${optOrder[q.id].map((o, k) =>
          `<button type="button" class="vt-opt" data-o="${o.id}"><span class="vt-l">${letters[k]}</span><span>${esc(o.t)}</span></button>`).join('')}</div>
        <div class="vt-conf"><span class="vt-cl">Bu yanıttan ne kadar eminsin?</span>${CONF.map((c, k) =>
          `<button type="button" class="vt-cbtn" data-c="${k}">${c}</button>`).join('')}</div>
      </div>`;
    });
    html += `<div class="vt-foot"><span class="vt-prog" id="vt-prog">0 / ${order.length} soru yanıtlandı</span>
      <button type="button" class="btn btn-primary" id="vt-submit" disabled>${opts.submitLabel || 'Testi gönder →'}</button></div>`;
    el.innerHTML = html;

    const prog = el.querySelector('#vt-prog'), sub = el.querySelector('#vt-submit');
    function refresh() {
      const n = QUESTIONS.filter(q => answers[q.id] && conf[q.id] !== undefined).length;
      prog.textContent = `${n} / ${QUESTIONS.length} soru yanıtlandı` + (n < QUESTIONS.length ? ' · her soruda güven düzeyini de seç' : '');
      sub.disabled = n < QUESTIONS.length;
    }
    el.querySelectorAll('.vt-q').forEach(box => {
      const qid = +box.dataset.q;
      box.querySelectorAll('.vt-opt').forEach(b => b.addEventListener('click', () => {
        box.querySelectorAll('.vt-opt').forEach(x => x.classList.remove('sel'));
        b.classList.add('sel'); answers[qid] = b.dataset.o;
        box.querySelector('.vt-conf').classList.add('show');
        if (conf[qid] !== undefined) box.classList.add('done');
        refresh();
      }));
      box.querySelectorAll('.vt-cbtn').forEach(b => b.addEventListener('click', () => {
        box.querySelectorAll('.vt-cbtn').forEach(x => x.classList.remove('sel'));
        b.classList.add('sel'); conf[qid] = +b.dataset.c;
        box.classList.add('done');
        refresh();
      }));
    });
    sub.addEventListener('click', () => {
      if (sub.disabled) return;
      opts.onSubmit({
        answers: Object.assign({}, answers),
        conf: Object.assign({}, conf),
        order: order.map(q => q.id),
        submittedAt: new Date().toISOString()
      });
    });
    refresh();
  }

  // ---------- Sonuç karşılaştırma (HTML) ----------
  function cell(q, r) {
    if (!r) return '<span class="vt-na">—</span>';
    const ok = isCorrect(q, r);
    const c = r.conf && r.conf[q.id] !== undefined ? CONF[r.conf[q.id]] : '';
    return `<span class="${ok ? 'vt-ok' : 'vt-no'}">${ok ? '✓ doğru' : '✗ yanlış'}</span>${c ? `<span class="vt-cf">${c}</span>` : ''}`;
  }
  function summaryHTML(pre, post) {
    injectCSS();
    const n = QUESTIONS.length, a = score(pre), b = score(post), g = gain(pre, post);
    return `<div class="vt-cards">
      <div class="vt-card"><div class="k">Ön test</div><div class="v">${a === null ? '—' : a} <small>/ ${n}</small></div></div>
      <div class="vt-card"><div class="k">Son test</div><div class="v">${b === null ? '—' : b} <small>/ ${n}</small></div></div>
      <div class="vt-card"><div class="k">Öğrenme kazancı (g)</div><div class="v">${g === null ? '—' : g.toFixed(2)}</div></div>
    </div>`;
  }
  function tableHTML(pre, post, withExplanations) {
    injectCSS();
    let h = `<table class="vt-table"><thead><tr><th>#</th><th>Konu</th><th>Ön test</th><th>Son test</th></tr></thead><tbody>`;
    QUESTIONS.forEach(q => {
      const right = q.secenekler.find(o => o.id === q.dogru);
      h += `<tr><td>${q.id}</td><td><b>${esc(q.kisa)}</b> <span class="vt-cf">Modül ${q.modul}</span>` +
        (withExplanations ? `<div class="vt-exp"><b>Doğru yanıt:</b> ${esc(right.t)}. ${esc(q.aciklama)}</div>` : '') +
        `</td><td>${cell(q, pre)}</td><td>${cell(q, post)}</td></tr>`;
    });
    return h + '</tbody></table>';
  }

  window.VEKGTest = { QUESTIONS, CONF, score, bits, gain, mount, summaryHTML, tableHTML, injectCSS };
})();
