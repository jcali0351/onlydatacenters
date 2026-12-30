globalThis.factCard=function(title,items,graphic){
 const canvas=document.createElement('canvas');
 canvas.width=1200;
 canvas.height=630;
 const c=canvas.getContext('2d');
 c.fillStyle='#071729';c.fillRect(0,0,1200,630);
 c.textBaseline='top';
 const line=(text,x,y,font,fill='#f6fbff',width=1080)=>{
   c.font=font;c.fillStyle=fill;c.fillText(text,x,y,width)
 };
 line('ODCMATRIX.COM  //  PUBLIC INFRASTRUCTURE DATA',48,36,'600 18px monospace','#70d6ff');
 line(title,48,76,'650 48px Inter, sans-serif');
 if(graphic){
   const scale=Math.min(618/graphic.width,390/graphic.height);
   c.drawImage(graphic,48,163,graphic.width*scale,graphic.height*scale)
 }
 items.slice(0,6).forEach(([label,value],i)=>{
   const x=graphic?710:48+(i%2)*560,y=166+(graphic?i*65:Math.floor(i/2)*124);
   line(label,x,y,'500 18px Inter, sans-serif','#a7c8dc',445);
   line(value,x,y+23,'600 30px Inter, sans-serif','#fff',448)
 });
 line('Study assumptions apply  /  '+location.pathname,48,577,'17px monospace','#94bfd6');
 const a=document.createElement('a');a.href=canvas.toDataURL('image/png');
 a.download='odc-'+location.pathname.split('/').pop()+'.png';a.click();
};
