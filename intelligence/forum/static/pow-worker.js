// A bounded work token for this site's one-time posting challenge.
self.onmessage=async({data:challenge})=>{
  const utf=new TextEncoder();
  try{
    for(let i=0;i<16777216;i+=128){
      const batch=Array.from({length:128},(_,n)=>crypto.subtle.digest('SHA-256',utf.encode(challenge+String(i+n))));
      const index=(await Promise.all(batch)).findIndex(buf=>new DataView(buf).getUint16(0)===0);
      if(index>=0){postMessage(i+index);return}
    }
  }catch{}
  postMessage(null);
}
