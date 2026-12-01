// Messenjer server: node server.js  (без зависимостей, Node 16+)
const http=require("http"),fs=require("fs"),path=require("path"),os=require("os");
const PORT=process.env.PORT||3000,FILE=path.join(__dirname,"data.json"),HTML=path.join(__dirname,"public","index.html");
let DB={users:{},chats:{},msgs:{}};try{DB=Object.assign(DB,JSON.parse(fs.readFileSync(FILE,"utf8")))}catch(e){}
let t=null;const persist=()=>{clearTimeout(t);t=setTimeout(()=>fs.writeFile(FILE,JSON.stringify(DB),()=>{}),400)};
const cl=new Set(),send=(r,ev,d)=>r.write(`event: ${ev}\ndata: ${JSON.stringify(d)}\n\n`);
http.createServer((req,res)=>{
 if(req.method==="GET"&&req.url==="/api/ping"){res.setHeader("Content-Type","application/json");return res.end('{"ok":1}')}
 if(req.url==="/api/stream"){res.writeHead(200,{"Content-Type":"text/event-stream","Cache-Control":"no-cache",Connection:"keep-alive","X-Accel-Buffering":"no"});send(res,"init",DB);cl.add(res);req.on("close",()=>cl.delete(res));return}
 if(req.method==="POST"&&(req.url==="/api/set"||req.url==="/api/del")){let b="";req.on("data",c=>{b+=c;if(b.length>3e6)req.destroy()});req.on("end",()=>{try{let{k,id,d}=JSON.parse(b);if(!DB[k]||typeof id!=="string")throw 0;
  if(req.url==="/api/set"){DB[k][id]=d}else{delete DB[k][id]}persist();cl.forEach(r=>send(r,"ch",{k,id,d:req.url==="/api/set"?d:null}));res.end("ok")}catch(e){res.statusCode=400;res.end("bad")}});return}
 fs.readFile(HTML,(e,h)=>{if(e){res.statusCode=404;return res.end("no index")}res.setHeader("Content-Type","text/html; charset=utf-8");res.end(h)});
}).listen(PORT,"0.0.0.0",()=>{console.log("Messenjer: http://localhost:"+PORT);for(const l of Object.values(os.networkInterfaces()).flat())if(l.family==="IPv4"&&!l.internal)console.log("В локальной сети: http://"+l.address+":"+PORT)});
setInterval(()=>cl.forEach(r=>r.write(":\n\n")),25000);
