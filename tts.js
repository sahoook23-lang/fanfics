let lib,queue=Promise.resolve();
onmessage=({data:{id,text,voiceId}})=>{queue=queue.then(async()=>{try{
 lib??=await import('https://cdn.jsdelivr.net/npm/@diffusionstudio/vits-web@1.0.3/+esm');
 const blob=await lib.predict({text,voiceId},p=>{if(p.total>1e6)postMessage({progress:Math.round(p.loaded*100/p.total)})});
 postMessage({id,blob})}catch(e){postMessage({id,error:String(e.message||e)})}})};
