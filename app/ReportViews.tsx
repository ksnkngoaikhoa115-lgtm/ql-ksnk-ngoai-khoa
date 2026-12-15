'use client'
import {useEffect,useState,type CSSProperties,type ReactNode} from 'react'
import dynamic from 'next/dynamic'
import {motion,useReducedMotion} from 'framer-motion'
import {ArrowLeft,ArrowRight,ChartNoAxesColumn,LayoutDashboard,Maximize2,MonitorPlay,ShieldCheck} from 'lucide-react'
import {Button} from './ui/button'
import {Dialog,DialogContent,DialogTitle,DialogDescription} from './ui/dialog'
import {Table,TableHead,TableHeader,TableRow,TableBody,TableCell} from './ui/table'
import {themes,themeKeys,type ThemeKey} from '../lib/report-themes'
import type {ProgressRow} from '../lib/briefing-progress'

const Chart=dynamic(()=>import('./ReportChart'),{ssr:false,loading:()=><p role="status">Đang tải biểu đồ…</p>})
export function PalettePicker({theme,onSet}:{theme:ThemeKey;onSet:(t:ThemeKey)=>void}){
 return <div className="nk-swatches" role="group" aria-label="Màu trình chiếu">
  {themeKeys.map(key=><button type="button" key={key} title={themes[key].name} aria-label={themes[key].name} aria-pressed={theme===key} onClick={()=>onSet(key)}>
   {(['ink','main','pop'] as const).map(tone=><i key={tone} style={{background:'#'+themes[key][tone]}}/>)}
  </button>)}
 </div>
}
type Summary={key:string;label:string;value:number|string}
type Props={
 progress:ProgressRow[]; stats:Summary[];rows:Record<string,unknown>[];scope:string;period:string;theme:ThemeKey;setTheme:(key:ThemeKey)=>void
 children:ReactNode;showOverview:boolean
}
const numberValue=(v:unknown)=>v==null||v===''||!Number.isFinite(Number(v))?null:Number(v)
const amount=(v:unknown)=>numberValue(v)?.toLocaleString('vi-VN')??'—'
const percent=(n:unknown,d:unknown)=>numberValue(n)===null||!Number(d)?'—':(Number(n)*100/Number(d)).toLocaleString('vi-VN',{maximumFractionDigits:1})+'%'
function Comparison({rows}:{rows:Props['rows']}){
 const [sort,setSort]=useState('overdueTasks')
 const sorted=rows.slice().sort((a,b)=>(numberValue(b[sort])??-1)-(numberValue(a[sort])??-1))
 return <section className="nk-chart nk-compare">
  <div className="nk-chart-title"><h3>Phân tích theo tổ</h3>
   <label>Xếp theo <select aria-label="Xếp theo" value={sort} onChange={e=>setSort(e.target.value)}>
    <option value="overdueTasks">Việc quá hạn</option><option value="taskCount">Tổng việc</option><option value="checklistFails">Không đạt</option><option value="violationCount">Vi phạm</option>
   </select></label>
  </div>
  <Table>
   <TableHeader><TableRow>{['Bộ phận','Hoàn thành / Giao','Tỷ lệ hoàn thành','Quá hạn','Phiếu kiểm','Đạt / Áp dụng','Tỷ lệ đạt','Không đạt','Vi phạm'].map(t=><TableHead key={t}>{t}</TableHead>)}</TableRow></TableHeader>
   <TableBody>{sorted.map((r,i)=><TableRow key={i}>
    <TableCell><strong>{String(r.department||'Chưa ghi bộ phận')}</strong></TableCell>
    <TableCell>{amount(r.completedTasks)} / {amount(r.taskCount)}</TableCell>
    <TableCell><Rate value={r.completedTasks} total={r.taskCount}/></TableCell>
    <TableCell className={Number(r.overdueTasks)>0?'tw-text-red-700 tw-font-semibold':''}>{amount(r.overdueTasks)}</TableCell>
    <TableCell>{amount(r.checklistCount)}</TableCell><TableCell>{amount(r.checklistPass)} / {amount(r.checklistApplied)}</TableCell>
    <TableCell><Rate value={r.checklistPass} total={r.checklistApplied}/></TableCell>
    <TableCell>{amount(r.checklistFails)}</TableCell><TableCell>{amount(r.violationCount)}</TableCell>
   </TableRow>)}</TableBody>
  </Table>
  {!rows.length&&<p>Chưa có số liệu theo tổ trong kỳ.</p>}
  <p className="muted">Tỷ lệ đạt tính trên lượt tiêu chí áp dụng. Dấu gạch ngang cho biết chưa đủ dữ liệu để tính.</p>
 </section>
}
function Rate({value,total}:{value:unknown;total:unknown}){
 const label=percent(value,total)
 const w=label==='—'?0:Math.min(100,Math.max(0,100*Number(value)/Number(total)))
 return <div className="nk-meter"><div><i style={{width:w+'%'}}/></div>{label}</div>
}
export default function ReportViews({children,stats,rows,progress,scope,period,theme,setTheme,showOverview}:Props){
 const [view,change]=useState('overview')
 const [present,presenting]=useState(false)
 const [page,turn]=useState(0)
 const reduced=useReducedMotion()
 const total=Number(stats.find(t=>t.key==='tasks')?.value||0),done=Number(stats.find(t=>t.key==='done')?.value||0)
 const pages=2+(showOverview?Math.ceil(rows.length/5):0)
 const colors=themes[theme]
 useEffect(()=>{
  if(!present)return
  const key=(e:KeyboardEvent)=>{
   if(e.key==='ArrowRight')turn(n=>Math.min(n+1,pages-1))
   if(e.key==='ArrowLeft')turn(n=>Math.max(0,n-1))
  }
  window.addEventListener('keydown',key)
  return()=>window.removeEventListener('keydown',key)
 },[present,pages])
 useEffect(()=>{if(!showOverview)change('overview');turn(0)},[showOverview,scope,period])
 const style={'--deck-dark':'#'+colors.ink,'--deck-pop':'#'+colors.pop,'--deck-warm':'#'+colors.warm,'--deck-main':'#'+colors.main} as CSSProperties
 return <>
  <div className="nk-dash-tabs">
   <div role="group" aria-label="Kiểu xem báo cáo">
    <Button variant="ghost" size="sm" aria-pressed={view==='overview'} onClick={()=>change('overview')}><LayoutDashboard size={16}/>Tổng quan</Button>
    <Button variant="ghost" size="sm" aria-pressed={view==='compare'} disabled={!showOverview} title={!showOverview?'Chọn Chỉ số tổng quan trong Nội dung để xem theo tổ':undefined} onClick={()=>change('compare')}><ChartNoAxesColumn size={16}/>Phân tích theo tổ</Button>
    <Button variant="ghost" size="sm" onClick={()=>{turn(0);presenting(true)}}><MonitorPlay size={17}/>Trình chiếu</Button>
   </div>
   <PalettePicker theme={theme} onSet={setTheme}/>
  </div>
  <motion.div key={view} initial={reduced?false:{opacity:.2,y:5}} animate={{opacity:1,y:0}} transition={{duration:.2}}>
   {children}
   {showOverview&&(view==='compare'?<Comparison rows={rows}/>:<Chart progress={progress} done={done} total={total}/>)}
  </motion.div>
  <Dialog open={present} onOpenChange={presenting}>
   <DialogContent className="nk-present tw-max-w-none tw-p-0" style={style}>
    <DialogTitle className="tw-sr-only">Trình chiếu báo cáo KSNK</DialogTitle>
    <DialogDescription className="tw-sr-only">Phím mũi tên chuyển trang, phím Escape thoát trình chiếu.</DialogDescription>
    <header><ShieldCheck size={22}/> KSNK 115 <span>{period}</span></header>
    <motion.div className="nk-stage" key={page} initial={reduced?false:{opacity:0}} animate={{opacity:1}}>
     {!page?<div className="nk-stage-cover"><div><small>Bệnh viện Ngoại khoa 115 Nghệ An</small><h2>Báo cáo giao ban<br/>kiểm soát nhiễm khuẩn</h2><p>{scope}</p></div><div className="nk-cover-symbol" aria-hidden="true"><ShieldCheck strokeWidth={1.45}/></div></div>:
      page===1?<><h2>Tổng quan trong kỳ</h2><div className="nk-stage-stats">{stats.map(s=><div key={s.key}><span>{s.label}</span><b>{s.value}</b></div>)}<div><span>Tỷ lệ hoàn thành</span><b>{percent(done,total)}</b></div></div></>:
      <><h2>Tiến độ theo tổ</h2><div className="nk-stage-list">{rows.slice((page-2)*5,(page-1)*5).map((r,i)=><div key={i}><strong>{String(r.department||'Chưa ghi bộ phận')}</strong><span>{amount(r.completedTasks)} / {amount(r.taskCount)} hoàn thành</span><Rate value={r.completedTasks} total={r.taskCount}/><span>{amount(r.overdueTasks)} quá hạn</span></div>)}</div></>}
    </motion.div>
    <footer><span>{scope}</span><PalettePicker theme={theme} onSet={setTheme}/>
     {typeof document!=='undefined'&&document.fullscreenEnabled&&<Button size="icon" variant="ghost" title="Toàn màn hình" aria-label="Toàn màn hình" onClick={e=>{const node=e.currentTarget.closest('.nk-present');if(document.fullscreenElement)void document.exitFullscreen();else void node?.requestFullscreen()?.catch(()=>{})}}><Maximize2 size={17}/></Button>}
     <Button aria-label="Trang trước" size="icon" variant="ghost" disabled={!page} onClick={()=>turn(page-1)}><ArrowLeft size={19}/></Button>
     <b aria-live="polite">{page+1} / {pages}</b>
     <Button aria-label="Trang sau" size="icon" variant="ghost" disabled={page>=pages-1} onClick={()=>turn(page+1)}><ArrowRight size={19}/></Button>
    </footer>
   </DialogContent>
  </Dialog>
 </>
}
