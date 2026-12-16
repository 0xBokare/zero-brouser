import type {BrowserTab,CommandSpec,ElementReference,FrameChoice} from './contracts';
export function sanitize(value:unknown):string;
export function mayRemember(line:string):boolean;
export function commandLabel(line:string,commands:CommandSpec[]):string|undefined;
export function displayInput(line:string,commands:CommandSpec[]):string;
export function completions(line:string,commands:CommandSpec[],refs:ElementReference[],tabs:BrowserTab[],frames?:FrameChoice[],identities?:{workflows?:string[];extensions?:string[]}):string[];
