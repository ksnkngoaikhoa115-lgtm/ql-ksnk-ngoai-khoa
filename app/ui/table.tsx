import * as React from 'react'
import {cn} from '../../lib/utils'

export const Table=React.forwardRef<HTMLTableElement,React.HTMLAttributes<HTMLTableElement>>(({className,...props},ref)=>
 <div className="table-wrap tw-relative tw-w-full tw-overflow-auto"><table ref={ref} className={cn('tw-w-full tw-caption-bottom tw-text-sm',className)} {...props}/></div>)
Table.displayName='Table'
export const TableHeader=(props:React.HTMLAttributes<HTMLTableSectionElement>)=><thead className="tw-text-left tw-font-medium" {...props}/>
export const TableBody=(props:React.HTMLAttributes<HTMLTableSectionElement>)=><tbody {...props}/>
export const TableRow=({className,...props}:React.HTMLAttributes<HTMLTableRowElement>)=><tr className={cn('tw-transition-colors hover:tw-bg-slate-50',className)} {...props}/>
export const TableHead=({className,...props}:React.ThHTMLAttributes<HTMLTableCellElement>)=><th scope="col" className={cn('tw-px-3 tw-h-10 tw-align-middle tw-font-semibold',className)} {...props}/>
export const TableCell=({className,...props}:React.TdHTMLAttributes<HTMLTableCellElement>)=><td className={cn('tw-p-3 tw-align-middle',className)} {...props}/>
