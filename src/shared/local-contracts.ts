
export type LocalProfile='default'|'bash'|'zsh'|'fish'|'python'|'node';
export type LocalSession={id:string;name:string;profile:LocalProfile;cwd:string;status:'running'|'closing'|'exited';exitCode:number|null;pid:number|null;generation:number;script:string|null;interpreter:string|null;cleanup:'confirmed'|'unconfirmed'|null};
export type LocalGroup={id:string;sessions:string[];active:string;weight:number};
export type LocalDirection='horizontal'|'vertical';
export type LocalState={available:boolean;profiles:LocalProfile[];profile:'console'|'system';preferredProfile:LocalProfile;active:string|null;groups:LocalGroup[];direction:LocalDirection;maximized:string|null;sessions:LocalSession[]};
export type LocalOutput={entries:{seq:number;text:string}[];first:number;last:number;session:LocalSession};
export type TerminalRequest={action:'state'}|{action:'view';view:'console'|'system'}|{action:'preferred-profile';profile:LocalProfile}|{action:'create';profile:LocalProfile;folder?:string}|{action:'select'|'close'|'restart'|'stop'|'dismiss';id:string}|{action:'read';id:string;after:number}|{action:'input';id:string;text:string}|{action:'resize';id:string;cols:number;rows:number}|{action:'rename';id:string;name:string}|{action:'split';id:string;direction:LocalDirection}|{action:'move-group';id:string;group:string}|{action:'split-direction';direction:LocalDirection}|{action:'maximize-group';group:string|null}|{action:'group-size';group:string;weight:number};
export type ProjectProfiles={available:boolean;profiles:LocalProfile[]};
export type ProjectState={root:{id:string;path:string;name:string;trusted:boolean}|null;recents:string[];dirty:boolean};
export type ProjectEntry={name:string;path:string;kind:'directory'|'file'|'link'|'special'};
export type ProjectListing={entries:ProjectEntry[];truncated:boolean;scanned:number};
export type ProjectSearch=ProjectListing&{skipped:number;excluded:number;cancelled:boolean};
export type ProjectWatch={watched:number;skipped:number;truncated:boolean};
export type ProjectFile={path:string;text:string;revision:string};
export type ProjectRequest={action:'state'|'open'|'profiles'}|{action:'recent';index:number}|{action:'close';id:string}|{action:'trust'|'dirty';id:string;value:boolean}|{action:'list';id:string;path:string;query?:string}|{action:'search';id:string;token:string;query:string;includeDependencies:boolean}|{action:'search-cancel';id:string;token:string}|{action:'watch';id:string;paths:string[]}|{action:'read'|'delete';id:string;path:string}|{action:'create';id:string;path:string;kind:'file'|'directory'}|{action:'save';id:string;path:string;text:string;revision:string}|{action:'save-as';id:string;path:string;text:string}|{action:'move';id:string;path:string;to:string}|{action:'reveal';id:string;path:string;kind:'file'|'directory'}|{action:'terminal';id:string;path:string;profile:LocalProfile}|{action:'run';id:string;path:string;cwd?:string;interpreter?:string;profile:Exclude<LocalProfile,'default'>};
