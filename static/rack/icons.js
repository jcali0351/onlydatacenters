const glyphs={
rack:'M4 2h16v6H4zM4 10h16v5H4zM4 17h16v5H4zM7 5h2m-2 7.5h2m-2 7h2',
power:'M14 2 4 14h7l-1 8 10-12h-7Z',thermal:'M9 14V5a3 3 0 1 1 6 0v9a5 5 0 1 1-6 0ZM12 10v8m6-12h3m-3 4h2',
box:'m12 2 9 5v10l-9 5-9-5V7ZM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5',
undo:'M8 5 3 10l5 5m-5-5h11q7 0 7 8',redo:'m16 5 5 5-5 5m5-5H10q-7 0-7 8',
folder:'M2 6V4h7l3 3h10v12H2ZM2 10h20',share:'M12 16V2m-5 5 5-5 5 5M5 11H3v10h18V11h-2',
search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
minus:'M5 12h14',plus:'M5 12h14M12 5v14',x:'M6 6l12 12M18 6 6 18',
move:'M12 2v20M2 12h20M5 9l-3 3 3 3M9 5l3-3 3 3m4 4 3 3-3 3M9 19l3 3 3-3',
reset:'M4 10a8 8 0 1 1 2 8M4 4v6h6',full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
settings:'M2 7h4m4 0h12M2 17h12m4 0h4M6 4h4v6H6zm8 10h4v6h-4z',
spark:'m10 4 2.4 6.6L19 13l-6.6 2.4L10 22l-2.4-6.6L1 13l6.6-2.4ZM19 2v6m-3-3h6',
layers:'m12 3 10 5-10 5L2 8ZM2 12l10 5 10-5M2 16l10 5 10-5',
trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15m-8 4v7m4-7v7',copy:'M9 9h12v12H9zM15 6V3H3v12h3',
tick:'m4 13 5 5L20 6',warn:'M12 3 2 21h20ZM12 10v4m0 3v.1',down:'m6 9 6 6 6-6',
up:'m6 15 6-6 6 6',info:'M12 11v6m0-10v.1M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Z'};
export const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" class="rs-icon"><path d="'+glyphs[k]+'"/></svg>';
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
export function picture(type,flat=false){
 const gpu=type==='gpu',disk=type==='storage',lan=['patch','switch'].includes(type),pipe=type==='cdu';
 let h=({gpu:32,storage:21,server:14,ups:20,patch:10,switch:11,pdu:14,cdu:22,blank:9})[type];
 const y=flat?0:32-h*.36;
 const accent=({gpu:'#7ef7bc',server:'#9bd2ff',storage:'#e3b677',ups:'#ffb573',pdu:'#ffce90',cdu:'#51e7f6',patch:'#c1a6ff',switch:'#57d4ff'})[type]||'#a0b7cc';
 let detail='';
 if(lan||type==='pdu'){
  const n=type==='pdu'?8:16;
  detail=repeat(n,i=>'<g transform="translate('+(9+i*74/n)+' 2)"><rect width="'+(74/n-1)+'" height="'+(h-4)+'" fill="#020b17" stroke="#7390aa" stroke-width=".6"/><path stroke="'+accent+'" d="M1 2h'+(74/n-3)+'"/></g>');
 }else if(gpu||disk||type==='server'){
   const n=disk?12:gpu?8:6;
   detail=repeat(n,i=>'<g transform="translate('+(8+i*76/n)+' 2)"><rect width="'+(76/n-1)+'" height="'+(h-4)+'" rx=".6" fill="#0a1521" stroke="#628099" stroke-width=".55"/>'+repeat(Math.floor((h-8)/2),j=>'<path d="M1 '+(2+j*2)+'h'+(76/n-3)+'" stroke="#364858" stroke-width=".75"/>')+'<rect x="1" y="'+(h-8)+'" width="'+(76/n-3)+'" height="2" fill="#607c90"/><circle cx="2.2" cy="'+(h-7)+'" r=".85" fill="'+accent+'"/></g>');
 }else if(pipe||type==='ups'){
  detail=repeat(pipe?4:2,i=>'<g transform="translate('+(17+i*16)+' '+h/2+')"><circle r="7" fill="#020d1a" stroke="#7599af"/><circle r="4.5" fill="none" stroke="'+(pipe&&i%2?'#ffab65':accent)+'" stroke-width="1.7"/></g>')+'<rect x="75" y="6" width="10" height="7" fill="'+accent+'"/>';
 }
 return '<svg aria-hidden="true" viewBox="'+(flat?'0 0 92 '+h:'0 0 124 68')+'" preserveAspectRatio="'+(flat?'none':'xMidYMid meet')+'">'+(flat?'':'<path d="M2 '+y+'l28-17h91L94 '+y+'Z" fill="#6b8197" stroke="#94acbe" stroke-width=".8"/><path d="M94 '+y+'l27-17v'+h+'L94 '+(y+h)+'Z" fill="#2c4358" stroke="#6990aa" stroke-width=".6"/><path d="M9 '+(y-2)+'l21-13h82L91 '+(y-2)+'Z" fill="#465b72"/>'+repeat(6,i=>'<path d="M'+(23+i*4)+' '+(y-4)+'l12-7" stroke="#1b334a" stroke-width="1.3"/>'))+
 '<g transform="translate('+(flat?0:2)+' '+y+')"><rect x=".4" width="91" height="'+h+'" rx="1.4" fill="#182b40" stroke="#829eb5" stroke-width="1"/>'+detail+'<path d="M3 2v'+(h-4)+'M89 2v'+(h-4)+'" stroke="#8da7bf" stroke-width="2"/><circle cx="5.8" cy="3" r="1.4" fill="'+accent+'"/></g></svg>';
}
