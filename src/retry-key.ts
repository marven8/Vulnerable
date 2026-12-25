/** Memory-only retry identity. Same pending payload reuses its UUID; a changed
 * payload or explicit successful completion starts a new operation. No automatic
 * resend, background persistence, or content logging. */
export function createRetryKey(makeId:()=>string){
 let pending:{fingerprint:string;id:string}|null=null;
 return {
  forPayload(payload:unknown){
   const fingerprint=JSON.stringify(payload);
   if(pending?.fingerprint!==fingerprint)pending={fingerprint,id:makeId()};
   return pending.id;
  },
  complete(id:string){if(pending?.id===id)pending=null;},
  clear(){pending=null;},
 };
}
