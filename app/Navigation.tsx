'use client'

import {useEffect,useRef,useState} from 'react'
import {motion,useReducedMotion} from 'framer-motion'
import {ArrowUpRight,BellRing,ChartNoAxesCombined,ChevronLeft,ClipboardCheck,ClipboardList,FileBarChart2,House,PanelLeft,Search,Settings2,ShieldCheck,TriangleAlert,UsersRound,CalendarDays,X,ArrowRight, type LucideIcon} from 'lucide-react'
import {menuLabels,type MenuItem,type MenuKey} from '../lib/menu'
import {Dialog,DialogTitle,DialogDescription,DialogContent,DialogTrigger} from './ui/dialog'
import {Button} from './ui/button'

const icons:Record<MenuKey,LucideIcon>={home:House,tasks:ClipboardList,reminders:BellRing,plans:CalendarDays,violations:TriangleAlert,staff:UsersRound,checklists:ClipboardCheck,reports:FileBarChart2,kpi:ChartNoAxesCombined,settings:Settings2}
const titles:Record<MenuKey,string>={home:'Trang chủ',tasks:'Giao việc',reminders:'Nhắc việc và ghi chú',plans:'Kế hoạch tuần, tháng',violations:'Lỗi đột xuất và vi phạm',staff:'Nhân sự và hợp đồng',checklists:'Bảng kiểm giám sát',reports:'Báo cáo mới',kpi:'KPI 100 điểm',settings:'Cài đặt'}
export const titleFor=(item:MenuItem)=>item.label===menuLabels[item.key]?titles[item.key]:item.label
const normalize=(s:string)=>s.toLocaleLowerCase('vi').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d')
type Props={items:MenuItem[];active:string;open:boolean;toggle:(flag:boolean)=>void;go:(id:MenuKey)=>void;online:boolean|null;logo:string;brand:string;unit:string}

export function Navigation({items,active,open,toggle,go,online,logo,brand,unit}:Props){
 const [search,setSearch]=useState(false)
 const [query,setQuery]=useState('')
 const [mobile,setMobile]=useState(false)
 const reduced=useReducedMotion()
 const panel=useRef<HTMLElement>(null)
 const close=useRef<HTMLButtonElement>(null)
 const lastFocus=useRef<HTMLElement|null>(null)
 useEffect(()=>{
  const mq=matchMedia('(max-width:900px)')
  const sync=()=>setMobile(mq.matches)
  sync()
  const shortcut=(e:KeyboardEvent)=>{
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!document.querySelector('.modal-backdrop,[role="dialog"]')){
    e.preventDefault();setQuery('');setSearch(true)
   }
  }
  mq.addEventListener('change',sync)
  window.addEventListener('keydown',shortcut)
  return()=>{mq.removeEventListener('change',sync);window.removeEventListener('keydown',shortcut)}
 },[])
 useEffect(()=>{
  if(!mobile||!open)return
  lastFocus.current=document.activeElement as HTMLElement
  close.current?.focus()
  const old=document.body.style.overflow
  document.body.style.overflow='hidden'
  return()=>{document.body.style.overflow=old;lastFocus.current?.focus({preventScroll:true})}
 },[mobile,open])
 const listed=items.filter(m=>normalize([titleFor(m),m.label,m.key==='reports'?'powerpoint excel pptx giao ban':''].join(' ')).includes(normalize(query.trim())))
 const jump=(key:MenuKey)=>{setSearch(false);if(mobile)toggle(false);go(key);window.scrollTo(0,0)}
 return <>
  {open&&mobile&&<div className="nk-shade" aria-hidden="true" onClick={()=>toggle(false)}/>}
  <aside id="nk-nav" ref={panel} aria-label="Thanh menu chính" className="nk-nav" inert={!open&&mobile} role={mobile&&open?'dialog':undefined} aria-modal={mobile&&open||undefined}
   onKeyDown={e=>{
    if(!mobile)return
    if(e.key==='Escape')toggle(false)
    if(e.key==='Tab'){
     const controls=panel.current?.querySelectorAll<HTMLElement>('button,a')
     if(!controls?.length)return
     const first=controls[0],last=controls[controls.length-1]
     if(e.shiftKey&&e.target===first){e.preventDefault();last.focus()}
     if(!e.shiftKey&&e.target===last){e.preventDefault();first.focus()}
    }
   }}>
   <div className="nk-brand" title={brand+' · '+unit}>
    {logo?<img src={logo} alt="Logo hệ thống"/>:<div className="nk-shield"><ShieldCheck size={26}/></div>}
    <span><strong>KSNK <em>115</em></strong><small>Ngoại khoa Nghệ An</small></span>
    <button ref={close} onClick={()=>toggle(!open)} type="button" aria-label={open?'Thu gọn thanh menu':'Mở thanh menu'}>{mobile?<X size={19}/>:open?<ChevronLeft size={18}/>:<PanelLeft size={18}/>}</button>
   </div>
   <Dialog open={search} onOpenChange={flag=>{setSearch(flag);setQuery('')}}>
    <DialogTrigger asChild><button className="nk-find" aria-label="Tìm chức năng" title="Tìm chức năng (Ctrl+K)"><Search size={17}/><span>Tìm chức năng</span><kbd>Ctrl K</kbd></button></DialogTrigger>
    <DialogContent>
     <DialogTitle className="tw-m-0 tw-text-lg">Tìm chức năng</DialogTitle>
     <DialogDescription className="tw-mt-1 tw-text-sm tw-text-slate-500">Tìm theo tên mục, có dấu hoặc không dấu.</DialogDescription>
     <input aria-label="Tên chức năng" className="tw-w-full tw-mb-3" placeholder="Ví dụ, báo cáo hoặc KPI" value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&listed.length)jump(listed[0].key)}}/>
     {listed.map(m=>{const Icon=icons[m.key];return <Button key={m.key} variant="ghost" className="tw-w-full tw-justify-start" onClick={()=>jump(m.key)}><Icon size={17}/>{titleFor(m)}<ArrowRight size={15} className="tw-ml-auto"/></Button>})}
     {!listed.length&&<p role="status">Không tìm thấy chức năng phù hợp.</p>}
    </DialogContent>
   </Dialog>
   <nav aria-label="Chức năng">
    {items.map(m=>{const Icon=icons[m.key],current=active===m.key
     return <button type="button" key={m.key} data-module={m.key} title={titleFor(m)} aria-current={current?'page':undefined} aria-label={titleFor(m)} onClick={()=>jump(m.key)}>
      {current&&<motion.i layoutId="nk-current" transition={{duration:reduced?0:.18}}/>}
      <Icon size={19} strokeWidth={1.8}/><span>{titleFor(m)}</span>
     </button>
    })}
   </nav>
   <div className="nk-system">
    <a href="/ngoai-khoa?work=account" title="Tài khoản" aria-label="Tài khoản"><UsersRound size={17}/><span>Tài khoản</span><ArrowUpRight size={15}/></a>
    <div role="status" title={online===null?'Đang kiểm tra kết nối':online?'Đã kết nối Supabase':'Kiểm tra lại kết nối Supabase'}>
     <i className={online===null?'waiting':online?'online':'offline'}/><span>{online===null?'Đang kết nối…':online?'Đã kết nối dữ liệu':'Lỗi kết nối dữ liệu'}</span>
    </div>
   </div>
  </aside>
 </>
}
