// Use the page's own title and introduction. The map is deliberately exact:
// product profiles, embeds outside the library and full-screen tools stay untouched.
;(() => {
  'use strict';
  const path = location.pathname.replace(/\/index\.html$/, '/');
  const films = {
    campus: [
      '/directory.html','/near.html','/satellite.html','/live/pipeline','/tools/compare',
      '/compare.html','/tools/campus-builder','/sim/frontier-arbitrage','/tools/site-finder',
      '/policy/moratoriums','/legal/covenants','/tools/fiscal-ledger','/tools/civic-brief',
      '/debate.html','/spotter','/news.html','/inside.html'
    ],
    grid: [
      '/live/grid','/power/nuclear-btm','/sim/800v-sst','/legal/global-compliance',
      '/calculators.html','/tools/impact','/tools/permit-physics','/field-guide.html'
    ],
    hall: [
      '/tech/catalog','/tech/stack','/learn-chips.html','/careers/radar',
      '/glossary.html','/verify','/sources.html'
    ],
    atlas: [
      '/map.html','/places.html','/orbital/sentinel','/live/nerve','/radar',
      '/tools/embeds','/data.html','/methodology.html'
    ],
    fiber: ['/tools/network-xray','/sim/scale-across','/tools/latency','/developers/mcp'],
    compute: ['/tech/teardown','/tools/rack-lab','/what-runs-here.html','/chips.html'],
    cooling: ['/neighbors.html'],
    silicon: ['/tools/compute-econ','/live/inference'],
    training: ['/forensics/correlate'],
    aisle: ['/learn-cooling.html']
  };
  const key = Object.keys(films).find(k => films[k].includes(path));
  if (!key) return;
  const folder = ['campus','grid','hall'].includes(key) ? '/static/media/heroes/' : '/brand/films/';
  const src = folder + key;
  const motion = window.odcMotion || matchMedia('(prefers-reduced-motion: reduce)');
  const saver = navigator.connection;
  const labels = {
    en:['Play background film','Pause background film'], ar:['تشغيل فيديو الخلفية','إيقاف فيديو الخلفية مؤقتًا'],
    de:['Hintergrundfilm abspielen','Hintergrundfilm pausieren'], es:['Reproducir vídeo de fondo','Pausar vídeo de fondo'],
    fr:['Lire la vidéo de fond','Mettre la vidéo de fond en pause'], hi:['पृष्ठभूमि वीडियो चलाएँ','पृष्ठभूमि वीडियो रोकें'],
    id:['Putar video latar','Jeda video latar'], it:['Riproduci video di sfondo','Sospendi video di sfondo'],
    ja:['背景動画を再生','背景動画を一時停止'], ko:['배경 동영상 재생','배경 동영상 일시 정지'],
    nl:['Achtergrondvideo afspelen','Achtergrondvideo pauzeren'], pt:['Reproduzir vídeo de fundo','Pausar vídeo de fundo'],
    ru:['Воспроизвести фоновое видео','Приостановить фоновое видео'],
    sv:['Spela bakgrundsfilm','Pausa bakgrundsfilm'], zh:['播放背景视频','暂停背景视频']
  };
  function playFilm(hero) {
    const video = document.createElement('video');
    video.className = 'odc-cinema__film';
    video.setAttribute('aria-hidden','true');
    video.tabIndex = -1;
    video.muted = video.defaultMuted = video.loop = video.playsInline = true;
    video.disablePictureInPicture = true;
    video.preload = 'none';
    video.poster = src + '.webp';
    const button = document.createElement('button');
    button.className = 'odc-cinema__toggle';
    button.type = 'button';
    button.hidden = true;
    button.translate = false;
    hero.append(video,button);
    if (!video.canPlayType('video/mp4')) return;

    let visible = false, failed = false, userChoice = null;
    function update() {
      const language = document.documentElement.lang.split('-')[0];
      const name = (labels[language] || labels.en)[video.paused ? 0 : 1];
      button.title = name;
      button.setAttribute('aria-label',name);
      button.toggleAttribute('data-playing',!video.paused);
      button.hidden = failed || motion.matches;
    }
    function sync() {
      if (!visible || document.hidden || motion.matches || failed || !(userChoice ?? !saver?.saveData)) {
        video.pause();
        update();
        return;
      }
      if (!video.hasAttribute('src')) video.src = src + '.mp4';
      video.play().catch(error => {
        if (error.name === 'AbortError') return;
        userChoice = false;
        update();
      });
    }
    button.addEventListener('click',() => { userChoice = video.paused; sync(); });
    // A resumed film stays at its final framing. Only the first decoded run settles.
    video.addEventListener('playing',() => video.dataset.settled = '',{once:true});
    video.addEventListener('play',update);
    video.addEventListener('pause',update);
    video.addEventListener('error',() => {
      if (!video.hasAttribute('src')) return;
      failed = true;
      video.removeAttribute('src');
      video.load(); // Restore the poster on a missing or unsupported clip.
      update();
    });
    motion.addEventListener('change',sync);
    document.addEventListener('visibilitychange',sync);
    window.addEventListener('pageshow',sync);
    saver?.addEventListener?.('change',sync);
    new MutationObserver(update).observe(document.documentElement,{attributeFilter:['lang']});
    update();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.intersectionRatio > 0;
        sync();
      },{threshold:[0,.01]}).observe(hero);
    } else { visible = true; sync(); }
  }

  function keepToolsFirst(main) {
    // The existing chapter player is mounted asynchronously. Keep all its chapters
    // but let visitors reach the chart or the term selector immediately after the title.
    const place = () => {
      const tour = main.querySelector(':scope > .odc-video');
      if (!tour) return false;
      if (tour.nextElementSibling) main.append(tour);
      return true;
    };
    if (place()) return;
    const observer = new MutationObserver(() => { if (place()) observer.disconnect(); });
    observer.observe(main,{childList:true});
    setTimeout(() => observer.disconnect(),30000);
  }

  function mount(main) {
    if (main.querySelector('.odc-cinema,.mx-feature,.odc-forum-film')) return true;
    let hero = main.querySelector(':scope > .w4-head,:scope > .intro');
    if (hero) {
      if (!hero.querySelector('h1')) return false;
      hero.dataset.layout = 'tool';
    } else if (path.endsWith('.html')) {
      const title = main.querySelector('.band .wrap h1');
      if (!title || title.isContentEditable) return false;
      // Keep the article's original lead and its inline gallery in the reading column.
      const emblem = title.previousElementSibling?.matches('.mx-emblem') ? title.previousElementSibling : null;
      const first = emblem || title;
      const kicker = first.previousElementSibling;
      hero = document.createElement('div');
      hero.dataset.layout = 'article';
      const column = title.parentElement;
      (column.matches('.ai-read') ? column : first).before(hero);
      if (kicker?.matches('.dc-kicker')) hero.append(kicker);
      if (emblem) hero.append(emblem);
      hero.append(title);
    } else return false;
    hero.classList.add('odc-cinema');
    hero.dataset.hero = key;
    playFilm(hero);
    if (path === '/live/grid' || path === '/tech/catalog') keepToolsFirst(main);
    return true;
  }
  function ready() {
    const main = document.querySelector('main');
    if (!main || mount(main)) return;
    // Some labs replace their server-rendered heading after fetching the points.
    const observer = new MutationObserver(() => { if (mount(main)) observer.disconnect(); });
    observer.observe(main,{childList:true});
    setTimeout(() => observer.disconnect(),30000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',ready,{once:true});
  else ready();
})();
