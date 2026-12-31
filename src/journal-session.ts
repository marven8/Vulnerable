/** Journal async results must belong to the most recent focused, foreground
 * session. A lock or app suspension invalidates outstanding async work. */
export function createJournalSessionFence(){
 let epoch=0,active=false;
 return {
  begin(){active=true;return ++epoch;},
  suspend(){active=false;++epoch;},
  current(){return epoch;},
  isActive(){return active;},
  accepts(token:number){return active&&token===epoch;},
 };
}
