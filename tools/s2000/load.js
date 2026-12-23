const {chromium}=require('/opt/node-tools/node_modules/playwright');const http=require('http'),fs=require('fs'),path=require('path');
const D='/mnt/user-data/uploads/s2000',P=__dirname+'/pk';
exports.open=async()=>{const srv=http.createServer((q,s)=>{const f=path.join(D,decodeURI(q.url.split('?')[0]));if(!f.startsWith(D)){s.writeHead(403);return s.end()}fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);return s.end()}s.writeHead(200,{'content-type':f.endsWith('.html')?'text/html; charset=utf-8':'application/json'});s.end(d)})}).listen(0);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1000,height:640}});
p.on('pageerror',e=>console.log('PE',e.message));
await p.route('**/*',r=>{const u=r.request().url();if(u.includes('three@0.160.0/'))return r.fulfill({path:P+'/three160/'+u.split('three@0.160.0/')[1],contentType:'text/javascript'});if(u.startsWith('http://localhost'))return r.continue();return r.abort()});
await p.goto('http://localhost:'+srv.address().port+'/s2000-rat-rod.html');await p.waitForFunction(()=>window.__s2k&&__s2k.parts.some(q=>q.id==='rearpanel'),null,{timeout:90000});await p.waitForTimeout(4000);
p.done=async()=>{await b.close();srv.close()};return p}
