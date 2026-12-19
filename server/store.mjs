import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
const defaultPath=fileURLToPath(new URL('../data/truthlayer.sqlite',import.meta.url));
export function openStore(path=process.env.TRUTHLAYER_DB||defaultPath) {
  if(path!==':memory:') mkdirSync(dirname(path),{recursive:true});
  const db=new DatabaseSync(path);
  db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY, created TEXT NOT NULL, payload TEXT NOT NULL)');
  const insert=db.prepare('INSERT INTO reports VALUES (?, ?, ?)');
  const list=db.prepare('SELECT payload FROM reports ORDER BY created DESC LIMIT 500');
  return {save(report){insert.run(report.id,report.createdAt,JSON.stringify(report));},
    list(){return list.all().map(r=>JSON.parse(r.payload));},close(){db.close();}};
}
const stop=new Set(['the','and','for','with','from','that','this','near','was','are','has','have','a','an','in','of','to','is','on']);
export function similarity(a,b) {
  const words=s=>new Set((s.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)||[]).filter(w=>!stop.has(w)));
  const x=words(a),y=words(b);
  const common=[...x].filter(w=>y.has(w)).length;
  return x.size&&y.size?common/(x.size+y.size-common):0;
}
export function groupReports(reports) {
  const groups=[];
  for(const r of reports) {
    if(r.demo) {groups.push([r]);continue;}
    const group=groups.find(g=>!g[0].demo && similarity(g[0].claim,r.claim)>=0.65 && (g[0].location?.name||'')===(r.location?.name||''));
    if(group) group.push(r); else groups.push([r]);
  }
  return groups;
}
