// Stacked cash flows and two distinct contingent obligations.
window.economicPlot={
  scale:r=>Math.max(r.cash_usd,r.exit_exposure_usd,r.collateral_usd),
  draw({ctx,rows,mid,top,unit,colors,progress,line}){
    rows.forEach((r,i)=>{
      let base=0;
      [r.energy_usd,r.demand_usd,r.exit_usd].forEach((v,j)=>{
        const upper=top(base+v);
        ctx.fillStyle=colors[j];
        ctx.fillRect(mid(i)-unit*.32,upper,unit*.64,Math.max(0,top(base)-upper));
        if(v){
          ctx.fillStyle=colors[5];
          ctx.fillRect(mid(i)-unit*.32,upper,unit*.64,1);
        }
        base+=v;
      });
    });
    line('exit_exposure_usd',colors[3],[]);
    line('collateral_usd',colors[4],[4,4]);
  },
  detail:r=>[['Energy',r.energy_usd],['Demand',r.demand_usd],['Exit payment',r.exit_usd],
    ['If leaving',r.exit_exposure_usd],['Security',r.collateral_usd]]
};
