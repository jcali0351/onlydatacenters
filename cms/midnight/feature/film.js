/* The closing film also runs on the static homepage before the navigation cutover. */
(() => {
  'use strict';
  const root = document.getElementById('from-grid-to-rack');
  if (!root) return;
  const find = selector => root.querySelector(selector);
  const movie = find('.mf-bg'), toggle = find('.mf-toggle');
  const watch = find('.mf-watch'), dialog = find('.mf-theater');
  const theater = dialog.querySelector('video');
  const scenes = [...root.querySelectorAll('.mf-scenes button')];
  const portrait = matchMedia('(max-aspect-ratio: 4/5)');
  const motion = window.odcMotion || matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  const widePoster = movie.getAttribute('poster');
  const page = root.dataset.filmPage;
  const home = page === 'home';
  const duration = () => Number.isFinite(movie.duration) && movie.duration > 0 ? movie.duration : home ? 24 : 36;
  let active = -1, frame = 0, visible = false, manualPause = false, explicitPlay = false;
  let selection = Number(root.dataset.start), userHidden = false, words;

  // Kicker, two title lines, introduction, actions, transport and scene labels.
  const copy = {
    en: ['Inside a data center','From grid','to rack.','Design a server hall, place the racks and test how the power and cooling hold up.','Build in 3D','Watch film','Play','Pause','Close','Film scenes','Rooftop','Substation','Switchgear','Cooling plant','Manifold','Server rack'],
    ar: ['داخل مركز بيانات','من الشبكة','إلى رف الخوادم','صمّم قاعة خوادم ووزّع الرفوف واختبر قدرة أنظمة الطاقة والتبريد.','صمّم بالأبعاد الثلاثة','شاهد الفيلم','تشغيل','إيقاف مؤقت','إغلاق','مشاهد الفيلم','السطح','محطة التحويل','لوحات التوزيع','محطة التبريد','الموزّع','رف الخوادم'],
    de: ['Im Rechenzentrum','Vom Stromnetz','zum Rack.','Entwirf einen Serverraum, platziere die Racks und teste die Stromversorgung und Kühlung.','In 3D planen','Film ansehen','Start','Pause','Schließen','Filmszenen','Dach','Umspannwerk','Schaltanlage','Kälteanlage','Verteiler','Serverrack'],
    es: ['Dentro de un centro de datos','De la red','al rack.','Diseña una sala de servidores, coloca los racks y pon a prueba la alimentación y la refrigeración.','Diseñar en 3D','Ver película','Reproducir','Pausa','Cerrar','Escenas','Azotea','Subestación','Celdas eléctricas','Refrigeración','Colector','Rack'],
    fr: ['Au cœur d’un centre de données','Du réseau','à la baie.','Concevez une salle informatique, placez les baies et testez l’alimentation et le refroidissement.','Créer en 3D','Voir le film','Lecture','Pause','Fermer','Scènes du film','Toiture','Poste électrique','Tableaux','Centrale de froid','Collecteur','Baie serveur'],
    hi: ['डेटा सेंटर के अंदर','ग्रिड से','रैक तक।','सर्वर हॉल डिज़ाइन करें, रैक लगाएँ और बिजली व कूलिंग की क्षमता जाँचें।','3D में बनाएँ','फ़िल्म देखें','चलाएँ','रोकें','बंद करें','फ़िल्म के दृश्य','छत','सबस्टेशन','स्विचगियर','कूलिंग प्लांट','मैनिफ़ोल्ड','सर्वर रैक'],
    id: ['Di dalam pusat data','Dari jaringan','listrik ke rak.','Rancang ruang server, tempatkan rak, dan uji kemampuan sistem daya dan pendinginan.','Rancang dalam 3D','Tonton film','Putar','Jeda','Tutup','Adegan film','Atap','Gardu induk','Panel listrik','Pendingin','Manifold','Rak server'],
    it: ['Dentro un data center','Dalla rete','al rack.','Progetta una sala server, posiziona i rack e verifica le prestazioni di alimentazione e raffreddamento.','Progetta in 3D','Guarda il film','Riproduci','Pausa','Chiudi','Scene del film','Tetto','Sottostazione','Quadri elettrici','Raffreddamento','Collettore','Rack server'],
    ja: ['データセンターの内部','電力網から','ラックまで。','サーバールームを設計し、ラックを配置して電源と冷却の能力を試してみましょう。','3Dで設計','映像を見る','再生','一時停止','閉じる','映像のシーン','屋上','変電所','開閉装置','冷却設備','マニホールド','サーバーラック'],
    ko: ['데이터 센터 내부','전력망에서','랙까지.','서버실을 설계하고 랙을 배치해 전력 공급과 냉각 성능을 시험해 보세요.','3D 설계','영상 보기','재생','일시 정지','닫기','영상 장면','옥상','변전소','개폐 장치','냉각 설비','매니폴드','서버 랙'],
    nl: ['In het datacenter','Van stroomnet','tot rack.','Ontwerp een serverruimte, plaats de racks en test de stroomvoorziening en koeling.','Ontwerp in 3D','Bekijk film','Afspelen','Pauze','Sluiten','Filmscènes','Dak','Onderstation','Schakelaars','Koelinstallatie','Verdeler','Serverrack'],
    pt: ['Por dentro de um data center','Da rede elétrica','ao rack.','Projete uma sala de servidores, posicione os racks e teste os sistemas de energia e refrigeração.','Criar em 3D','Ver filme','Reproduzir','Pausar','Fechar','Cenas do filme','Cobertura','Subestação','Painéis elétricos','Refrigeração','Coletor','Rack de servidor'],
    ru: ['Внутри дата-центра','От электросети','до стойки.','Спроектируйте серверный зал, расставьте стойки и проверьте питание и охлаждение.','Создать в 3D','Смотреть фильм','Пуск','Пауза','Закрыть','Сцены фильма','Крыша','Подстанция','Распредустройство','Охлаждение','Коллектор','Стойка'],
    sv: ['Inuti ett datacenter','Från elnät','till rack.','Rita en serverhall, placera racken och testa hur elförsörjningen och kylningen klarar belastningen.','Bygg i 3D','Se filmen','Spela','Pausa','Stäng','Filmscener','Tak','Transformator','Ställverk','Kylanläggning','Fördelare','Serverrack'],
    zh: ['走进数据中心','从电网','到机架。','设计服务器机房，布置机架，测试供电和冷却系统的承载能力。','开始 3D 设计','观看短片','播放','暂停','关闭','短片场景','屋顶','变电站','开关设备','冷却站','分集水器','服务器机架']
  };
  // The page's own translator still handles the existing interior headings and introductions.
  const chapters = {
    en: ['Inside the campus','Construction','Power and cooling','Servers and fiber','See the pipeline','Browse all tools','Explore the guides','Planning lab'],
    ar: ['داخل المجمع','البناء','الطاقة والتبريد','الخوادم والألياف','عرض المشاريع','تصفّح الأدوات','استكشف الأدلة','مختبر التخطيط'],
    de: ['Auf dem Campus','Bau','Strom und Kühlung','Server und Glasfaser','Bauprojekte ansehen','Alle Werkzeuge','Leitfäden ansehen','Planungslabor'],
    es: ['Dentro del campus','Construcción','Energía y refrigeración','Servidores y fibra','Ver proyectos','Ver herramientas','Explorar las guías','Laboratorio de planificación'],
    fr: ['Au cœur du campus','Construction','Énergie et froid','Serveurs et fibre','Voir les projets','Voir les outils','Voir les guides','Atelier de planification'],
    hi: ['परिसर के अंदर','निर्माण','बिजली और कूलिंग','सर्वर और फ़ाइबर','परियोजनाएँ देखें','सभी टूल देखें','गाइड देखें','योजना प्रयोगशाला'],
    id: ['Di dalam kampus','Konstruksi','Daya dan pendinginan','Server dan serat optik','Lihat proyek','Lihat semua alat','Lihat panduan','Lab perencanaan'],
    it: ['Dentro il campus','Costruzione','Energia e raffreddamento','Server e fibra','Vedi i progetti','Tutti gli strumenti','Esplora le guide','Laboratorio di progettazione'],
    ja: ['キャンパスの内部','建設','電力と冷却','サーバーと光回線','建設計画を見る','すべてのツール','ガイドを見る','設計ラボ'],
    ko: ['캠퍼스 내부','건설','전력 및 냉각','서버 및 광섬유','프로젝트 보기','모든 도구 보기','가이드 살펴보기','계획 실험실'],
    nl: ['Op de campus','Bouw','Stroom en koeling','Servers en glasvezel','Bekijk de projecten','Alle tools bekijken','Bekijk de gidsen','Ontwerplab'],
    pt: ['Por dentro do campus','Construção','Energia e refrigeração','Servidores e fibra','Ver projetos','Ver ferramentas','Explorar os guias','Laboratório de planejamento'],
    ru: ['Внутри комплекса','Строительство','Питание и охлаждение','Серверы и оптика','Смотреть проекты','Все инструменты','Открыть руководства','Лаборатория планирования'],
    sv: ['Inne på området','Byggnation','El och kylning','Servrar och fiber','Se byggprojekten','Visa alla verktyg','Utforska guiderna','Planeringslabb'],
    zh: ['走进园区','施工','供电与冷却','服务器与光纤','查看在建项目','浏览全部工具','探索指南','规划实验室']
  };
  function transport() {
    const playing = !movie.paused && !movie.ended;
    toggle.classList.toggle('is-playing', playing);
    toggle.querySelector('span').textContent = words[playing ? 7 : 6];
  }
  function language() {
    const lang = document.documentElement.lang.split('-')[0];
    words = Object.hasOwn(copy, lang) ? copy[lang] : copy.en;
    const labels = Object.hasOwn(chapters, lang) ? chapters[lang] : chapters.en;
    if (home) {
      ['.mf-kicker','#mf-title span:first-child','#mf-title span:last-child','.mf-deck','.mf-build span']
        .forEach((selector, i) => { find(selector).textContent = words[i]; });
      find('#mf-movie-title').textContent = words[1] + (['zh','ja'].includes(lang) ? '' : ' ') + words[2];
    } else {
      find('#mf-movie-title').textContent = labels[0];
      find('.mf-build span').textContent = labels[{pipeline:4, tools:5, guides:6}[page]];
      if (page === 'tools') find('.mf-kicker').textContent = labels[7];
    }
    find('.mf-watch span').textContent = words[5];
    find('.mf-close span').textContent = words[8];
    find('.mf-scenes').setAttribute('aria-label', words[9]);
    scenes.forEach((button, i) => {
      const title = home ? words[10 + i] : labels[1 + i];
      button.querySelector('span').textContent = title;
      button.title = title;
    });
    transport();
  }
  language();
  new MutationObserver(language).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});

  function progress() {
    const position = (movie.hasAttribute('src') ? movie.currentTime : selection) / duration() * scenes.length;
    const next = Math.min(scenes.length - 1, Math.floor(position));
    if (active !== next) {
      active = next;
      scenes.forEach((button, i) => {
        if (i === active) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
        button.style.setProperty('--progress', i < active ? 1 : 0);
      });
    }
    scenes[active].style.setProperty('--progress', Math.min(1, position - active).toFixed(4));
  }
  function tick() {
    progress();
    if (!movie.paused && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    transport();
    tick();
  }
  const still = () => motion.matches || !!connection?.saveData;
  const source = () => portrait.matches ? movie.dataset.tall : movie.dataset.wide;
  function playback() {
    if (userHidden || document.hidden || !visible || dialog.open || manualPause || (still() && !explicitPlay)) {
      movie.pause();
      return;
    }
    if (movie.getAttribute('src') !== source()) {
      movie.src = source();
      movie.currentTime = selection;
    }
    if (movie.paused) {
      movie.muted = true;
      movie.play().catch(() => { if (movie.paused) refresh(); });
    }
  }
  function format() {
    movie.poster = portrait.matches ? movie.dataset.tallPoster : widePoster;
    if (movie.hasAttribute('src')) selection = movie.currentTime;
    playback();
  }
  function preference() {
    explicitPlay = false;
    playback();
    if (still()) theater.pause();
  }
  function playAt(time) {
    selection = time;
    explicitPlay = true;
    manualPause = false;
    if (movie.getAttribute('src') === source()) movie.currentTime = selection;
    playback();
  }
  movie.addEventListener('playing', () => movie.dataset.settled = '', {once:true});
  for (const event of ['play','playing','pause','seeked','durationchange','error']) movie.addEventListener(event, refresh);
  toggle.addEventListener('click', () => {
    if (movie.paused) playAt(movie.hasAttribute('src') ? movie.currentTime : selection);
    else {
      manualPause = true;
      explicitPlay = false;
      movie.pause();
    }
  });
  scenes.forEach((button, i) => button.addEventListener('click', () => playAt(i * duration() / scenes.length)));
  find('.mf-scenes').addEventListener('keydown', event => {
    if (!movie.hasAttribute('src') || event.altKey || event.ctrlKey || event.metaKey) return;
    const direction = {ArrowLeft:-1, ArrowRight:1}[event.key];
    if (!direction) return;
    event.preventDefault();
    const step = direction * (root.matches(':dir(rtl)') ? -1 : 1);
    selection = Math.min(duration() - .01, Math.max(0, movie.currentTime + step));
    movie.currentTime = selection;
    progress();
  });
  portrait.addEventListener('change', format);
  motion.addEventListener('change', preference);
  let savedData = !!connection?.saveData;
  connection?.addEventListener('change', () => {
    if (savedData !== !!connection.saveData) {
      savedData = !!connection.saveData;
      preference();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) theater.pause();
    playback();
  });
  window.addEventListener('pagehide', () => { userHidden = true; theater.pause(); playback(); });
  window.addEventListener('pageshow', () => { userHidden = false; playback(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      visible = entries[entries.length - 1].isIntersecting;
      playback();
    }).observe(movie);
  } else {
    // A browser without visibility tracking gets an explicit play button.
    visible = true;
    manualPause = true;
  }
  if (dialog.showModal) {
    watch.hidden = false;
    watch.addEventListener('click', () => {
      dialog.showModal();
      movie.pause();
      if (!theater.hasAttribute('src')) theater.src = movie.dataset.wide;
      theater.currentTime = 0;
      theater.play().catch(() => {}); // Native controls remain available.
    });
    function closeViewer() {
      // The native close event is queued after the dialog is hidden.
      theater.pause();
      dialog.close();
    }
    find('.mf-close').addEventListener('click', closeViewer);
    dialog.addEventListener('cancel', () => theater.pause());
    dialog.addEventListener('click', event => {
      if (event.target === dialog) closeViewer();
    });
    dialog.addEventListener('close', () => {
      if (dialog.open) return;
      theater.pause();
      watch.focus({preventScroll:true});
      playback();
    });
  }
  find('.mf-player').hidden = false;
  format();
  progress();

  // News and counts can grow after the browser resolves a deep link. Keep that
  // link aligned during initial layout only, yielding immediately to the user.
  if (home && location.hash === '#' + root.id && 'ResizeObserver' in window) {
    const main = root.closest('main');
    const controller = new AbortController();
    const correct = () => {
      if (location.hash === '#' + root.id && !controller.signal.aborted) {
        const header = document.querySelector('#odc-busbar, .tc-header');
        const top = header ? header.getBoundingClientRect().height : 0;
        if (Math.abs(root.getBoundingClientRect().top - top) > 1) {
          window.scrollBy({top:root.getBoundingClientRect().top - top, behavior:'instant'});
        }
      }
    };
    const observer = new ResizeObserver(correct);
    function stop() {
      observer.disconnect();
      controller.abort();
    }
    for (const type of ['wheel','pointerdown','touchstart','keydown','hashchange','pagehide']) {
      window.addEventListener(type, stop, {passive:true, signal:controller.signal});
    }
    if (main) observer.observe(main);
    window.addEventListener('load', correct, {once:true, signal:controller.signal});
    setTimeout(stop, 6000);
  }
})();
