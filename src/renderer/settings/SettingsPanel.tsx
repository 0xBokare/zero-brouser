import {useEffect,useState} from 'react';
import type {Settings} from '../../shared/contracts';
export function SettingsPanel({settings,save}:{settings:Settings;save:(s:Settings)=>Promise<void>}){
 const [draft,setDraft]=useState(settings),[saving,setSaving]=useState(false);
 useEffect(()=>setDraft(settings),[settings]);
 function update<K extends keyof Settings>(key:K,value:Settings[K]){setDraft(s=>({...s,[key]:value}));}
 return <div className="settings-workspace"><div className="eyebrow">LOCAL PREFERENCES</div><h1>Settings</h1><p className="muted">Stored locally in the trusted application process.</p>
 <form onSubmit={e=>{e.preventDefault();setSaving(true);void save(draft).finally(()=>setSaving(false));}}>
 <div className="settings-group"><h2>Browser</h2><label>Homepage<input aria-label="Homepage" type="url" required value={draft.homepage} onChange={e=>update('homepage',e.target.value)}/></label>
 <label>Search engine<select aria-label="Search engine" value={draft.searchEngine} onChange={e=>update('searchEngine',e.target.value as Settings['searchEngine'])}><option value="duckduckgo">DuckDuckGo</option><option value="google">Google</option><option value="bing">Bing</option></select></label>
 <label>Default page zoom · {Math.round(draft.defaultZoom*100)}%<input aria-label="Default page zoom" type="range" min=".75" max="2" step=".25" value={draft.defaultZoom} onChange={e=>update('defaultZoom',Number(e.target.value))}/></label></div>
 <div className="settings-group"><h2>Privacy</h2><label className="checkbox-label"><input type="checkbox" checked={draft.rememberHistory} onChange={e=>update('rememberHistory',e.target.checked)}/> Remember future browsing history</label><p className="muted">Private tabs never record history. Disabling history does not erase existing entries; use Clear history in Library.</p></div>
 <div className="settings-group"><h2>Appearance and workspace</h2><label>Theme<select aria-label="Theme" value={draft.theme} onChange={e=>update('theme',e.target.value as Settings['theme'])}><option value="dark">Dark — Zero</option><option value="light">Light</option></select></label>
 <label>Terminal font size · {draft.terminalFontSize}px<input aria-label="Terminal font size" type="range" min="11" max="24" value={draft.terminalFontSize} onChange={e=>update('terminalFontSize',Number(e.target.value))}/></label>
 <label>Terminal height · {draft.terminalHeight}px<input type="range" min="140" max="600" value={draft.terminalHeight} onChange={e=>update('terminalHeight',Number(e.target.value))}/></label>
 <label>Inspector width · {draft.inspectorWidth}px<input type="range" min="240" max="600" value={draft.inspectorWidth} onChange={e=>update('inspectorWidth',Number(e.target.value))}/></label>
 <label className="checkbox-label"><input type="checkbox" checked={draft.inspectorVisible} onChange={e=>update('inspectorVisible',e.target.checked)}/> Show inspector</label><label className="checkbox-label"><input type="checkbox" checked={draft.activityCollapsed} onChange={e=>update('activityCollapsed',e.target.checked)}/> Collapse activity sidebar</label></div>
 <button className="primary" type="submit" disabled={saving}>{saving?'Saving…':'Save settings'}</button></form></div>;
}
