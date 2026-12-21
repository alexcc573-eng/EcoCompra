import test from "node:test";
import assert from "node:assert/strict";
import { handleMarketplaceSearch, onRequestOptions } from "../functions/api/search-marketplace.js";
const req=(url,headers={})=>new Request(url,{method:"GET",headers});
const item=(id,price,overrides={})=>({id,title:"Audífonos de prueba",condition:"new",currency_id:"PEN",price,permalink:"https://www.mercadolibre.com.pe/p/"+id,thumbnail:"http://http2.mlstatic.com/test.jpg",seller:{nickname:"Tienda oficial"},available_quantity:3,shipping:{free_shipping:true},attributes:[{id:"BRAND",value_name:"Marca"},{id:"MODEL",value_name:"Modelo"},{id:"GTIN",value_name:"7501234567890"}],...overrides});
test("Mercado Libre returns new PEN offers sorted by price and never caches",async()=>{
 let requested;
 const response=await handleMarketplaceSearch({request:req("https://ecocompra.test/api/search-marketplace?q=audifonos",{origin:"https://ecocompra.test"})},async(url,options)=>{
  requested={url:new URL(url),options};
  return new Response(JSON.stringify({results:[item("MLB-2",1299),item("MLB-1",899),item("USED",500,{condition:"used"}),item("USD",700,{currency_id:"USD"})]}),{status:200,headers:{"content-type":"application/json"}});
 });
 const payload=await response.json();
 assert.equal(response.status,200);assert.equal(payload.ok,true);assert.equal(payload.results.length,2);
 assert.equal(payload.results[0].offers[0].amount,899);assert.equal(payload.results[0].offers[0].currency,"PEN");
 assert.equal(payload.results[0].offers[0].source,"store_api");assert.equal(payload.results[0].offers[0].shipping,0);
 assert.equal(payload.results[0].identifiers.gtin[0],"7501234567890");
 assert.equal(requested.url.hostname,"api.mercadolibre.com");assert.equal(requested.url.searchParams.get("sort"),"price_asc");
 assert.equal(requested.options.redirect,"follow");assert.match(response.headers.get("cache-control"),/no-store/);
});
test("rejects invalid and cross-origin requests before querying the marketplace",async()=>{
 let called=false;
 const invalid=await handleMarketplaceSearch({request:req("https://ecocompra.test/api/search-marketplace?q=a")},async()=>{called=true;return new Response("{}");});
 const blocked=await handleMarketplaceSearch({request:req("https://ecocompra.test/api/search-marketplace?q=audifonos",{origin:"https://attacker.example"})},async()=>{called=true;return new Response("{}");});
 assert.equal(invalid.status,400);assert.equal(blocked.status,403);assert.equal(called,false);
});
test("allows the Android WebView origin and handles preflight without D1",async()=>{
 const response=await handleMarketplaceSearch({request:req("https://ecocompra.test/api/search-marketplace?q=audifonos",{origin:"https://appassets.androidplatform.net"})},async()=>new Response(JSON.stringify({results:[]}),{status:200}));
 assert.equal(response.status,200);assert.equal(response.headers.get("Access-Control-Allow-Origin"),"https://appassets.androidplatform.net");
 const preflight=await onRequestOptions({request:new Request("https://ecocompra.test/api/search-marketplace",{method:"OPTIONS",headers:{origin:"https://appassets.androidplatform.net"}}),env:{}});
 assert.equal(preflight.status,204);assert.equal(preflight.headers.get("Access-Control-Allow-Origin"),"https://appassets.androidplatform.net");
});

import { handleWebProductSearch } from "../functions/api/search-web.js";
test("storefront search isolates outages and rejects external product links",async()=>{
 const response=await handleWebProductSearch({request:req("https://eco.test/api/search-web?q=taladro&source=stores")},async url=>{
   if(url.includes("ripley"))throw Error("timeout");
   if(url.includes("falabella"))return new Response('<a href="/falabella-pe/product/12345/Taladro">Taladro Bosch</a>',{headers:{"content-type":"text/html"}});
   if(!url.includes("mercadolibre"))return new Response("",{status:403});
   const item={"@type":"Product",name:"Taladro Makita",url:"https://articulo.mercadolibre.com.pe/MPE-12345-taladro",offers:{price:140,priceCurrency:"PEN"}};
   return new Response('<script type="application/ld+json">'+JSON.stringify({"@type":"ItemList",itemListElement:[{item},{item:{...item,url:"https://malicious.example/MPE-12345"}}]})+'</script>',{headers:{"content-type":"text/html"}});
 });
 const data=await response.json();
 assert.equal(data.results.length,2);
 assert.equal(data.results.find(p=>p.source==="Mercado Libre").price,140);
 assert.equal(data.results.find(p=>p.source==="Falabella").price,null);
});
test("optional marketplace bearer stays server-side and disallows redirects",async()=>{
 const response=await handleMarketplaceSearch({request:req("https://eco.test/api/search-marketplace?q=taladro"),env:{MELI_ACCESS_TOKEN:"test-value"}},async(url,opts)=>{
   assert.equal(opts.headers.Authorization,"Bearer test-value");
   assert.equal(opts.redirect,"error");
   return new Response("",{status:403});
 });
 const data=await response.json();
 assert.equal(data.code,"MARKETPLACE_AUTH_REQUIRED");
 assert.ok(!JSON.stringify(data).includes("test-value"));
});
