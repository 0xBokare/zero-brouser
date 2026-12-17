export type AutomationRequest={action:'status'|'enable'|'disable'|'pair'|'stop-all'|'clear'}|{action:'approve';id:string;allow:boolean}|{action:'revoke';id:string};
export type Target={tabId:number;documentId:string;origin:string};
export type Client={id:string;label:string;capabilities:string[];target:Target;expires:number;quota?:{requestsRemaining:number;mutationsRemaining:number};operation?:{id:string;method:string}|null};
export type AutomationStatus={enabled:boolean;instance:string;version:number;socketPath:string|null;pairExpires:number|null;resources:{connections:number;pending:number;active:number;draining:number;queuedBytes:number};pending:Client[];clients:Client[];activity:{client:string;method:string;id:string;tabId:number|null;status:string;durationMs:number}[]};
export type Pairing={code:string;socketPath:string;instance:string;expires:number;target:Target};
