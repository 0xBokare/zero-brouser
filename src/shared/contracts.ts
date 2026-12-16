import {z} from 'zod';
export const workflowStatusSchema=z.object({operationId:z.string(),workflowName:z.string(),origin:z.string(),tabId:z.number(),executionType:z.enum(['workflow','extension']).optional(),capabilities:z.array(z.string()).optional(),status:z.enum(['running','completed','failed','cancelled']),currentStep:z.number(),completedSteps:z.number(),totalSteps:z.number(),operations:z.number(),elapsedMs:z.number(),events:z.array(z.object({step:z.number(),action:z.string(),status:z.string()})),errorCode:z.string().optional()});
export type WorkflowStatus=z.infer<typeof workflowStatusSchema>;
export const workflowApprovalSchema=z.object({approvalRequired:z.literal(true),command:z.string(),origin:z.string(),workflowName:z.string(),capabilities:z.array(z.string()),steps:z.array(z.string()),operationCount:z.number(),deadlineMs:z.number(),planDigest:z.string().regex(/^[a-f0-9]{64}$/),tabId:z.number().int().positive(),documentId:z.string().min(1).max(256),expiresAt:z.number().int(),warning:z.string()});
export type WorkflowApproval=z.infer<typeof workflowApprovalSchema>;
export type ScriptLibraryRequest={action:'list'|'import'}|{action:'validate';script:unknown}|{action:'save';id:string|null;script:unknown}|{action:'delete'|'export';id:string};
export type WorkflowLibraryRequest={action:'list'|'import'|'recording'}|{action:'validate';workflow:unknown}|{action:'save';id:string|null;workflow:unknown}|{action:'delete'|'export';id:string};
export const datasetStateSchema=z.object({datasetId:z.string().nullable(),revision:z.number().nullable(),producer:z.enum(['manual','workflow','extension']).nullable(),collecting:z.boolean()});
export type DatasetState=z.infer<typeof datasetStateSchema>;
export const tabSchema=z.object({datasetState:datasetStateSchema.optional(),id:z.number().int(),title:z.string(),favicon:z.string().max(32768).optional(),connection:z.enum(['none','pending','http','https','failed']).optional(),automationSession:z.object({origin:z.string(),expires:z.number(),remaining:z.number(),classes:z.array(z.string())}).nullable().optional(),url:z.string(),document:z.string(),scanGeneration:z.number().int(),loading:z.boolean(),canGoBack:z.boolean().optional(),canGoForward:z.boolean().optional(),private:z.boolean(),crashed:z.boolean(),busy:z.boolean(),blocked:z.boolean().optional(),watch:z.object({active:z.boolean(),dirty:z.boolean(),frameOrigin:z.string().nullable(),expiresAt:z.number().nullable()}).optional(),frameOrigin:z.string().nullable().optional(),workflowStatus:workflowStatusSchema.nullable().optional(),recorderStatus:z.object({status:z.enum(['recording','paused','stopped']),steps:z.number(),origin:z.string()}).nullable().optional()});
export const aboutSchema=z.object({version:z.string(),electron:z.string(),chromium:z.string(),license:z.literal('MIT')});
export type About=z.infer<typeof aboutSchema>;
export const layoutSchema=z.object({workspace:z.enum(['hidden','docked','floating']),terminal:z.enum(['hidden','docked','floating']),side:z.enum(['left','right']),tool:z.enum(['browser','workflows','operations','scripts','network','security','extensions','datasets','library','settings','help'])});
export type Layout=z.infer<typeof layoutSchema>;
export type Tool=Layout['tool'];
export type LayoutAction={action:'mode';kind:'workspace'|'terminal';mode:Layout['workspace']}|{action:'side';side:Layout['side']}|{action:'tool';tool:Tool}|{action:'reset'};
export const stateSchema=z.object({layout:layoutSchema.optional(),about:aboutSchema.optional(),revision:z.number().int(),active:z.number().int(),tabs:z.array(tabSchema)});
export const elementSchema=z.object({id:z.string(),tabId:z.number().optional(),documentId:z.string().optional(),scanGeneration:z.number().optional(),name:z.string(),type:z.string(),tag:z.string(),connected:z.boolean(),visible:z.boolean(),enabled:z.boolean(),readOnly:z.boolean(),sensitive:z.boolean(),inputType:z.string(),rect:z.object({x:z.number(),y:z.number(),width:z.number(),height:z.number()}),hit:z.boolean(),shadow:z.boolean().optional(),frameId:z.string().optional(),frameDocument:z.string().optional(),frameOrigin:z.string().optional(),supportedActions:z.array(z.string()).optional(),editable:z.boolean().optional()});
export const domTreeSchema=z.object({rows:z.array(z.object({tag:z.string().max(64),depth:z.number().int().min(0).max(16),shadow:z.boolean(),children:z.number().int().min(0).max(100000),openShadow:z.boolean()})).max(500),truncated:z.boolean()});
export type DomTree=z.infer<typeof domTreeSchema>;
export const scanSchema=z.object({elements:z.array(elementSchema)});
export const frameSchema=z.object({id:z.string(),origin:z.string(),main:z.boolean(),supported:z.boolean(),selected:z.boolean()});
export type FrameChoice=z.infer<typeof frameSchema>;
export const resultSchema=z.object({ok:z.boolean(),operationId:z.string(),tabId:z.number(),documentId:z.string(),scanGeneration:z.number(),command:z.string().optional(),durationMs:z.number(),message:z.string(),code:z.string().optional(),data:z.unknown().optional()});
export const commandSchema=z.object({name:z.string(),description:z.string(),min:z.number(),max:z.number(),capabilities:z.array(z.string()),sensitive:z.boolean().optional(),example:z.string().optional()});
export const settingsSchema=z.object({homepage:z.string(),searchEngine:z.enum(['duckduckgo','google','bing']),theme:z.enum(['dark','light']),terminalFontSize:z.number().int().min(11).max(24),inspectorVisible:z.boolean(),inspectorWidth:z.number().int().min(240).max(600),terminalHeight:z.number().int().min(140).max(600),activityCollapsed:z.boolean(),rememberHistory:z.boolean().default(true),onboardingDismissed:z.boolean().default(false),defaultZoom:z.number().min(.75).max(2)});
const entry=z.object({url:z.string(),title:z.string(),visitedAt:z.number()});
export const librarySchema=z.object({history:z.array(entry),bookmarks:z.array(entry)});
export type BrowserTab=z.infer<typeof tabSchema>;
export type BrowserState=z.infer<typeof stateSchema>;
export type ElementReference=z.infer<typeof elementSchema>;
export type CommandResult=z.infer<typeof resultSchema>;
export type CommandSpec=z.infer<typeof commandSchema>;
export type Settings=z.infer<typeof settingsSchema>;
export type Library=z.infer<typeof librarySchema>;
export type LibraryAction='toggle-bookmark'|'clear-history'|'clear-bookmarks'|'clear-cache';
export type Bounds={x:number;y:number;width:number;height:number};
export interface InspectorSnapshot{operationId:string;tabId:number;documentId:string;scanGeneration:number;durationMs?:number;elements:ElementReference[]}
export type ExpectedContext={tabId:number;documentId:string};
export interface ZeroBridge{findPage(request:{text:string;direction:'new'|'next'|'previous'},expected:ExpectedContext):Promise<{matches:number;activeMatchOrdinal:number}>;clearFind(expected:ExpectedContext):Promise<boolean>;browserMenu(point:{x:number;y:number}):Promise<boolean>;edit(method:'copy'|'cut'|'paste'|'selectAll'):Promise<boolean>;terminalHistory(line:string|null,expected:ExpectedContext):Promise<string[]>;terminalPrefill(line:string,expected:ExpectedContext):Promise<boolean>;onTerminalPrefill(fn:(line:string,expected:ExpectedContext)=>void):()=>void;onChromeShortcut(fn:(action:string)=>void):()=>void;layout(action:LayoutAction):Promise<unknown>;exit():Promise<void>;command(line:string,expected?:ExpectedContext):Promise<unknown>;bounds(b:Bounds):void;getState():Promise<unknown>;onState(fn:(state:unknown)=>void):()=>void;getCommands():Promise<unknown>;getSettings():Promise<unknown>;saveSettings(s:Settings):Promise<unknown>;getLibrary():Promise<unknown>;libraryAction(action:LibraryAction,expected?:ExpectedContext):Promise<unknown>;workflowLibrary(request:WorkflowLibraryRequest,expected?:ExpectedContext):Promise<unknown>;scriptLibrary(request:ScriptLibraryRequest,expected?:ExpectedContext):Promise<unknown>;copy(text:string):Promise<boolean>;paste():Promise<string>}
declare global{interface Window{zero:ZeroBridge}}
export function matchesSnapshot(s:InspectorSnapshot|null,t:BrowserTab|undefined):boolean{return Boolean(s&&t&&!t.loading&&!t.crashed&&s.tabId===t.id&&s.documentId===t.document&&s.scanGeneration===t.scanGeneration);}
