// Each vertical rule is an equipment replacement. State and local dollars are separate.
window.economicPlot={
  scale:r=>Math.max(r.gross_local_usd,r.sales_tax_forgone_usd),
  draw({ctx,rows,mid,top,unit,colors,progress,line}){
    const floor=top(0);
    rows.forEach((r,i)=>{
      const x=mid(i),net=top(r.net_local_usd),gross=top(r.gross_local_usd);
      ctx.fillStyle=colors[0];
      ctx.fillRect(x-unit*.36,net,unit*.72,floor-net);
      ctx.fillStyle=colors[1];
      ctx.fillRect(x-unit*.36,gross,unit*.72,net-gross);
      if(r.refresh){
        ctx.fillStyle=colors[3];
        ctx.beginPath();ctx.moveTo(x,5);ctx.lineTo(x+4,0);ctx.lineTo(x-4,0);ctx.fill();
      }
    });
    line('sales_tax_forgone_usd',colors[2],[]);
  },
  detail:r=>[['Equipment value',r.it_assessment_usd],['Gross local',r.gross_local_usd],
    ['Discount',r.pilot_discount_usd],['Net local',r.net_local_usd],['State waived',r.sales_tax_forgone_usd]]
};
