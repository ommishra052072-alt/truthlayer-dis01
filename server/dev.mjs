import { createServer } from 'vite';
const args=process.argv.slice(2);
let requested;
if(args.length) {
  if(args.length!==2 || args[0]!=='--port' || !Number.isInteger(+args[1]) || +args[1]<1024 || +args[1]>65535) {
    console.error('Usage: npm run dev [-- --port 5174]');process.exit(1);
  }
  requested=+args[1];
}
let server;
for(const port of requested?[requested]:Array.from({length:11},(_,i)=>5173+i)) {
  const candidate=await createServer({configLoader:'runner',server:{host:'127.0.0.1',port,strictPort:true}});
  try {await candidate.listen();server=candidate;break;}
  catch(error) {
    await candidate.close();
    if(!/already in use|EADDRINUSE/i.test(error.message)) throw error;
    console.warn('Port '+port+' is occupied; trying the next available port.');
  }
}
if(!server) {console.error('No requested development port is available.');process.exit(1);}
server.printUrls();
let closing=false;
for(const signal of ['SIGINT','SIGTERM']) process.on(signal,async()=>{
  if(closing)return;closing=true;await server.close();process.exit(0);
});
