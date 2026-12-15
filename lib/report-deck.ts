import {shortDate,type Palette} from './report-themes'
import {addProgressChart,type ProgressRow} from './briefing-progress'
import type PptxGenJS from 'pptxgenjs'

type Deck=PptxGenJS
type Slide=PptxGenJS.Slide
type Value=string|number|null
type Row=Value[]
export type Titles={scope:string;period:string;theme:Palette}
export type DeckContext=Titles & {deck:Deck;next:()=>number}
const W=13.333,H=7.5
const white='FFFFFF',muted='536982'
const clean=(value:unknown)=>String(value??'').replace(/[\u0000-\u001f]+/g,' ').replace(/\s+/g,' ').trim()
export function label(slide:Slide,text:string,x:number,y:number,w:number,h:number,size:number,color:string,bold=false,align:'left'|'center'|'right'='left'){
 slide.addText(text,{x,y,w,h,margin:0,fontSize:size,fontFace:'Arial',bold,color,align,valign:'middle',fit:'shrink',paraSpaceAfter:0,paraSpaceBefore:0})
}
function box(ctx:DeckContext,slide:Slide,x:number,y:number,w:number,h:number,color:string,circle=false){
 slide.addShape(circle?ctx.deck.ShapeType.ellipse:ctx.deck.ShapeType.rect,{x,y,w,h,line:{transparency:100},fill:{color}})
}
export function cover(ctx:DeckContext,title:string,subtitle='',unit='Bệnh viện Ngoại khoa 115 Nghệ An'){
 const {deck,theme:t,scope,period}=ctx
 const slide=deck.addSlide()
 ctx.next()
 slide.background={color:t.ink}
 box(ctx,slide,.72,.62,.38,.38,t.pop)
 slide.addShape(deck.ShapeType.plus,{x:.8,y:.70,w:.22,h:.22,fill:{color:t.ink},line:{transparency:100}})
 label(slide,unit.toLocaleUpperCase('vi'),1.25,.56,10.8,.5,14,white,true)
 // The three discs and medical cross form a single emblem on the right of the title.
 box(ctx,slide,8.65,1.58,4.0,4.0,t.main,true)
 box(ctx,slide,8.36,1.92,3.94,3.94,t.pop,true)
 slide.addShape(deck.ShapeType.plus,{x:9.23,y:2.79,w:2.2,h:2.2,fill:{color:t.ink},line:{transparency:100}})
 box(ctx,slide,11.55,4.9,.9,.9,t.warm,true)
 label(slide,'KHOA KIỂM SOÁT NHIỄM KHUẨN',.76,1.88,7.2,.42,14,t.pop,true)
 const titleText=title.length>118?title.slice(0,117)+'…':title
 label(slide,titleText,.72,2.47,7.36,1.85,titleText.length>70?26:titleText.length>46?32:39,white,true)
 box(ctx,slide,.76,4.65,.73,.055,t.warm)
 label(slide,scope,.76,4.98,7.32,.6,scope.length>66?13:20,white,true)
 label(slide,shortDate(period),.76,5.72,7.5,.44,17,t.pop)
 if(subtitle)label(slide,clean(subtitle),.76,6.56,11.2,.45,12,white)
 box(ctx,slide,0,H-.09,8.1,.09,t.main)
 box(ctx,slide,8.1,H-.09,3.1,.09,t.pop)
 box(ctx,slide,11.2,H-.09,W-11.2,.09,t.warm)
 return slide
}
export function page(ctx:DeckContext,title:string,caption=''){
 const {deck,theme:t,scope,period}=ctx
 const slide=deck.addSlide(),index=ctx.next()
 slide.background={color:white}
 box(ctx,slide,0,0,.12,H,t.main)
 label(slide,'NGOẠI KHOA 115    /    KIỂM SOÁT NHIỄM KHUẨN',.65,.29,6.3,.27,10,t.main,true)
 label(slide,shortDate(period),7.22,.27,5.42,.3,11,muted,false,'right')
 label(slide,title,.62,.7,12.1,.79,title.length>100?17:title.length>56?21:26,t.ink,true)
 if(caption)label(slide,caption,.65,1.56,12.05,.36,12,muted)
 box(ctx,slide,.65,6.91,12.02,.015,'DDE6EF')
 label(slide,scope,.66,7.02,10.8,.25,10,muted)
 label(slide,String(index).padStart(2,'0'),11.76,6.97,.9,.33,13,t.main,true,'right')
 return slide
}
export function overview(ctx:DeckContext,values:{value:Value;label:string}[]){
 if(!values.length)return
 const slide=page(ctx,'Tổng quan trong kỳ'),t=ctx.theme
 const total=Number(values[0]?.value),done=Number(values[1]?.value),valid=total>0&&done>=0&&done<=total
 box(ctx,slide,.65,1.79,4.05,4.72,t.ink)
 label(slide,'Tỷ lệ hoàn thành',.88,2.1,3.58,.41,18,white,true,'center')
 if(valid){
  slide.addChart(ctx.deck.ChartType.doughnut,[{name:'Công việc',labels:['Hoàn thành','Chưa hoàn thành'],values:[done,total-done]}],{
   x:1.31,y:2.65,w:2.73,h:2.73,holeSize:81,chartColors:[t.pop,'48607B'],showLegend:false,showValue:false,showPercent:false,showTitle:false,
   layout:{x:0,y:0,w:1,h:1}
  })
 }
 label(slide,valid?(done*100/total).toLocaleString('vi-VN',{maximumFractionDigits:1})+'%':'—',1.44,3.67,2.47,.64,26,white,true,'center')
 label(slide,valid?done+' / '+total+' công việc':'Chưa đủ dữ liệu',.85,5.6,3.64,.46,15,t.pop,true,'center')
 const tones=[t.main,t.accent,t.alert,t.main,t.accent,t.alert,t.main]
 // Two columns of numbers with ruled rows make the whole summary editable.
 values.slice(0,8).forEach((v,i)=>{
  const x=5.16+(i%2)*3.93,y=1.84+Math.floor(i/2)*1.21
  label(slide,clean(v.label),x,y,3.55,.32,13,muted)
  label(slide,clean(v.value),x,y+.34,3.52,.56,25,tones[i]||t.ink,true)
  box(ctx,slide,x,y+1.03,3.53,.015,'E0E8F1')
 })
}
export function progressSlides(ctx:DeckContext,rows:ProgressRow[]){
 for(let i=0;i<rows.length;i+=5){
  const slide=page(ctx,'Tiến độ công việc theo bộ phận','Số công việc được giao, đã hoàn thành và quá hạn')
  addProgressChart(ctx.deck,slide,rows.slice(i,i+5),[ctx.theme.main,ctx.theme.accent,ctx.theme.alert])
 }
 return Math.ceil(rows.length/5)
}
function fragments(text:string,capacity:number){
 const chunks:string[]=[]
 let tail=text
 while(tail.length>capacity){
  const split=tail.lastIndexOf(' ',capacity)
  const n=split<capacity*.6?capacity:split
  chunks.push(tail.slice(0,n));tail=tail.slice(n).trimStart()
 }
 chunks.push(tail)
 return chunks
}
type DeckTable={columns:string[];rows:Row[];palette?:string[];labels?:string[]}
export function tables(ctx:DeckContext,title:string,table:DeckTable,limit=Infinity){
 const {columns,rows}=table,t=ctx.theme
 if(!columns.length||!rows.length)return 0
 const source=rows.slice(0,limit)
 const bands=Math.max(1,Math.ceil((columns.length-1)/4))
 for(let band=0;band<bands;band++){
  const cols=[0,...Array.from({length:4},(_,j)=>1+4*band+j).filter(j=>j<columns.length)]
  const weights=cols.map((j,k)=>{
   const longest=Math.max(columns[j].length,...source.slice(0,150).map(row=>clean(row[j]).length))
   return Math.max(k===0?1.2:.84,Math.min(1.88,longest/16))
  })
  const widths=weights.map(w=>12.02*w/weights.reduce((a,b)=>a+b,0))
  const lines=source.flatMap((row,index)=>{
   const cells=cols.map((col,k)=>{
    const v=row[col]
    const formatted=typeof v==='number'&&columns[col].endsWith('(%)')?v.toLocaleString('vi-VN',{maximumFractionDigits:1})+'%':clean(v)||'—'
    return fragments(formatted,Math.max(14,Math.floor((widths[k]-.24)*18)))
   })
   return Array.from({length:Math.max(...cells.map(c=>c.length))},(_,part)=>({
    index,cells:cells.map((c,k)=>c[part]??(k===0?c[0]:''))
   }))
  })
  for(let pos=0;pos<lines.length;pos+=6){
   const group=lines.slice(pos,pos+6)
   const first=group[0].index+1,last=group[group.length-1].index+1
   const caption=(bands>1?'Nhóm cột '+(band+1)+' / '+bands+'     •     ':'')+'Dòng '+first+'–'+last+' trong '+rows.length+(source.length<rows.length?'     •     Bản rút gọn':'')
   const slide=page(ctx,title,caption)
   const content=[cols.map(c=>columns[c]),...group.map(g=>g.cells)].map((r,i)=>r.map((text,k)=>{
    const warning=columns[cols[k]]==='Cảnh báo'?table.palette?.[table.labels?.indexOf(text)??-1]:undefined
    const color=warning&&/^#[\da-f]{6}$/i.test(warning)?warning.slice(1):undefined
    return {text,options:{bold:!i||k===0||!!color,color:!i?white:color||t.ink,fill:{color:!i?t.ink:i%2?t.pale:white}}}
   }))
   slide.addTable(content,{x:.65,y:2.11,w:12.02,colW:widths,rowH:.71,fontFace:'Arial',fontSize:12,margin:[.04,.1,.04,.1],valign:'middle',autoPage:false,border:{pt:.65,color:'DDE5EF'}})
  }
 }
 return rows.length-source.length
}
