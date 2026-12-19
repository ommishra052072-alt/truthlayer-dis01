export function createLimiter({maxConcurrent=2,maxRequests=20,windowMs=60000,now=Date.now}={}) {
  const clients=new Map(); let active=0;
  return function acquire(client) {
    const time=now();
    for(const [key,value] of clients) if(time-value.start>=windowMs) clients.delete(key);
    if(active>=maxConcurrent) return null;
    if(!clients.has(client) && clients.size>=1024) return null;
    const record=clients.get(client)||{start:time,count:0};
    if(record.count>=maxRequests) return null;
    record.count++;clients.set(client,record);active++;
    let released=false;
    return ()=>{if(!released){released=true;active--;}};
  };
}
