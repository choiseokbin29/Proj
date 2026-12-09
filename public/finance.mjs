export function forecast({kw,cost,yieldKwh,price,opex,rate,term,horizon,share}){
 const loan=cost*share, equity=cost-loan, monthlyRate=rate/1200, months=term*12;
 const payment=monthlyRate?loan*monthlyRate/-Math.expm1(-months*Math.log1p(monthlyRate)):loan/months;
 let cumulative=-equity, recovery=null, positive=null;
 const years=Array.from({length:horizon},(_,i)=>{
  const year=i+1, revenue=kw*yieldKwh*price;
  const debt=year<=term?payment*12:0, net=revenue-opex-debt;
  cumulative+=net;
  if(equity>0&&recovery===null&&cumulative>=0)recovery=year;
  if(positive===null&&cumulative>0)positive=year;
  return {year,revenue,debt,net,cumulative};
 });
 return {loan,equity,payment,years,recovery,positive};
}
