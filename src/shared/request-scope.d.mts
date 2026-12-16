export interface RequestToken {readonly generation:number;readonly channel:string;readonly sequence:number}
export class RequestScope {activate():void;close():void;begin(channel?:string):RequestToken;cancel(channel:string):void;current(token:RequestToken):boolean;run<T>(token:RequestToken,call:()=>Promise<T>):Promise<T>}
