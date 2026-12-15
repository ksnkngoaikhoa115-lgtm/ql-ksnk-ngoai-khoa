import {actor,db} from '../../../../lib/auth'
import {featureScope,inFeatureScope,managedDepartments} from '../../../../lib/feature-permissions'
import {GET as reports} from '../../modules/route'
import {aggregate,colors,defaults,levels,severity} from '../../../../lib/matrix'
import {sectionTitles,type Section,type SectionKey} from '../../../../lib/briefing-sections'
import {briefingGraphs} from '../../../../lib/briefing-charts'
import {getTheme} from '../../../../lib/report-themes'
import {cover,overview,progressSlides,page,tables,label,type DeckContext} from '../../../../lib/report-deck'
import {briefingMetrics,departmentProgress} from '../../../../lib/briefing-progress'
export const runtime='nodejs'
type Row=Record<string,any>
function sections(data:Row,keys:SectionKey[],scale:typeof defaults){
 const result:Section[]=[]
 const plain=(key:SectionKey,cols:string[],fields:string[],rows:Row[])=>result.push({title:sectionTitles[key],columns:cols,rows:rows.map(r=>fields.map(f=>r[f]??''))})
 for(const key of keys){
  switch(key){
   case 'overview':plain(key,['Bộ phận','Giao việc','Hoàn thành','Quá hạn','Phiếu giám sát','Vi phạm'],['department','taskCount','completedTasks','overdueTasks','checklistCount','violationCount'],data.rows);break
   case 'tasks':plain(key,['Công việc','Thực hiện','Hạn','Trạng thái','Phê duyệt'],['title','assignee','endDate','status','approvalStatus'],data.tasks);break
   case 'issues':plain(key,['Tồn tại','Phương án','Phụ trách','Hạn'],['issue','action','owner','deadline'],data.issues);break
   case 'next':plain(key,['Nội dung','Phụ trách','Từ ngày','Đến ngày','Trạng thái'],['title','owner','fromDate','toDate','status'],data.nextWeekPlan);break
   case 'opinions':plain(key,['Bộ phận','Mẫu phiếu','Ý kiến'],['department','formName','opinion'],data.opinions);break
   case 'errors':plain(key,['Loại','Lỗi','Số lần','Cảnh báo'],['type','errorName','count','alertLabel'],[...data.errorStats.map((r:Row)=>({...r,type:'Thường quy'})),...data.suddenErrorStats.map((r:Row)=>({...r,type:'Vi phạm'}))]);break
   case 'staff':case 'content':{
    const rows=data.formMatrices.flatMap((m:Row)=>aggregate(m.marks,key==='staff'?'staff':'criterion').sort((a,b)=>(b.errorRate??-1)-(a.errorRate??-1)).map(r=>{const level=severity(r,'rate',scale);return [m.formCode,r.label,r.total,r.pass,r.fail,r.poor,r.passRate,r.errorRate,level<0?(r.total?'Chưa đủ lượt':'Chưa có dữ liệu'):(scale.labels||levels)[level]]}))
    result.push({title:sectionTitles[key],columns:['Mẫu phiếu',key==='staff'?'Nhân viên':'Tiêu chí','Lượt hợp lệ','Đạt','Không đạt','Kém','Đạt (%)','Không đạt (%)','Cảnh báo'],rows});break
   }
  }
 }
 return result
}
function addBriefingChartSlides(ctx:DeckContext,section:Section){
 const {deck,theme:t}=ctx
 for(const graph of briefingGraphs(section.rows,10)){
  const slide=page(ctx,section.title+' · '+graph.formCode,'Tỷ lệ đạt và không đạt của '+graph.labels.length+' nhóm được chọn')
  slide.addChart(deck.ChartType.bar,[
   {name:'Đạt',labels:graph.labels,values:graph.pass},
   {name:'Không đạt và Kém',labels:graph.labels,values:graph.fail}
  ],{x:.68,y:2.05,w:11.95,h:4.68,
    barDir:'bar',barGrouping:'stacked',showLegend:true,showTitle:false,
    chartColors:[t.accent,t.alert],catAxisLabelFontSize:11,valAxisLabelFontSize:10,
    valAxisMinVal:0,valAxisMaxVal:100,showValue:false})

 }
}
export async function POST(req:Request){
 const user=await actor()
 if(!user||req.headers.get('origin')!==new URL(req.url).origin)return Response.json({error:'Thiếu quyền xuất báo cáo tổng hợp'},{status:403})
 const exportScope=await featureScope(user,'reports','export')
 if(exportScope==='none')return Response.json({error:'Chưa được cấp quyền xuất Excel/PowerPoint.'},{status:403})
 const {format,keys,departments,filters,theme,layout='detailed'}=await req.json()
 if(!Array.isArray(departments)||!filters||typeof filters!=='object'||Array.isArray(filters))return Response.json({error:'Bộ lọc báo cáo không hợp lệ'},{status:400})
 if(!['summary','detailed'].includes(layout)||!['pptx','xlsx'].includes(format)||!Array.isArray(keys)||!keys.length||keys.length>8||new Set(keys).size!==keys.length||!keys.every(k=>Object.hasOwn(sectionTitles,k))||!Array.isArray(departments)||departments.length>24||!departments.every(d=>typeof d==='string'&&d.trim().length>0&&d.length<=160))return Response.json({error:'Lựa chọn xuất không hợp lệ'},{status:400})
 if(exportScope!=='hospital'){
  const department=user.team_department||user.department
  if(!department||!inFeatureScope(user,exportScope,department,user.staff_code,user.name))
   return Response.json({error:'Không có phạm vi xuất báo cáo hợp lệ.'},{status:403})
  const permitted=exportScope==='team'?managedDepartments(user):[department];
  if(departments.some((d:string)=>!permitted.some(p=>p.toLocaleLowerCase('vi')===d.toLocaleLowerCase('vi'))))
   return Response.json({error:'Bộ phận ngoài phạm vi.'},{status:403})
  if(!departments.length)departments.splice(0,departments.length,...permitted)
  if(exportScope==='self'){
   if(filters?.person&&filters.person!==user.name)return Response.json({error:'Nhân viên ngoài phạm vi xuất.'},{status:403})
   filters.person=user.name
  }
 }
 const url=new URL(req.url);url.searchParams.set('module','reports')
 for(const k of ['from','to','person'])if(typeof filters?.[k]==='string')url.searchParams.set(k,filters[k])
 const settings=await db().from('nk_legacy_rows').select('data').eq('sheet_name','CAI_DAT_MA_TRAN').eq('row_no',1).maybeSingle()
 if(settings.error)return Response.json({error:'Không đọc được ngưỡng cảnh báo'},{status:503})
 const groups=[]
 for(const department of (departments.length?[...new Set<string>(departments)]:[''])){
  url.searchParams.set('department',department)
  const response=await reports(new Request(url));if(!response.ok)return response
  const data=await response.json()
  groups.push({metrics:briefingMetrics(data.summary||{}),progress:departmentProgress(data.rows||[]),name:data.reportHero?.department||department||'Toàn khoa KSNK',title:data.reportHero?.title||'Báo cáo giao ban KSNK',slogan:data.reportHero?.slogan||'',accent:(data.reportHero?.accent||'#17416F').slice(1),sections:sections(data,keys,settings.data?.data?.scale||defaults)})
 }
 const period=[filters?.from,filters?.to].join(' – ')
 let bytes:ArrayBuffer
 if(format==='xlsx'){
  const {Workbook}=await import('exceljs'),book=new Workbook()
  for(const g of groups)for(const sec of g.sections){
   const ws=book.addWorksheet((book.worksheets.length+1)+' '+sec.title.slice(0,25))
   if(sec.title===sectionTitles.overview){
    ws.addRows([[g.title],[g.name,period],['Chỉ số','Giá trị'],...g.metrics.map(m=>[m.label,m.value]),[]])
   }
   const titleRow=ws.rowCount+4
   ws.addRows([[g.title],[g.name,period],[sec.title],sec.columns,...sec.rows])
   ws.views=[{state:'frozen',ySplit:titleRow}];ws.columns.forEach(c=>{c.width=24;c.alignment={wrapText:true}})
   ws.getRow(titleRow).font={bold:true};sec.columns.forEach((name,j)=>{if(name.endsWith('(%)'))for(let i=titleRow+1;i<=ws.rowCount;i++){const cell=ws.getCell(i,j+1);if(typeof cell.value==='number'){cell.value/=100;cell.numFmt='0.0%'}}})
  }
  bytes=await book.xlsx.writeBuffer() as ArrayBuffer
 }else{
  const {default:Pptx}=await import('pptxgenjs'),deck=new Pptx();deck.layout='LAYOUT_WIDE'
  let index=0
  for(const g of groups){
   const ctx:DeckContext={deck,scope:[g.name,filters.person].filter(Boolean).join(' · '),period,theme:getTheme(theme),next:()=>++index}
   cover(ctx,g.title,g.slogan)
   // Honour the chosen section order in both layouts.
   for(const sec of g.sections){
    if(sec.title===sectionTitles.overview){
     overview(ctx,g.metrics)
     progressSlides(ctx,g.progress)
     if(layout==='summary')continue
    }
    if(sec.title===sectionTitles.content||sec.title===sectionTitles.staff){
     addBriefingChartSlides(ctx,sec)
     if(layout==='summary'&&briefingGraphs(sec.rows,10).length)continue
    }
    if(!sec.rows.length){
     label(page(ctx,sec.title),'Chưa có dữ liệu trong kỳ.',.7,2.3,11.5,.6,18,'536982')
     continue
    }
    tables(ctx,sec.title,{...sec,palette:settings.data?.data?.scale?.colors||colors,labels:settings.data?.data?.scale?.labels||levels},layout==='summary'?6:Infinity)
   }
  }
  bytes=await deck.write({outputType:'arraybuffer'}) as ArrayBuffer
 }
 return new Response(bytes,{headers:{'Content-Type':format==='xlsx'?'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'application/vnd.openxmlformats-officedocument.presentationml.presentation','Cache-Control':'private,no-store','Content-Disposition':'attachment; filename="giao-ban.'+format+'"'}})
}
