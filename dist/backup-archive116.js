/* Read only the unencrypted stored ZIP emitted by archive40. No generic archive extraction. */
const NoxBackupZip116=(()=>{
 const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
 const utf=new TextDecoder('utf-8',{fatal:true})
 const types={png:'image/png',jpg:'image/jpeg',gif:'image/gif',webp:'image/webp'}
 const table=Array.from({length:256},(_,v)=>{for(let i=0;i<8;i++)v=(v>>>1)^((v&1)?0xedb88320:0);return v})
 function crc(bytes){let c=-1;for(const v of bytes)c=(c>>>8)^table[(c^v)&255];return (~c)>>>0}
 function ids(chats){
  const out=new Set()
  for(const c of chats||[])for(const m of c){
   for(const k of [m.imageId,...(Array.isArray(m.imageIds)?m.imageIds:[]),...(Array.isArray(m.imageRefs)?m.imageRefs:[]),...NoxSite75.ids(m)])if(typeof k==='string'&&uuid.test(k))out.add(k)
  }
  return out
 }
 async function read(file,space,mobile){
  const max=mobile?32:64
  if(!file||file.size<22||file.size>max*1024*1024)throw Error('Choose an original Nox chats ZIP up to '+max+' MB. For larger backups, unzip and use the separate restore controls.')
  const bytes=new Uint8Array(await file.arrayBuffer()),v=new DataView(bytes.buffer),u16=n=>v.getUint16(n,true),u32=n=>v.getUint32(n,true),end=bytes.length-22
  if(u32(end)!==0x06054b50||u16(end+4)||u16(end+6)||u16(end+20)||u16(end+8)!==u16(end+10))throw Error('Not an original stored Nox ZIP.')
  const count=u16(end+10),central=u32(end+16),length=u32(end+12)
  if(count<4||count>2000||central+length!==end)throw Error('Invalid Nox ZIP directory.')
  const records=new Map(),ranges=[];let pos=central
  for(let i=0;i<count;i++){
   if(pos+46>end||u32(pos)!==0x02014b50)throw Error('Invalid Nox ZIP directory record.')
   const flags=u16(pos+8),method=u16(pos+10),checksum=u32(pos+16),size=u32(pos+24),compressed=u32(pos+20),nl=u16(pos+28),extra=u16(pos+30),comment=u16(pos+32),offset=u32(pos+42)
   if(flags!==0x800||method||size!==compressed||extra||comment||u16(pos+34)||u32(pos+38)||!nl||nl>100||pos+46+nl>end)throw Error('Unsupported archive format. Use the original ZIP exported by Nox.')
   const name=utf.decode(bytes.subarray(pos+46,pos+46+nl));pos+=46+nl
   if(!/^(?:restore\.json|images\.json|chats\.json|README\.txt|chat-[1-9]\d*\.md|images\/[a-f0-9-]{36}\.(?:png|jpg|gif|webp))$/i.test(name)||records.has(name.toLowerCase()))throw Error('Unexpected or duplicate Nox ZIP entry.')
   if(offset+30>central||u32(offset)!==0x04034b50||u16(offset+6)!==flags||u16(offset+8)!==method||u32(offset+14)!==checksum||u32(offset+18)!==size||u32(offset+22)!==size||u16(offset+26)!==nl||u16(offset+28))throw Error('ZIP headers do not agree.')
   const data=offset+30+nl,dataEnd=data+size
   if(dataEnd>central||utf.decode(bytes.subarray(offset+30,data))!==name)throw Error('Invalid ZIP file bounds.')
   const raw=bytes.subarray(data,dataEnd)
   if(crc(raw)!==checksum)throw Error('ZIP integrity check failed. Nothing imported.')
   records.set(name.toLowerCase(),{name,data,dataEnd,size});ranges.push([offset,dataEnd])
  }
  if(pos!==end)throw Error('Invalid ZIP record count.')
  ranges.sort((a,b)=>a[0]-b[0])
  if(ranges[0][0]!==0||ranges.at(-1)[1]!==central||ranges.some((x,i)=>i&&x[0]!==ranges[i-1][1]))throw Error('ZIP has overlapping or unexpected data.')
  function json(name){
   const r=records.get(name);if(!r||r.size>32000000)throw Error('Missing or oversized '+name+'.')
   return JSON.parse(utf.decode(bytes.subarray(r.data,r.dataEnd)))
  }
  const backup=NoxBackup.validate(json('restore.json'),space)
  if(!Array.isArray(backup.data.nox)||Object.keys(backup.data).some(k=>!['nox','projects'].includes(k)))throw Error('Choose a chats-with-images ZIP, not a different backup.')
  const refs=ids(backup.data.nox),manifest=json('images.json')
  if(!manifest||typeof manifest!=='object'||Array.isArray(manifest))throw Error('Invalid image manifest.')
  const images=[],used=new Set()
  for(const [id,name] of Object.entries(manifest)){
   const ext=typeof name==='string'?name.split('.').at(-1):''
   if(!uuid.test(id)||!refs.has(id)||!Object.hasOwn(types,ext)||name!=='images/'+id+'.'+ext||used.has(name.toLowerCase()))throw Error('Invalid image reference in ZIP.')
   const r=records.get(name.toLowerCase())
   if(!r||r.name!==name||!r.size||r.size>10000000)throw Error('Image file missing or exceeds 10 MB.')
   used.add(name.toLowerCase());images.push({id,blob:file.slice(r.data,r.dataEnd,types[ext])})
  }
  if([...records.keys()].some(name=>name.startsWith('images/')&&!used.has(name)))throw Error('Unlisted image in ZIP.')
  return {backup,images}
 }
 return {read,ids}
})()
