import {forecast} from './finance.mjs';
export function economics(kw,f){
 const price=f.smp+f.recPrice*f.recWeight/1000,cost=kw*f.costPerKw,annualKwh=kw*f.yieldKwh,revenue=annualKwh*price,net=revenue-f.annualOpex;
 const vat=cost*(f.vatRate??.1),paymentTotal=cost+vat;
 const loans=[0,.1,.5,1].map(share=>({share,...forecast({kw,cost,yieldKwh:f.yieldKwh,price,opex:f.annualOpex,rate:f.interestRate,term:f.loanYears,horizon:20,share})}));
 return {price,cost,vat,paymentTotal,annualKwh,revenue,net,roi:cost?net/cost*100:0,payback:net>0?cost/net:null,loans};
}
