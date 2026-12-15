'use client'
import {useState} from 'react'
import {FileSliders,CalendarRange,ArrowUpRight,ChartColumnBig,Presentation,ListTree,SlidersHorizontal,Check} from 'lucide-react'
import {Dialog,DialogTitle,DialogDescription,DialogContent,DialogTrigger,DialogClose} from './ui/dialog'
import {Button} from './ui/button'
const presets=['Tuần này','Tuần trước','Tháng này','Tháng trước'] as const
function bounds(i:number){
 const stamp=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date())
 const start=new Date(stamp+'T00:00:00Z')
 const end=new Date(start)
 if(i<2){
  start.setUTCDate(start.getUTCDate()-(start.getUTCDay()+6)%7-i*7)
  end.setTime(start.getTime()+6*86400000)
 }else{
  start.setUTCMonth(start.getUTCMonth()-(i-2),1)
  end.setUTCMonth(start.getUTCMonth()+1,0)
  end.setUTCFullYear(start.getUTCFullYear())
 }
 return [start,end].map(d=>d.toISOString().slice(0,10))
}
export function ReportDates({from,to,onSet}:{from:string;to:string;onSet:(a:string,b:string)=>void}){
 return <div className="nk-ranges"><span><CalendarRange size={17}/>Kỳ báo cáo</span>{presets.map((title,i)=>{
  const [a,b]=bounds(i)
  return <button type="button" key={title} aria-pressed={from===a&&to===b} onClick={()=>onSet(a,b)}>{title}</button>
 })}{from&&to&&from>to&&<strong role="alert">Ngày bắt đầu phải trước hoặc trùng ngày kết thúc.</strong>}</div>
}
export function RegionPicker({value,onChange,children,count}:{value:string[];onChange:(v:string[])=>void;children:(draft:string[],set:(v:string[])=>void)=>React.ReactNode;count:number}){
 const [draft,setDraft]=useState<string[]>([])
 return <Dialog onOpenChange={flag=>{if(flag)setDraft(value)}}>
  <DialogTrigger asChild><Button type="button" className="nk-region-button" variant="outline"><FileSliders size={16}/>Nội dung ({count}/12)</Button></DialogTrigger>
  <DialogContent className="tw-max-w-3xl nk-regions">
   <DialogTitle className="tw-m-0 tw-text-lg">Nội dung báo cáo</DialogTitle>
   <DialogDescription className="tw-text-sm tw-text-slate-500">Chọn mục cần xem và xuất trong kỳ.</DialogDescription>
   {children(draft,setDraft)}
   <div className="tw-flex tw-flex-wrap tw-gap-2 tw-justify-end tw-mt-4">
    <DialogClose asChild><Button variant="outline" type="button">Hủy</Button></DialogClose>
    <DialogClose asChild><Button disabled={!draft.length} type="button" onClick={()=>onChange(draft)}><Check size={16}/>Áp dụng</Button></DialogClose>
   </div>
  </DialogContent>
 </Dialog>
}
function jump(selector:string){
 const element=document.querySelector<HTMLElement>(selector)
 if(!element)return
 element.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'})
 element.tabIndex=-1; element.focus({preventScroll:true})
}
export function ReportNav({scope,period,sections,canExport}:{scope:string;period:string;sections:{id:string;label:string}[];canExport:boolean}){
 return <div className="nk-report-nav">
  <div className="nk-scope"><strong>{scope}</strong><small>{period}</small></div>
  <nav aria-label="Đi tới phần báo cáo">
   <Button size="sm" variant="ghost" onClick={()=>jump('#briefing-board')}><ChartColumnBig size={16}/>Tổng quan</Button>
   <label className="nk-jump"><ListTree size={16}/><select value="" aria-label="Đi đến mục chi tiết" onChange={e=>{if(e.target.value)jump('[data-report-region="'+e.target.value+'"]')}}>
    <option value="">Số liệu chi tiết</option>{sections.map(s=><option value={s.id} key={s.id}>{s.label}</option>)}
   </select></label>
   <Button size="sm" onClick={()=>jump('#briefing-export')}><Presentation size={17}/>{canExport?'Xuất báo cáo':'Quyền xuất'}<ArrowUpRight size={14}/></Button>
   <Button variant="outline" size="icon" title="Đi tới bộ lọc" aria-label="Đi tới bộ lọc" onClick={()=>jump('.module-filters')}><SlidersHorizontal size={16}/></Button>
  </nav>
 </div>
}
