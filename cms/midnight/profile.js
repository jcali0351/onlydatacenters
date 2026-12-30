/* Keep a photograph with its credit. Otherwise locate the actual record on the available aerial layer. */
(function () {
  'use strict';
  const base = window.ODC_LOGO_BASE || 'https://raw.githubusercontent.com/jcali0351/onlydatacenters/main/data/logos/';
  const key = s => String(s || '').toLowerCase().trim().replace(/\s+/g, ' ');
  const node = (tag, cls, txt) => {
    const el = document.createElement(tag);
    el.className = cls;
    if (txt) el.textContent = txt;
    return el;
  };
  function identity(heading, operator, name) {
    if (!operator && !name) return;
    const line = node('div','fp-title-line');
    const title=heading.querySelector('h1');
    title.before(line);
    line.append(title);
    const mark=node('span','fp-operator-mark');
    if (operator) {
      mark.textContent=operator.split(/\s+/).slice(0,2).map(w=>Array.from(w)[0]).join('').toUpperCase();
      mark.setAttribute('aria-label',operator);
      mark.title=operator;
      line.prepend(mark);
    }
    fetch(base+'index.json').then(r=>r.ok?r.json():{}).catch(()=>({})).then(index=>{
      const dict=new Map(Object.entries(index).map(([k,v])=>[key(k),v]));
      const file=key(operator)==='alienor.net'?'alienor.net.png':(dict.get(key(operator))||dict.get(key(name)));
      if (!file||!/^[a-z0-9.\-]+\.png$/i.test(file))return;
      const image = new Image(56,56);
      image.alt=operator||name;
      image.onload=()=>{mark.replaceChildren(image);mark.classList.add('has-image');line.prepend(mark)};
      image.src=file==='alienor.net.png'?'/brand/operators/alienor.net.png':base+file;
    });
  }
  function media(r,host,hero) {
    const scene=node('figure','fp-scene'), link=node('a','fp-scene-link');
    link.href='#location';
    const caption=node('figcaption',''), label=node('span','fp-view-label','Data center example');
    const backup=node('img','fp-fallback');
    backup.src='/wave3/ashburn-aerial.webp';backup.alt='Example campus in Ashburn, Virginia';
    caption.innerHTML='Reference image · Ashburn, Virginia · <a href="https://commons.wikimedia.org/wiki/File:Data_centers_in_Ashburn.jpg">Photo credit</a>';
    link.append(backup,label);
    scene.append(link,caption);hero.append(scene);
    const lat=Number(r.lat),lon=Number(r.lon);
    if (r.lat==null || r.lon==null || !Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>85||Math.abs(lon)>180)return;
    const us=r.cc==='US',fr=r.cc==='FR'&&lat>41&&lat<52&&lon>-6&&lon<10;
    const z=(fr?17:us?16:13)-(r.approx?4:0), span=2**z;
    const x=(lon+180)/360*span,y=(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*span;
    const aerial=node('span','fp-aerial');
    aerial.setAttribute('aria-hidden','true');
    const tiles=[];
    for(let i=Math.floor(x-.5);i<=Math.floor(x+.5);i++)for(let j=Math.floor(y-.5);j<=Math.floor(y+.5);j++){
      const tile=new Image();
      tile.alt='';tile.referrerPolicy='no-referrer';
      tile.style.cssText='width:calc(100% + 1px);height:calc(100% + 1px);left:'+((i-x+.5)*100)+'%;top:'+((j-y+.5)*100)+'%';
      tile.src=fr?'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&TILEMATRIXSET=PM&FORMAT=image/jpeg&TILEMATRIX='+z+'&TILEROW='+j+'&TILECOL='+i:
        us?'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/'+z+'/'+j+'/'+i:
        'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/'+z+'/'+j+'/'+i+'.jpg';
      tiles.push(tile.decode());aerial.append(tile);
    }
    Promise.all(tiles).then(()=>{
      if(!scene.isConnected||scene.classList.contains('fp-photo'))return;
      backup.remove();link.prepend(aerial);aerial.classList.add('ready');
      label.textContent=r.approx?'Approximate area':(us||fr)?'Aerial view · Site location':'Satellite view · 2016';
      link.setAttribute('aria-label','Open location map for '+r.name);
      caption.innerHTML=fr?'Aerial imagery · <a href="https://geoservices.ign.fr/bdortho">IGN France · BD ORTHO</a> · Licence Ouverte 2.0':
        us?'Aerial imagery · <a href="https://www.usgs.gov/programs/national-geospatial-program/national-map">USGS The National Map</a> · Capture date varies':
        '<a href="https://s2maps.eu/">Sentinel-2 cloudless</a> by EOX IT Services GmbH · Modified Copernicus Sentinel data 2016 · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>';
    }).catch(()=>{});
    const usePhoto=()=>{
      const src=host.querySelector('.dc-photos.rec .ph');
      const img=src?.querySelector('img');
      if(!img||scene.classList.contains('fp-photo'))return;
      img.loading='eager';
      img.decode().then(()=>{
        if(!src.isConnected||scene.classList.contains('fp-photo'))return;
        const wrap=src.parentElement;
        scene.classList.add('fp-photo');scene.replaceChildren(src);
        if(!wrap.querySelector('.ph'))wrap.remove();
      }).catch(()=>{});
    };
    usePhoto();
    const observer=new MutationObserver(usePhoto);
    observer.observe(host,{childList:true});
    setTimeout(()=>observer.disconnect(),12000);
  }
  document.addEventListener('dc:record',({detail:{r,s,host}})=>{
    const hero=host.querySelector('.fp-hero');
    if(!hero||hero.querySelector('.fp-intro'))return;
    const intro=node('div','fp-intro');
    intro.append(...Array.from(hero.childNodes));
    hero.append(intro);hero.classList.add('has-site-view');
    identity(intro,r.op||s?.operator,r.name);
    media(r,host,hero);
  });
})();
