import {useLayoutEffect,useRef} from 'react';
import {RequestScope} from '../../shared/request-scope.mjs';
export function useRequestScope(key:string){const ref=useRef<RequestScope|null>(null);if(!ref.current)ref.current=new RequestScope();const scope=ref.current;useLayoutEffect(()=>{scope.activate();return()=>scope.close();},[scope,key]);return scope;}
