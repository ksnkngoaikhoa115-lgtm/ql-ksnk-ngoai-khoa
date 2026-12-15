'use client'

import {Download,Eye,Presentation,Plus} from 'lucide-react'
import {getTheme,type ThemeKey} from '../lib/report-themes'
import {cover,page,overview,progressSlides,tables as renderTable,type DeckContext} from '../lib/report-deck'
import {PalettePicker} from './ReportViews'
import {Button} from './ui/button'
import {type ProgressRow} from '../lib/briefing-progress'
import {useState,type RefObject} from 'react'
import {captureVisibleReportCharts,fitChartImage} from '../lib/report-chart-capture'
import {reportPhotoCandidates,readReportPhoto,type ReportPhoto} from '../lib/report-evidence-export'

type Region={id:string;label:string}
type ExportMode='summary'|'detailed'
const INK='1D334C',GREY='62748B',LIGHT='F2F6FC'


function shortened(value:unknown,max=150):string{
 const text=String(value??'').replace(/\s+/g,' ').trim()
 return text.length>max?text.slice(0,max-1).trimEnd()+'…':text
}
function shown(el:HTMLElement):boolean{
 return el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden'
}
function cellText(el:HTMLElement):string{
 const clone=el.cloneNode(true) as HTMLElement
 const originals=Array.from(el.querySelectorAll<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>('input,select,textarea'))
 clone.querySelectorAll('input,select,textarea').forEach((control,i)=>{
  const original=originals[i]
  const value=original instanceof HTMLSelectElement?original.selectedOptions[0]?.textContent:original?.value
  control.replaceWith(document.createTextNode(value||''))
 })
 clone.querySelectorAll('.report-row-evidence,.report-image-preview,script,style,svg,input,select,textarea').forEach(node=>node.remove())
 clone.querySelectorAll('button').forEach(node=>node.replaceWith(node.hasAttribute('data-label')?node.textContent||'':''))
 clone.querySelectorAll('br,div,p,small').forEach(node=>node.after(document.createTextNode(' ')))
 return (clone.textContent||'').replace(/\s+/g,' ').trim()||'—'
}
function formatPeriod(period:string){
 return period.replace(/(\d{4})-(\d\d)-(\d\d)/g,(_s,y,m,d)=>d+'/'+m+'/'+y)
}
function fileSafe(value:string){return value.normalize('NFKD').replace(/[^a-zA-Z0-9_-]+/g,'-').slice(0,64)||'bao-cao'}
function write(slide:any,text:string,x:number,y:number,w:number,h:number,size:number,color=INK,bold=false,align:'left'|'center'|'right'='left'){
 slide.addText(shortened(text,400),{x,y,w,h,fontFace:'Arial',fontSize:size,color,bold,align,
  margin:0,breakLine:false,fit:'shrink',valign:'mid'})
}
function fillEmpty(slide:any,reason:string,pptx:any){
 slide.addShape(pptx.ShapeType.roundRect,{x:.7,y:2.72,w:11.9,h:1.05,line:{color:'D7E0F0'},fill:{color:LIGHT},radius:.08})
 write(slide,reason,.92,3.01,11.4,.43,17,GREY,false,'center')
}
function getTables(card:HTMLElement){
 return Array.from(card.querySelectorAll('table')).filter(table=>shown(table as HTMLElement)).map(table=>{
  const all=Array.from(table.rows).filter(row=>shown(row))
  const header=table.tHead?.rows[0]||all[0]
  const columns=header?Array.from(header.cells).map(cell=>cellText(cell)):[]
  const body=table.tBodies.length?Array.from(table.tBodies).flatMap(b=>Array.from(b.rows)):all.slice(1)
  const rows=body.filter(r=>shown(r)&&!r.querySelector('.empty-cell')&&!(r.cells.length===1&&r.cells[0].colSpan>1)).map(r=>Array.from(r.cells).map(c=>cellText(c)))
  const visible=columns.map((_,i)=>i).filter(i=>columns[i]!=='Thao tác'&&columns[i]!=='—')
  return {columns:visible.map(i=>columns[i]),rows:rows.map(row=>visible.map(i=>row[i]||'—'))}
 }).filter(t=>t.columns.length&&t.rows.length)
}
function getNotes(card:HTMLElement){
 const selection=card.querySelectorAll<HTMLElement>('.report-analysis-box p,.report-conclusion,.report-kpi-summary>div,.cssd-metric-grid>div,.report-matrix-metrics>div')
 const notes=Array.from(selection).filter(el=>shown(el)&&!el.closest('table')&&!el.closest('button'))
  .map(el=>shortened(cellText(el),175)).filter(x=>x.length>2)
 return [...new Set(notes)]
}
function addChartPages(ctx:DeckContext,card:HTMLElement,heading:string,selectedCharts?:Set<number>){
 const {deck:pptx,theme:{main:BLUE}}=ctx
 const snapshots=captureVisibleReportCharts(card,heading).filter((_,index)=>!selectedCharts||selectedCharts.has(index))
 for(const snapshot of snapshots){
  const slide=page(ctx,heading)
  write(slide,shortened(snapshot.title,100),.73,1.56,11.8,.5,16,BLUE,true)
  let chartTop=2.35
  if(snapshot.metrics.length){
   const n=snapshot.metrics.length,gap=.13,width=(11.87-(n-1)*gap)/n
   snapshot.metrics.forEach((metric,i)=>{
    const x=.73+i*(width+gap)
    slide.addShape(pptx.ShapeType.roundRect,{x,y:2.18,w:width,h:.75,
     rectRadius:.06,line:{color:'D7E2F5'},fill:{color:LIGHT}})
    write(slide,metric.label,x+.10,2.28,width-.20,.19,10,GREY,true)
    write(slide,metric.value,x+.10,2.55,width-.20,.24,18,BLUE,true)
   })
   chartTop=3.05
  }
  const availableHeight=6.45-chartTop
  const image=fitChartImage(snapshot.ratio,11.9,availableHeight)
  // Preserve the actual chosen Chart.js type, ranking, labels and colour
  // through a PNG snapshot; tables remain separately editable PPT elements.
  slide.addImage({data:snapshot.png,x:.72+(11.9-image.w)/2,
   y:chartTop+(availableHeight-image.h)/2,w:image.w,h:image.h})
  write(slide,shortened(snapshot.caption,170),.75,6.52,11.8,.3,10,GREY)
 }
 return snapshots.length
}
/**
 * Evidence slide: original image with source item and responsible department.
 * Two photographs per page keep the layout legible on 16:9 meeting screens.
 */
