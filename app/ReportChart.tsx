'use client'
import {useState} from 'react'
import {ResponsiveContainer,BarChart,Bar,Tooltip,XAxis,YAxis,CartesianGrid,LabelList,PieChart,Pie,Cell} from 'recharts'
import type {ProgressRow} from '../lib/briefing-progress'
import {Table,TableHead,TableHeader,TableRow,TableBody,TableCell} from './ui/table'
import {ChartNoAxesColumn,Table2} from 'lucide-react'
import {Button} from './ui/button'

const series=[{key:'total',name:'Tổng giao',color:'#3671df'},{key:'done',name:'Hoàn thành',color:'#05988d'},{key:'overdue',name:'Quá hạn',color:'#e2575d'}] as const
const shorten=(s:string)=>s.replace(/^tổ vệ sinh môi trường$/i,'Tổ VSMT').replace(/^tổ xử lý dụng cụ$/i,'Tổ Dụng cụ')
export default function ReportChart({progress,done,total}:{progress:ProgressRow[];done:number;total:number}){
 const [asTable,change]=useState(false)
 const valid=Number.isFinite(done)&&Number.isFinite(total)&&total>0&&done>=0&&done<=total
 const rate=valid?(done*100/total).toLocaleString('vi-VN',{maximumFractionDigits:1})+'%':'—'
 return <div className="nk-graphs">
  <section className="nk-chart">
   <div className="nk-chart-title">
    <h3>Tiến độ theo bộ phận</h3>
    <Button type="button" variant="outline" size="sm" aria-pressed={asTable} onClick={()=>change(!asTable)}>{asTable?<ChartNoAxesColumn size={16}/>:<Table2 size={16}/>}{asTable?'Biểu đồ':'Bảng số liệu'}</Button>
   </div>
   {!progress.length?<p className="nk-chart-empty">Chưa có công việc theo bộ phận trong kỳ.</p>:asTable?
    <Table><TableHeader><TableRow><TableHead>Bộ phận</TableHead>{series.map(s=><TableHead key={s.key}>{s.name}</TableHead>)}</TableRow></TableHeader>
     <TableBody>{progress.map((r,i)=><TableRow key={i}><TableCell>{r.department}</TableCell>{series.map(s=><TableCell key={s.key}>{r[s.key]}</TableCell>)}</TableRow>)}</TableBody></Table>:
    <>
     <div className="nk-legend">{series.map(s=><span key={s.key}><i style={{background:s.color}}/>{s.name}</span>)}</div>
     <div className="nk-plot" style={{height:Math.max(208,progress.length*66+35)}}>
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
       <BarChart layout="vertical" data={progress} margin={{top:5,right:39,left:0,bottom:0}} barGap={3} barSize={10}>
        <CartesianGrid horizontal={false} stroke="#e6ebf4" strokeDasharray="3 4"/>
        <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} fontSize={11} stroke="#64748b" minTickGap={20}/>
        <YAxis type="category" dataKey="department" width={104} tickFormatter={shorten} tick={{fill:'#38506d',fontSize:11}} interval={0} tickLine={false} axisLine={false}/>
        <Tooltip cursor={{fill:'#f1f6fc'}} contentStyle={{borderRadius:10,border:'1px solid #d9e3ee',fontSize:12}}/>
        {series.map(s=><Bar name={s.name} dataKey={s.key} key={s.key} fill={s.color} radius={[0,4,4,0]} isAnimationActive={false}><LabelList dataKey={s.key} position="right" fontSize={11} fill="#31445e"/></Bar>)}
       </BarChart>
      </ResponsiveContainer>
     </div>
    </>}
  </section>
  <section className="nk-chart nk-ratio">
   <h3>Tỷ lệ hoàn thành</h3>
   <div className="nk-ring" aria-label={'Tỷ lệ hoàn thành '+rate}>
    <PieChart width={190} height={190}><Pie dataKey="value" innerRadius={67} outerRadius={84} startAngle={90} endAngle={-270} stroke="none" isAnimationActive={false} data={[{value:valid?done:0},{value:valid?total-done:1}]}>
     <Cell fill="#04968a"/><Cell fill="#e5edf6"/>
    </Pie></PieChart><strong>{rate}</strong>
   </div>
   <p>{valid?<><b>{done} / {total}</b> công việc đã hoàn thành</>:total?'Cần kiểm tra số liệu trong kỳ.':'Chưa có công việc trong kỳ.'}</p>
  </section>
 </div>
}
