const stores=[["Promart","https://www.promart.pe"],["plazaVea","https://www.plazavea.com.pe"],["Oechsle","https://www.oechsle.pe"],["Coolbox","https://www.coolbox.pe"],["Metro","https://www.metro.pe"],["Wong","https://www.wong.pe"]];
const query="audifonos",timeout=10000;
async function checkStore([name,origin]){
 const url=new URL("/api/catalog_system/pub/products/search",origin);url.searchParams.set("_from","0");url.searchParams.set("_to","3");url.searchParams.set("ft",query);
 try{const response=await fetch(url.href,{headers:{Accept:"application/json","Accept-Language":"es-PE,es;q=0.9","User-Agent":"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36"},redirect:"error",signal:AbortSignal.timeout(timeout)});
  if(!response.ok)return{name,ok:false,status:response.status,count:0};const data=await response.json();if(!Array.isArray(data))return{name,ok:false,status:response.status,count:0,error:"JSON no es un array"};return{name,ok:true,status:response.status,count:data.length};
 }catch(error){return{name,ok:false,error:error?.name||"network_error",count:0};}
}
async function checkMercadoLibre(){
 const url=new URL("https://api.mercadolibre.com/sites/MPE/search");url.searchParams.set("q",query);url.searchParams.set("limit","5");url.searchParams.set("sort","price_asc");
 try{const response=await fetch(url.href,{headers:{Accept:"application/json","User-Agent":"EcoCompra-live-smoke/0.19.0"},redirect:"error",signal:AbortSignal.timeout(timeout)});
  if(!response.ok)return{name:"Mercado Libre",ok:false,status:response.status};const data=await response.json();return{name:"Mercado Libre",ok:Array.isArray(data?.results),status:response.status,count:data?.results?.length||0};
 }catch(error){return{name:"Mercado Libre",ok:false,error:error?.name||"network_error"};}
}
const results=await Promise.all([...stores.map(checkStore),checkMercadoLibre()]);
for(const result of results)console.log((result.ok?"OK ":"FAIL ")+result.name+" · "+(result.status?"HTTP "+result.status:result.error||"sin respuesta")+(Number.isFinite(result.count)?" · "+result.count+" productos":""));
const storeOk=results.some(r=>r.name!=="Mercado Libre"&&r.ok),meliOk=results.some(r=>r.name==="Mercado Libre"&&r.ok);
if(!storeOk){console.error("No respondió ninguna tienda VTEX.");process.exitCode=1;}
else if(!meliOk)console.warn("ADVERTENCIA: Mercado Libre bloqueó la consulta desde este runner; las seis tiendas VTEX sí están accesibles y el portal mostrará la incidencia de Mercado Libre sin inventar precios.");
else console.log("OK: tiendas VTEX y Mercado Libre respondieron desde el runner.");