function addEvidenceSlide(ctx:DeckContext,heading:string,
 images:Array<{photo:ReportPhoto;data:string;ratio:number}>,layout:1|2|4){
 const pptx=ctx.deck
 const slide=page(ctx,heading+' · Ảnh minh chứng')
 const cols=layout===1?1:2,rows=layout===4?2:1,gap=.16,totalW=11.91,totalH=5.04,top=1.65;
 const boxWidth=(totalW-(cols-1)*gap)/cols,boxHeight=(totalH-(rows-1)*gap)/rows;
 images.forEach(({photo,data,ratio},i)=>{
  const x=.71+(i%cols)*(boxWidth+gap),y=top+Math.floor(i/cols)*(boxHeight+gap),captionH=rows===2?.50:.68;
  slide.addShape(pptx.ShapeType.roundRect,{x,y,w:boxWidth,h:boxHeight,rectRadius:.09,line:{color:'D5E2F1',width:1},fill:{color:'F8FAFD'}});
  const availH=boxHeight-captionH-.16,fitted=fitChartImage(ratio,boxWidth-.24,availH);
  slide.addImage({data,x:x+(boxWidth-fitted.w)/2,y:y+.08+(availH-fitted.h)/2,w:fitted.w,h:fitted.h});
  write(slide,shortened(photo.title,layout===4?74:125),x+.12,y+boxHeight-captionH,boxWidth-.24,captionH*.57,layout===4?10:12,INK,true);
  if(photo.context)write(slide,shortened(photo.context,90),x+.12,y+boxHeight-captionH*.39,boxWidth-.24,captionH*.29,9,GREY);
 })
}
async function addEvidencePages(ctx:DeckContext,candidates:ReportPhoto[],heading:string,
 maxImages:number,layout:1|2|4){
 const loaded:Array<{photo:ReportPhoto;data:string;ratio:number}>=[]
 const errors:string[]=[]
 for(const photo of candidates.slice(0,maxImages)){
  try{
   const image=await readReportPhoto(photo.url)
   loaded.push({photo,...image})
  }catch(err){
   errors.push(shortened(photo.title,70)+': '+(err instanceof Error?err.message:'Không tải được'))
  }
 }
 for(let i=0;i<loaded.length;i+=layout)addEvidenceSlide(ctx,heading,loaded.slice(i,i+layout),layout)
 return {count:loaded.length,skipped:Math.max(0,candidates.length-maxImages),errors}
}
export default function ScreenReportExport({theme,setTheme,root,regions,scope,period,canExport,progress}:{
 theme:ThemeKey;setTheme:(v:ThemeKey)=>void;root:RefObject<HTMLDivElement|null>;regions:Region[];scope:string;period:string;canExport:boolean;progress:ProgressRow[]
}){
 const [chosenRegions,setChosenRegions]=useState<string[]|null>(null),[mode,setMode]=useState<ExportMode>('summary'),[includePhotos,setIncludePhotos]=useState(true)
 const [includeCharts,setIncludeCharts]=useState(true),[includeTables,setIncludeTables]=useState(false),[includeOverview,setIncludeOverview]=useState(true),[photoLayout,setPhotoLayout]=useState<1|2|4>(2)
 const [preview,setPreview]=useState(false),[previewCharts,setPreviewCharts]=useState<Array<{key:string;region:string;index:number;title:string;png:string}>>([]),[previewPhotos,setPreviewPhotos]=useState<ReportPhoto[]>([]),[excludedCharts,setExcludedCharts]=useState<string[]>([]),[excludedPhotos,setExcludedPhotos]=useState<string[]>([])
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('')
 const palette=getTheme(theme)
 const selectedIds=new Set(chosenRegions===null?regions.map(r=>r.id):chosenRegions.filter(id=>regions.some(r=>r.id===id)))
 const getTargets=()=>Array.from(root.current?.querySelectorAll<HTMLElement>('[data-report-region]')||[]).filter(card=>shown(card)&&selectedIds.has(card.dataset.reportRegion||''))
 function inspect(){if(!canExport||busy)return;try{const charts:Array<{key:string;region:string;index:number;title:string;png:string}>=[],photos=new Map<string,ReportPhoto>();for(const card of getTargets()){const id=card.dataset.reportRegion||'';const title=regions.find(r=>r.id===id)?.label||'Biểu đồ';if(includeCharts)captureVisibleReportCharts(card,title).forEach((s,index)=>charts.push({key:id+':'+index,region:id,index,title:s.title,png:s.png}));if(includePhotos)reportPhotoCandidates(card).forEach(p=>photos.set(p.url,p));}setPreviewCharts(charts);setPreviewPhotos([...photos.values()]);setExcludedCharts([]);setExcludedPhotos([]);setPreview(true);setError('')}catch(e){setError(e instanceof Error?e.message:'Không tải được bản xem trước')}}
 async function download(){
  if(!canExport||!root.current||busy||root.current.closest('[aria-busy=true]'))return
  const targets=getTargets()
  if(!targets.length){setError('Chưa có vùng báo cáo đang hiển thị để xuất.');return}
  setBusy(true);setError('');setNotice('')
  try{
   const {default:PptxGenJS}=await import('pptxgenjs')
   const pptx=new PptxGenJS()
   pptx.layout='LAYOUT_WIDE'
   pptx.author='Khoa Kiểm soát nhiễm khuẩn – Bệnh viện Ngoại khoa 115 Nghệ An'
   pptx.subject='Báo cáo theo các mục và bộ lọc đang hiển thị'
   pptx.title='BÁO CÁO CÔNG TÁC KSNK – '+formatPeriod(period)
   let pages=0,omitted=0,chartCount=0,photoCount=0
   let remainingPhotos=mode==='summary'?20:40
   const photoWarnings:string[]=[]
   const next=()=>++pages
   const ctx:DeckContext={deck:pptx,theme:palette,scope,period,next}
   cover(ctx,'Báo cáo giao ban\nkiểm soát nhiễm khuẩn')
   if(!root.current||root.current.closest('[aria-busy=true]'))throw Error('Bộ lọc đã thay đổi. Hãy xuất lại báo cáo.')
   const stats=root.current.querySelector('.briefing-stats')
   if(includeOverview&&selectedIds.has('overview')&&stats&&shown(stats as HTMLElement)){
    const tiles=Array.from(stats.children).map(el=>({
     value:shortened(el.querySelector('b')?.textContent,20),
     label:shortened(el.querySelector('span')?.textContent,56)
    }))
    overview(ctx,tiles)
   }
   if(includeCharts&&selectedIds.has('overview'))chartCount+=progressSlides(ctx,progress)
   const limit=mode==='summary'?12:Infinity
   const seen=new Set(excludedPhotos)
   // Freeze one visible, authorised selection before any asynchronous photo reads.
   const content=targets.map(card=>{
    const id=card.dataset.reportRegion||''
    const heading=regions.find(r=>r.id===id)?.label||'Giám sát KSNK'
    if(includeCharts){
     const keep=new Set(Array.from(card.querySelectorAll('[data-export-chart]')).map((_,i)=>i).filter(i=>!excludedCharts.includes(id+':'+i)))
     chartCount+=addChartPages(ctx,card,heading,keep)
    }
    const images=includePhotos?reportPhotoCandidates(card).filter(p=>{
     if(seen.has(p.url))return false
     seen.add(p.url);return true
    }):[]
    const withTable=includeTables||(mode==='summary'&&['issues','incidents','next-week'].includes(id))
    return {heading,images,tables:withTable?getTables(card):[],notes:withTable?getNotes(card):[]}
   })
   for(const {heading,images} of content){
    if(!images.length)continue
    const photos=await addEvidencePages(ctx,images,heading,remainingPhotos,photoLayout)
    remainingPhotos=Math.max(0,remainingPhotos-photos.count)
    photoCount+=photos.count
    omitted+=photos.skipped
    photoWarnings.push(...photos.errors)
   }
   for(const {heading,tables,notes} of content){
    let budget=limit
    for(const table of tables){
     if(!budget){omitted+=table.rows.length;continue}
     omitted+=renderTable(ctx,heading,table,budget)
     budget-=Math.min(table.rows.length,budget)
    }
    if(notes.length)omitted+=renderTable(ctx,heading,{columns:['Nhận xét trong kỳ'],rows:notes.map(n=>[n])},limit)
   }
   if(omitted){
    const s=page(ctx,'Nội dung đã rút gọn')
    fillEmpty(s,'Có '+omitted+' dòng hoặc ảnh ngoài giới hạn. Xem đầy đủ trong hệ thống.',pptx)
   }
   if(photoWarnings.length){const s=page(ctx,'Minh chứng chưa tải được');write(s,'Có '+photoWarnings.length+' ảnh không thể đưa vào PowerPoint.',.8,2.05,11.7,.5,21,palette.alert,true);photoWarnings.slice(0,5).forEach((warning,i)=>write(s,warning,.85,2.95+i*.65,11.5,.53,13,GREY));}
   if(pages===1)throw Error('Chưa có số liệu phù hợp với các mục đã chọn.')
   if(!root.current||root.current.closest('[aria-busy=true]'))throw Error('Bộ lọc đã thay đổi. Hãy xuất lại báo cáo.')
   const fileName='Bao-cao-KSNK-'+fileSafe(period)+'-'+mode+'.pptx'
   await pptx.writeFile({fileName})
   setNotice('Đã tạo '+pages+' slide, '+chartCount+' biểu đồ và '+photoCount+' ảnh minh chứng. '+
    (omitted?'Đã rút gọn '+omitted+' mục theo chế độ trình chiếu. ':'')+
    (photoWarnings.length?'Có '+photoWarnings.length+' ảnh không thể xuất (quyền truy cập/tệp không hợp lệ): '+photoWarnings.slice(0,3).join(' | '):'Ảnh đã được kiểm tra quyền trước khi đưa vào báo cáo.'))
  }catch(e){setError(e instanceof Error?'Xuất PowerPoint thất bại: '+e.message:'Không xuất được PowerPoint.')}
  finally{setBusy(false)}
 }
 if(!canExport)return <section className="panel-card" role="status">Tài khoản chưa được cấp quyền xuất báo cáo. Liên hệ quản trị viên để kiểm tra phân quyền.</section>
 return <section className="panel-card screen-export" aria-label="Xuất PowerPoint theo nội dung đang hiển thị">
  <div className="nk-design">
   <div className="nk-cover" style={{background:'#'+palette.ink}}>
    <span style={{color:'#'+palette.pop}}>NGOẠI KHOA 115</span>
    <b>Báo cáo giao ban<br/>kiểm soát nhiễm khuẩn</b>
    <small>{formatPeriod(period)}</small>
    <i style={{background:'#'+palette.pop,color:'#'+palette.ink,boxShadow:'5px -5px 0 #'+palette.main}}><Plus size={36} strokeWidth={5}/></i>
   </div>
   <div><h3><Presentation size={21}/> Xuất PowerPoint</h3>
    <p>Khổ rộng 16:9 · {palette.name} · {scope}</p>
    <PalettePicker theme={theme} onSet={setTheme}/>
    <small>Chọn bảng màu cho bản trình chiếu và tệp PowerPoint. Có thể nhập tệp .pptx vào Canva để chỉnh sửa.</small>
   </div>
  </div>
  <div className="screen-export-controls">
   <details className="report-export-section-picker"><summary>Vùng xuất · {selectedIds.size}/{regions.length} mục</summary><div className="report-export-pick-list">
    <div className="report-export-pick-actions"><button type="button" className="edit-btn" onClick={()=>{setChosenRegions(null);setPreview(false)}} disabled={busy}>Chọn tất cả</button><button type="button" className="filter-reset" onClick={()=>{setChosenRegions([]);setPreview(false)}} disabled={busy}>Bỏ chọn</button></div>
    {regions.map(r=><label key={r.id}><input type="checkbox" checked={selectedIds.has(r.id)} disabled={busy} onChange={e=>{const next=new Set(selectedIds);if(e.target.checked)next.add(r.id);else next.delete(r.id);setChosenRegions([...next]);setPreview(false);setExcludedCharts([]);setExcludedPhotos([])}}/> {r.label}</label>)}
   </div></details>
   <label>Chế độ trình chiếu<select value={mode} onChange={e=>{const next=e.target.value as ExportMode;setMode(next);setIncludeTables(next==='detailed')}} disabled={busy}><option value="summary">Giao ban · tổng quan và biểu đồ</option><option value="detailed">Đầy đủ · kèm phụ lục chi tiết</option></select></label>
   <label>Bố cục ảnh trên slide<select value={photoLayout} disabled={busy||!includePhotos} onChange={e=>setPhotoLayout(Number(e.target.value) as 1|2|4)}><option value={1}>1 ảnh lớn</option><option value={2}>2 ảnh cân đối</option><option value={4}>4 ảnh dạng lưới</option></select></label>
   <div className="report-export-options">{([['Tổng quan',includeOverview,setIncludeOverview],['Biểu đồ',includeCharts,setIncludeCharts],['Bảng và ghi chú',includeTables,setIncludeTables],['Ảnh minh chứng',includePhotos,setIncludePhotos]] as const).map(([label,checked,change])=><label key={label} className="screen-export-photos"><input type="checkbox" checked={checked&&(label!=='Tổng quan'||selectedIds.has('overview'))} disabled={busy||(label==='Tổng quan'&&!selectedIds.has('overview'))} onChange={e=>{change(e.target.checked);setPreview(false);setExcludedCharts([]);setExcludedPhotos([])}}/> {label}</label>)}</div>
   <small className="nk-export-limit">{mode==='summary'?'Giao ban gồm tối đa 12 dòng mỗi mục và 20 ảnh. Sự cố, tồn tại và kế hoạch tuần sau luôn kèm bảng nếu đã chọn.':'Bản chi tiết tự chia trang cho các bảng và xuất tối đa 40 ảnh.'}</small>
   <div className="report-export-buttons">
    <Button type="button" variant="outline" disabled={busy||!selectedIds.size} onClick={inspect}><Eye size={17}/>Xem trước và chọn ảnh</Button>
    <Button type="button" disabled={busy||!selectedIds.size||!(includeOverview&&selectedIds.has('overview')||includeCharts||includeTables||includePhotos)} onClick={download}><Download size={17}/>{busy?'Đang tạo PowerPoint…':'Tải PowerPoint (.pptx)'}</Button>
   </div>
  </div>
  {preview&&<div className="report-export-preview"><div className="report-export-preview-head"><div><strong>Xem trước nội dung trình chiếu</strong><small>16:9 · {previewCharts.length-excludedCharts.length+(includeCharts&&selectedIds.has('overview')?Math.ceil(progress.length/5):0)} biểu đồ · {previewPhotos.length-excludedPhotos.length} ảnh được chọn; xuất theo giới hạn và quyền hiện tại. Bản xem trước lấy dữ liệu đang hiển thị.</small></div><button type="button" className="filter-reset" onClick={()=>setPreview(false)}>Đóng</button></div><div className="report-export-preview-grid"><div className="report-export-slide-thumb" style={{color:"white",background:"#"+palette.ink}}><b>Báo cáo giao ban kiểm soát nhiễm khuẩn</b><span>{formatPeriod(period)}</span><span>{scope}</span></div>{includeCharts&&selectedIds.has('overview')&&progress.length>0&&<div className="report-export-preview-card"><b>Tiến độ theo bộ phận</b><small>{progress.length} bộ phận · biểu đồ thanh</small></div>}{previewCharts.map(c=><label key={c.key} className="report-export-preview-card"><input type="checkbox" checked={!excludedCharts.includes(c.key)} disabled={busy} onChange={e=>setExcludedCharts(previous=>e.target.checked?previous.filter(k=>k!==c.key):[...previous,c.key])}/><b>{c.title}</b><img src={c.png} alt={c.title}/></label>)}{previewPhotos.map(p=><label key={p.url} className="report-export-preview-card"><input type="checkbox" checked={!excludedPhotos.includes(p.url)} disabled={busy} onChange={e=>setExcludedPhotos(previous=>e.target.checked?previous.filter(k=>k!==p.url):[...previous,p.url])}/><b>{p.title}</b><img src={p.url} alt={p.filename} loading="lazy" onError={e=>{e.currentTarget.style.display='none'}}/><small>{p.context}</small></label>)}</div></div>}
  {error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}
 </section>
}
