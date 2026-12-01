// Messenjer server: node server.js  (без зависимостей, Node 16+)
const http=require("http"),fs=require("fs"),path=require("path"),os=require("os");
const PORT=process.env.PORT||3000,FILE=path.join(__dirname,"data.json"),HTML=path.join(__dirname,"public","index.html");
let DB={users:{},chats:{},msgs:{}};try{DB=Object.assign(DB,JSON.parse(fs.readFileSync(FILE,"utf8")))}catch(e){}
let t=null,seq=0,log=[];const seen=new Set();
const persist=()=>{clearTimeout(t);t=setTimeout(()=>fs.writeFile(FILE,JSON.stringify(DB),()=>{}),400)};
const rec=(k,id,d)=>{log.push({n:++seq,k,id,d});if(log.length>5000)log.shift()};
const json=(res,o)=>{res.setHeader("Content-Type","application/json");res.setHeader("Cache-Control","no-store");res.end(JSON.stringify(o))};
http.createServer((req,res)=>{
 if(req.url==="/api/ping")return json(res,{ok:1});
 if(req.url.startsWith("/api/sync")){let ip=req.headers["x-forwarded-for"]||req.socket.remoteAddress;if(!seen.has(ip)){seen.add(ip);console.log("Подключился клиент:",ip,"| всего адресов:",seen.size)}
  let since=+new URL(req.url,"http://x").searchParams.get("since")||0;
  if(!since||since>seq||(log.length&&since<log[0].n-1))return json(res,{full:DB,seq});
  return json(res,{ch:log.filter(x=>x.n>since),seq})}
 if(req.method==="POST"&&(req.url==="/api/set"||req.url==="/api/del")){let b="";req.on("data",c=>{b+=c;if(b.length>3e6)req.destroy()});req.on("end",()=>{try{let{k,id,d}=JSON.parse(b);if(!DB[k]||typeof id!=="string")throw 0;
  if(req.url==="/api/set"){DB[k][id]=d;rec(k,id,d)}else{delete DB[k][id];rec(k,id,null)}persist();res.end("ok")}catch(e){res.statusCode=400;res.end("bad")}});return}
 fs.readFile(HTML,(e,h)=>{if(e){res.statusCode=404;return res.end("no index")}res.setHeader("Content-Type","text/html; charset=utf-8");res.end(h)});
}).listen(PORT,"0.0.0.0",()=>{console.log("Messenjer: http://localhost:"+PORT);for(const l of Object.values(os.networkInterfaces()).flat())if(l.family==="IPv4"&&!l.internal)console.log("В локальной сети: http://"+l.address+":"+PORT)});
