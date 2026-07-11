import { useEffect, useState } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { ArrowDown, ArrowRight, BarChart3, Beaker, BookOpen, ChevronRight, CircleDollarSign, Dna, FolderOpen, GraduationCap, Home, LayoutTemplate, Menu, Play, Settings, Sparkles, Users, X } from 'lucide-react'
import ChemistryDemo from './ChemistryDemo'
import TeacherDashboard from './TeacherDashboard'

const nav = [
  [Home, 'Home'], [Beaker, 'Demo'], [BookOpen, 'Subjects'], [LayoutTemplate, 'Templates'],
  [FolderOpen, 'My assignments'], [Users, 'Students'], [BarChart3, 'Analytics'],
  [GraduationCap, 'Resources'], [CircleDollarSign, 'Pricing'],
] as const

const subjects = [
  { name: 'Biology', line: 'Explore life at the molecular level', color: '#ff718f' },
  { name: 'Physics', line: 'Make invisible forces feel tangible', color: '#7163ef' },
  { name: 'Chemistry', line: 'Turn reactions into living stories', color: '#ef9b36' },
  { name: 'Earth science', line: 'Travel through our changing planet', color: '#4aa996' },
]

function Logo() {
  return <a href="#top" className="logo" aria-label="Eduvance home"><span className="logo-mark"><i/><i/><i/></span><span>Eduvance</span></a>
}

function Sidebar() {
  const hash = window.location.hash
  return <aside className="sidebar">
    <Logo />
    <nav aria-label="Primary navigation">
      {nav.map(([Icon, label], i) => {
        const href = `#${label.toLowerCase().replace(' ', '-')}`
        const active = hash === href || (i === 0 && !['#demo', '#my-assignments'].includes(hash))
        return <a className={active ? 'active' : ''} href={href} key={label}><Icon size={18}/><span>{label}</span></a>
      })}
    </nav>
    <div className="sidebar-bottom"><a href="#settings"><Settings size={18}/>Settings</a><a className="signin" href="#signin">Sign in<ChevronRight size={16}/></a></div>
  </aside>
}

function MobileNav() {
  const [open, setOpen] = useState(false)
  return <><header className="mobile-head"><Logo/><button onClick={() => setOpen(!open)} aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}>{open ? <X/> : <Menu/>}</button></header>
    <AnimatePresence>{open && <motion.div className="mobile-menu" initial={{opacity:0,y:-12}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-12}}>
      {nav.slice(0,5).map(([Icon,label]) => <a href={`#${label.toLowerCase().replace(' ', '-')}`} onClick={() => setOpen(false)} key={label}><Icon size={19}/>{label}</a>)}
    </motion.div>}</AnimatePresence></>
}

function SubjectCard() {
  const [index,setIndex] = useState(0)
  useEffect(() => { const id = setInterval(() => setIndex(i => (i+1)%subjects.length), 6000); return () => clearInterval(id) }, [])
  const item = subjects[index]
  return <motion.button className="subject-card" aria-label={`Explore ${item.name}`} initial={{opacity:0,y:35}} animate={{opacity:1,y:0}} transition={{delay:1,duration:.65}}>
    <AnimatePresence mode="wait"><motion.span key={item.name} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-8}} className="subject-inner">
      <span className="subject-label"><i style={{color:item.color}}><Dna size={29}/></i>{item.name}</span><strong>{item.line}</strong><span className="card-arrow"><ArrowRight size={21}/></span>
    </motion.span></AnimatePresence>
  </motion.button>
}

export default function App() {
  const [route, setRoute] = useState(window.location.hash)
  const reduced = useReducedMotion()
  useEffect(() => { const update = () => setRoute(window.location.hash); window.addEventListener('hashchange', update); return () => window.removeEventListener('hashchange', update) }, [])
  if (route === '#demo') return <div className="app demo-app"><a className="skip" href="#demo-main">Skip to lesson</a><Sidebar/><MobileNav/><ChemistryDemo/></div>
  if (route === '#my-assignments') return <div className="app demo-app"><a className="skip" href="#dash-main">Skip to dashboard</a><Sidebar/><MobileNav/><TeacherDashboard/></div>
  const reveal = reduced ? {} : {initial:{opacity:0,y:28},animate:{opacity:1,y:0}}
  return <div id="top" className="app"><a className="skip" href="#main">Skip to content</a><Sidebar/><MobileNav/>
    <main id="main" className="hero">
      <img className="hero-art" src="/assets/eduvance-hero-v2.png" alt="" aria-hidden="true" />
      <a className="signup" href="#signup">Sign up <Sparkles size={15}/></a>
      <motion.section className="hero-copy" {...reveal} transition={{duration:.7,delay:.25}}>
        <span className="eyebrow"><Sparkles size={15}/>AI-Powered for Teachers</span>
        <h1>Turn lessons into<br/><em>interactive</em><br/>experiences.</h1>
        <p>Create customized, AI-powered assignments that engage every student.</p>
        <div className="actions"><a className="primary" href="#create">Start Creating <Sparkles size={18}/></a><a className="secondary" href="#demo"><span><Play size={15} fill="currentColor"/></span>See how it works</a></div>
      </motion.section>
      <SubjectCard/>
      <a href="#discover" className="scroll"><span>Scroll to discover</span><i><ArrowDown size={15}/></i></a>
    </main>
  </div>
}
