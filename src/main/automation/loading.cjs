'use strict';
// Electron stop notifications are per WebContents, not per SDK session.
// Consume at most one stop for a loading interval in the same document.
function loadingTracker() {
 let documentId;
 return {
  start(id) { documentId=id; },
  stop(id) {
   const deliver=documentId!==undefined && id===documentId;
   documentId=undefined;
   return deliver;
  }
 };
}
module.exports={loadingTracker};
