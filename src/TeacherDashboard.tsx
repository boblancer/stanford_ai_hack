import { useEffect, useState } from 'react'
import { AlertTriangle, ArrowRight, BarChart3, Check, CheckCircle2, ClipboardList, Eye, FileText, HelpCircle, ListChecks, MessageSquareText, Plus, Scale, Send, Sparkles, Target, Users, type LucideIcon } from 'lucide-react'
import ChemistryDemo, { Beaker, Molecule, molecules } from './ChemistryDemo'

const tabs = ['Assignment Builder', 'Preview', 'Insights', 'Results'] as const
const scenarios = [
  {id:'oil-water',label:'Why do oil and water not mix?',objective:'Students will understand how molecular shape and polarity affect how substances interact and why some materials mix while others do not.'},
  {id:'detergent',label:'How does detergent clean greasy dishes?',objective:'Students will explain how a molecule with both polar and nonpolar regions lets water carry grease away.'},
  {id:'salt',label:'Why does salt dissolve in water but not in oil?',objective:'Students will use charge patterns to predict which solvents dissolve ionic and polar substances.'},
]
const misconceptions = [
  'Thinks polarity means extra charge is added.',
  'Believes all oxygen-containing molecules are polar.',
  'Thinks oil and water separate only because of density.',
  'Understands which mix but not why.',
  'Does not connect shape to charge distribution.',
  'Thinks detergent simply destroys oil.',
]
const sampleResults = [
  {name:'Ava Chen',progress:6,score:'92%',time:'41 min',status:'Completed'},
  {name:'Liam Ortiz',progress:6,score:'85%',time:'53 min',status:'Completed'},
  {name:'Maya Patel',progress:4,score:'—',time:'32 min',status:'In progress'},
  {name:'Noah Kim',progress:2,score:'—',time:'12 min',status:'In progress'},
  {name:'Sofia Rossi',progress:0,score:'—',time:'—',status:'Not started'},
]
const stepStats = [['Observe',96],['Predict',91],['Explore',84],['Compare',67],['Explain',58],['Apply',49]] as const

type Draft = {picked:string[],scenario:string,difficulty:string,questions:number,hints:boolean,explanations:boolean,reflection:boolean,time:string,retakes:boolean,shuffle:boolean}
const defaults:Draft = {picked:molecules.map(m=>m.id),scenario:'oil-water',difficulty:'Middle School / High School',questions:8,hints:true,explanations:true,reflection:true,time:'45–55 min',retakes:true,shuffle:false}

function Toggle({on,onClick,label}:{on:boolean,onClick:()=>void,label:string}) {
  return <label className="setting-row"><span>{label}</span><button className={`toggle ${on?'on':''}`} onClick={onClick} role="switch" aria-checked={on} aria-label={label}><span/></button></label>
}

