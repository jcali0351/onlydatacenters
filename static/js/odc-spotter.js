/* The same catalogue is loaded before any image selection. Pins, search terms
   and photo pixels never leave this page. Only an explicit BOM link sends IDs. */
(() => {
  'use strict';
  const clean = document.querySelector('#clean');
  if (!clean) return;
  const index = fetch('/api/v1/foundry/search?scope=pins', {credentials:'omit'})
    .then(response => response.ok ? response.json() : null)
    .then(data => (data?.items || []).filter(item =>
      /^[a-z0-9_.-]{1,100}$/i.test(item.sku_id) && item.sku_name && item.vendor_name))
    .catch(() => []);

  function enhance(canvas, parts) {
    if (!canvas.isConnected || canvas.dataset.spotterLinked) return;
    canvas.dataset.spotterLinked='true';
    if (!parts.length) {
      const note = document.createElement('p');
      note.textContent='The parts catalog is unavailable. You can still redact and save your photo.';
      clean.append(note);
      return;
    }
    const photo = document.createElement('div');
    photo.className='spotter-photo';
    canvas.before(photo);
    photo.append(canvas);
    const pins = document.createElement('div');
    pins.className='spotter-pins';
    photo.append(pins);
    const section = document.createElement('section');
    section.className='spotter-bom';
    section.innerHTML = '<h2>Photo to BOM</h2>'+
      '<p>Choose a part, then place a pin on your photo. The image and pins stay on this device. Your clean JPEG will contain only the redactions.</p>'+
      '<label>Filter equipment<input type="search" autocomplete="off" maxlength="100" placeholder="Vendor or part number"></label>'+
      '<label>Equipment<select aria-label="Equipment to pin"></select></label>'+
      '<div class="darkroom-tools"><button type="button" data-place aria-pressed="false">Place a pin</button>'+
      '<button type="button" data-center>Pin at center</button>'+
      '<button type="button" data-visibility hidden>Hide pins</button></div>'+
      '<small role="status"></small><ol></ol>'+
      '<a class="key" hidden target="_blank" rel="noopener noreferrer">Review in BOM Studio ↗</a>';
    clean.append(section);
    const find = selector => section.querySelector(selector);
    const filter = find('input'), choices = find('select'), place = find('[data-place]');
    const center = find('[data-center]'), message = find('small'), list = find('ol'), bill = find('a');
    const visibility = find('[data-visibility]');
    function showPins(visible) {
      pins.hidden=!visible;
      visibility.textContent=visible?'Hide pins':'Show pins';
    }
    const records = new Map(parts.map(p => [p.sku_id, p]));
    const points = [];
    const label = item => item.vendor_name + ' · ' + item.sku_name;
    function arm(active) {
      if (active) showPins(true);
      place.setAttribute('aria-pressed', String(active));
      place.textContent = active ? 'Cancel pin' : 'Place a pin';
      pins.classList.toggle('placing', active);
      message.textContent = active ? 'Tap the photo to place the pin. Press Escape to cancel.' :
        'Drag on the photo to redact. Only part numbers and counts go to BOM Studio.';
    }
    function search() {
      arm(false);
      const words = filter.value.trim().toLowerCase().split(/\s+/);
      const matches = parts.filter(p => words.every(w => (label(p)+' '+p.sku_id).toLowerCase().includes(w)));
      choices.replaceChildren(...matches.map(p => new Option(label(p),p.sku_id)));
      choices.disabled = place.disabled = center.disabled = !matches.length || points.length>=64;
      if (!matches.length) message.textContent='No matching equipment. Try another name or part number.';
      else if (points.length>=64) message.textContent='Remove a pin to add another. Up to 64 pins fit in one worksheet.';
    }
    function paint() {
      list.replaceChildren();
      pins.replaceChildren();
      visibility.hidden=!points.length;
      const counts = new Map();
      points.forEach((point,i) => {
        const item = records.get(point.id);
        counts.set(point.id,(counts.get(point.id)||0)+1);
        const marker = document.createElement('button');
        marker.type='button';
        marker.textContent=String(i+1);
        marker.title=label(item);
        marker.setAttribute('aria-label','Pin '+(i+1)+' · '+label(item));
        marker.style.left='clamp(15px,'+(point.x*100)+'%,100% - 15px)';
        marker.style.top='clamp(15px,'+(point.y*100)+'%,100% - 15px)';
        const row = document.createElement('li');
        const remove = document.createElement('button');
        remove.type='button';
        remove.textContent='Remove';
        remove.setAttribute('aria-label','Remove pin '+(i+1));
        remove.onclick=()=>{
          points.splice(i,1);
          paint();
          search();
          place.focus();
        };
        marker.onclick=()=>remove.focus();
        row.append(document.createTextNode(label(item)+' '),remove);
        list.append(row);
        pins.append(marker);
      });
      bill.hidden=!counts.size;
      if (counts.size) {
        const query = [...counts].map(([key,n])=>key+':'+n).join(',');
        bill.href='/tools/bom-studio?'+new URLSearchParams({bom:query});
        bill.textContent='Review '+points.length+(points.length===1?' item':' items')+' in BOM Studio ↗';
      } else bill.removeAttribute('href');
    }
    function add(x,y) {
      if (!records.has(choices.value) || points.length>=64) return;
      points.push({x,y,id:choices.value});
      showPins(true);
      arm(false);
      paint();
      if(points.length===64) search();
    }
    // The overlay intercepts only an armed placement, never an ordinary redaction.
    pins.addEventListener('click',event=>{
      if (!pins.classList.contains('placing') || event.target!==pins) return;
      const rect=pins.getBoundingClientRect();
      add((event.clientX-rect.x)/rect.width,(event.clientY-rect.y)/rect.height);
    });
    section.onkeydown=event=>{if(event.key==='Escape') arm(false);};
    visibility.onclick=()=>{arm(false);showPins(pins.hidden);};
    place.onclick=()=>arm(place.getAttribute('aria-pressed')!=='true');
    center.onclick=()=>add(.5,.5);
    filter.oninput=search;
    choices.onchange=()=>arm(false);
    search();
  }
  const watch = new MutationObserver(() => {
    const canvas=clean.querySelector(':scope > canvas');
    if (canvas) index.then(items=>enhance(canvas,items));
  });
  watch.observe(clean,{childList:true});
})();
