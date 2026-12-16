/** Latest request per channel, scoped to one mounted workspace generation. */
export class RequestScope {
 constructor(){this.generation=0;this.active=false;this.sequence=new Map();}
 activate(){this.generation++;this.active=true;this.sequence.clear();}
 close(){this.generation++;this.active=false;this.sequence.clear();}
 begin(channel='action'){const sequence=(this.sequence.get(channel)||0)+1;this.sequence.set(channel,sequence);return Object.freeze({generation:this.generation,channel,sequence});}
 cancel(channel){this.begin(channel);}
 current(token){return this.active&&token.generation===this.generation&&this.sequence.get(token.channel)===token.sequence;}
 async run(token,call){if(!this.current(token))throw Error('Workspace context changed');const result=await call();if(!this.current(token))throw Error('Workspace context changed');return result;}
}