export default function TeacherDashboard(){
  const [tab,setTab]=useState<typeof tabs[number]>('Assignment Builder')
  const [draft,setDraft]=useState<Draft>(()=>({...defaults,...JSON.parse(localStorage.getItem('chem-assignment')||'{}')}))
  const [saved,setSaved]=useState(false),[assigned,setAssigned]=useState(()=>localStorage.getItem('chem-assigned')==='1'),[addNote,setAddNote]=useState(false)
  useEffect(()=>{if(!saved)return;const id=setTimeout(()=>setSaved(false),2200);return()=>clearTimeout(id)},[saved])
  const set=<K extends keyof Draft>(k:K,v:Draft[K])=>setDraft(d=>({...d,[k]:v}))
  const toggleMol=(id:string)=>setDraft(d=>({...d,picked:d.picked.includes(id)?d.picked.filter(x=>x!==id):[...d.picked,id]}))
  const scenario=scenarios.find(s=>s.id===draft.scenario)!
  const compare=Math.max(1,Math.round(draft.questions/4)), sentence=1, explain=draft.explanations?1:0, mc=draft.questions-compare-sentence-explain
  const counts:[LucideIcon,string,number][]=[[ListChecks,'Multiple Choice',mc],[Scale,'Compare & Predict',compare],[FileText,'Complete the Sentence',sentence],[MessageSquareText,'Explain in Your Own Words',explain]]
  const valid=draft.picked.length>=2

  const Builder=<div className="builder-layout">
    <div className="builder-main">
      <section className="builder-card"><h2><b>1.</b> Choose Molecules</h2><p>Select molecules students will explore.</p>
        <div className="mol-grid">{molecules.map(m=><button key={m.id} className={`mol-tile ${draft.picked.includes(m.id)?'picked':''}`} onClick={()=>toggleMol(m.id)} aria-pressed={draft.picked.includes(m.id)}><span className="tile-check">{draft.picked.includes(m.id)&&<Check/>}</span><Molecule id={m.id}/><b>{m.name}</b><small>{m.formula}</small></button>)}
          <button className="mol-tile add-tile" onClick={()=>setAddNote(v=>!v)}><Plus/><b>Add Molecule</b></button></div>
        {addNote&&<div className="feedback try"><Sparkles/>Custom molecules are coming soon — Eduvance AI will build any molecule you request.</div>}
        {!valid&&<div className="feedback try"><AlertTriangle/>Pick at least two molecules so students can compare shapes and charge patterns.</div>}</section>
      <section className="builder-card"><h2><b>2.</b> Real-World Scenario</h2>
        <select className="builder-select" value={draft.scenario} onChange={e=>set('scenario',e.target.value)}>{scenarios.map(s=><option value={s.id} key={s.id}>{s.label}</option>)}</select></section>
      <section className="builder-card"><h2><b>3.</b> Lesson Settings</h2>
        <label className="setting-row"><span>Difficulty</span><select className="builder-select" value={draft.difficulty} onChange={e=>set('difficulty',e.target.value)}>{['Middle School','Middle School / High School','High School'].map(x=><option key={x}>{x}</option>)}</select></label>
        <label className="setting-row"><span>Number of Questions</span><select className="builder-select slim" value={draft.questions} onChange={e=>set('questions',+e.target.value)}>{[4,6,8,10].map(n=><option key={n}>{n}</option>)}</select></label>
        <Toggle label="Show Hints to Students" on={draft.hints} onClick={()=>set('hints',!draft.hints)}/>
        <Toggle label="Require Explanations" on={draft.explanations} onClick={()=>set('explanations',!draft.explanations)}/>
        <Toggle label="Include Exit Reflection" on={draft.reflection} onClick={()=>set('reflection',!draft.reflection)}/></section>
      <section className="builder-card"><h2><b>4.</b> Assignment Options</h2>
        <label className="setting-row"><span>Estimated Time</span><select className="builder-select slim" value={draft.time} onChange={e=>set('time',e.target.value)}>{['30–40 min','45–55 min','60+ min'].map(x=><option key={x}>{x}</option>)}</select></label>
        <Toggle label="Allow Retakes" on={draft.retakes} onClick={()=>set('retakes',!draft.retakes)}/>
        <Toggle label="Shuffle Question Order" on={draft.shuffle} onClick={()=>set('shuffle',!draft.shuffle)}/></section>
      <div className="builder-actions">
        <button className="draft-button" onClick={()=>{localStorage.setItem('chem-assignment',JSON.stringify(draft));setSaved(true)}}>{saved?<><Check/>Draft saved</>:'Save Draft'}</button>
        <button className="assign-button" disabled={!valid} onClick={()=>{localStorage.setItem('chem-assignment',JSON.stringify(draft));localStorage.setItem('chem-assigned','1');setAssigned(true)}}><Send/>Assign to Class</button></div>
      {assigned&&<div className="assigned-banner"><CheckCircle2/><div><b>Assigned to Period 3 · Chemistry</b><span>Students see this lab in their dashboard. Track progress in the Results tab.</span></div></div>}
    </div>
    <aside className="builder-rail">
      <section className="rail-card"><h3>Lesson Preview</h3><div className="rail-scene"><Beaker/><div className="rail-mols">{draft.picked.slice(0,3).map(id=><Molecule id={id} key={id}/>)}</div></div>
        <p>Students observe, explore {draft.picked.length} molecule{draft.picked.length===1?'':'s'}, compare charge patterns, test mixing, and answer “{scenario.label}”</p>
        <button className="rail-link" onClick={()=>setTab('Preview')}>Preview Full Lesson<ArrowRight/></button></section>
      <section className="rail-card objective"><h3><Target/>Learning Objective</h3><p>{scenario.objective}</p></section>
      <section className="rail-card"><h3><ClipboardList/>Questions in This Assignment</h3>
        {counts.filter(([,,n])=>n>0).map(([Icon,label,n])=><div className="count-row" key={label}><Icon/><span>{label}</span><b>{n}</b></div>)}
        <div className="count-row total"><span>Total</span><b>{draft.questions}</b></div></section>
      <section className="rail-card warn"><h3><AlertTriangle/>Common Misconceptions</h3><ul>{misconceptions.map(m=><li key={m}>{m}</li>)}</ul></section>
    </aside>
  </div>

  const Insights=<div className="insights-layout">
    <div className="stat-tiles">{[['Class completion','72%'],['Average score','81%'],['Average time','44 min'],['Most-missed step','Explain']].map(([k,v])=><div className="stat-tile" key={k}><span>{k}</span><b>{v}</b></div>)}</div>
    <section className="builder-card"><h2><b><BarChart3/></b> Step Completion</h2><p>Share of students who finished each activity.</p>
      {stepStats.map(([s,v])=><div className="insight-bar" key={s}><span>{s}</span><div><i style={{width:`${v}%`}}/></div><b>{v}%</b></div>)}</section>
    <section className="builder-card"><h2><b><HelpCircle/></b> Misconception Hotspots</h2><p>Based on answers to compare and explain questions.</p>
      {[['Polarity means extra charge is added',9],['Separation is only about density',7],['All oxygen molecules are polar',5]].map(([m,n])=><div className="insight-bar amber" key={m}><span>{m}</span><div><i style={{width:`${(n as number)/12*100}%`}}/></div><b>{n} students</b></div>)}</section>
  </div>

  const Results=assigned?<section className="builder-card results-card"><h2><b><Users/></b> Period 3 · Chemistry</h2><p>Sample data — live results appear as students submit.</p>
    <table className="results-table"><thead><tr><th>Student</th><th>Progress</th><th>Score</th><th>Time</th><th>Status</th></tr></thead><tbody>
      {sampleResults.map(r=><tr key={r.name}><td>{r.name}</td><td><div className="progress-track"><i style={{width:`${r.progress/6*100}%`}}/></div><small>{r.progress} / 6</small></td><td>{r.score}</td><td>{r.time}</td><td><span className={`status s-${r.status.split(' ')[0].toLowerCase()}`}>{r.status}</span></td></tr>)}
    </tbody></table></section>
    :<section className="builder-card empty-results"><Users/><h2>No results yet</h2><p>Assign this lab to a class from the Assignment Builder tab to start collecting student results.</p><button className="assign-button" onClick={()=>setTab('Assignment Builder')}>Go to Assignment Builder</button></section>

  return <main id="dash-main" className="teacher-dash"><header className="lab-header"><div><span className="lab-icon"><Users/></span><div><h1>Teacher Dashboard</h1><p>Design the Chemistry Visual Lab assignment for your class</p></div></div><div className="lab-tools"><a className="preview-student" href="#demo"><Eye/>Preview as Student</a></div></header>
    <nav className="dash-tabs" aria-label="Dashboard sections">{tabs.map(t=><button key={t} className={t===tab?'current':''} onClick={()=>setTab(t)}>{t}</button>)}</nav>
    <div className="dash-screen">{tab==='Assignment Builder'?Builder:tab==='Preview'?<div className="preview-embed"><div className="preview-note"><Eye/>You are viewing the lab exactly as students will.</div><ChemistryDemo/></div>:tab==='Insights'?Insights:Results}</div>
  </main>
}
