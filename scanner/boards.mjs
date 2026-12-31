// Board catalogue: the same provider-documented reads the browser preview uses,
// plus rendered sources that need a real browser engine (no JSON feed, no CORS).
const g=(slug,label,extra={})=>({provider:'greenhouse',slug,label,...extra});
const a=(slug,label)=>({provider:'ashby',slug,label});
const l=(slug,label,location)=>({provider:'lever',slug,label,location});
const p=(slug,label,tld='de')=>({provider:'personio',slug,label,tld});
const sr=(slug,label,location)=>({provider:'smartrecruiters',slug,label,location});
const r=(provider,label,url,extra={})=>({provider,label,url,mode:'render',...extra});

export const markets=Object.freeze({
 leipzig:{id:'leipzig',label:'Leipzig',country:'DE',places:['leipzig','sachsen','saxony'],boards:[
   p('adragos-leipzig','Adragos Pharma Leipzig'),sr('DreesSommerSE','Drees & Sommer','Leipzig'),
   p('cargobeamer','CargoBeamer'),g('staffbase','Staffbase'),g('flix','Flix'),g('prisma6','PRISMA'),
   r('personio-html','Adragos Leipzig (rendered)','https://adragos-leipzig.jobs.personio.de/'),
 ]},
 berlin:{id:'berlin',label:'Berlin',country:'DE',places:['berlin'],boards:[
   p('christundcompany','Christ & Company group'),sr('Vattenfall','Vattenfall','Berlin'),
   sr('DeliveryHero','Delivery Hero','Berlin'),g('staffbase','Staffbase'),g('flix','Flix'),
   g('n26','N26'),g('intercom','Intercom'),g('hellofresh','HelloFresh'),
   r('zalando','Zalando','https://jobs.zalando.com/en/jobs?query=marketing'),
 ]},
 munich:{id:'munich',label:'Munich',country:'DE',places:['munich','münchen','muenchen'],boards:[
   p('personio','Personio'),a('egym','EGYM'),a('holidu','Holidu'),p('westwing','Westwing'),g('celonis','Celonis'),g('flix','Flix'),
 ]},
 frankfurt:{id:'frankfurt',label:'Frankfurt am Main',country:'DE',places:['frankfurt','hesse','hessen'],boards:[
   p('bloomwell','Bloomwell','com'),p('cotinga','COTINGA'),g('verve','Verve'),
   g('mongodb','MongoDB',{withList:true}),g('datadog','Datadog',{withList:true}),g('flix','Flix'),
 ]},
});
// National sources that are not tied to one city.
export const national=Object.freeze([
 r('zalando','Zalando','https://jobs.zalando.com/en/jobs?query=marketing'),
]);
