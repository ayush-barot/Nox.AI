/* Pure planning helpers; never executes a model-generated command. */
const NoxV15=(()=>{
 function syncDecision(base,local,remote){
  if(!base||!local||!remote||base.user!==remote.user)return 'stop';
  const changed=base.hash!==local.hash,remoteChanged=base.revision!==remote.revision;
  return changed&&remoteChanged?'conflict':remoteChanged?'review-download':changed?'upload':'idle';
 }
 function plan(text){const rows=String(text).split('\n').map(s=>s.trim()).filter(Boolean);if(!rows.length||rows.length>6)throw Error('Enter 1–6 steps.');return rows.map(row=>{const m=row.match(/^(math|reason|gmail|drive|github):\s*(.+)$/i);if(!m||m[2].length>1000)throw Error('Use math:, reason:, gmail:, drive: or github: followed by an instruction.');return {tool:m[1].toLowerCase(),input:m[2]}})}
 return {syncDecision,plan};
})();
if(typeof module!=='undefined')module.exports=NoxV15;
