// Short transients only. This script loads after a user gesture with sound enabled.
(() => {
  const Context = window.AudioContext || window.webkitAudioContext;
  let context, last = -Infinity;
  window.odcFoley = mode => {
    if (!Context || document.hidden || odcPreferences.get('audio') !== 'on') return;
    if (performance.now()-last < 80) return;
    last = performance.now();
    try {
      context ||= new Context();
      if (context.state === 'suspended') context.resume().catch(()=>{});
      const t=context.currentTime, o=context.createOscillator(), g=context.createGain();
      const [start,end,d]=mode==='lock'?[880,1320,.022]:mode==='step'?[860,460,.012]:[1450,480,.008];
      o.type='sine';
      o.frequency.setValueAtTime(start,t);
      o.frequency.setValueAtTime(end,t+d*.46);
      g.gain.setValueAtTime(0,t);
      g.gain.linearRampToValueAtTime(.039,t+.001);
      g.gain.exponentialRampToValueAtTime(.0001,t+d);
      o.connect(g).connect(context.destination);
      o.start(t); o.stop(t+d);
    } catch { odcPreferences.set('audio','off'); }
  };
  document.addEventListener('odc:preferences',()=>{
    if (odcPreferences.get('audio')==='off' && context) {
      context.close().catch(()=>{}); context=null;
    }
  });
  window.odcFoley('switch');
})();
