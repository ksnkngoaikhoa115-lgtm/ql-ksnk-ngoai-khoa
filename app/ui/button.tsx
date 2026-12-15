import * as React from 'react'
import {Slot} from '@radix-ui/react-slot'
import {cva,type VariantProps} from 'class-variance-authority'
import {cn} from '../../lib/utils'

const buttonVariants=cva(
 'tw-inline-flex tw-items-center tw-justify-center tw-gap-2 tw-rounded-lg tw-text-sm tw-font-semibold tw-cursor-pointer tw-transition-colors disabled:tw-opacity-50 disabled:tw-cursor-not-allowed focus-visible:tw-outline-offset-2 [&_svg]:tw-shrink-0',
 {variants:{
   variant:{
    default:'tw-border-0 tw-bg-primary tw-text-white hover:tw-bg-blue-800',
    outline:'tw-border tw-border-solid tw-border-line tw-bg-white tw-text-ink hover:tw-bg-slate-50',
    ghost:'tw-border-0 tw-bg-transparent tw-text-slate-600 hover:tw-bg-slate-100',
   },
   size:{default:'tw-min-h-10 tw-px-4 tw-py-2',sm:'tw-min-h-9 tw-px-3 tw-py-1.5',icon:'tw-size-10 tw-p-0'}
 },defaultVariants:{variant:'default',size:'default'}}
)
type Props=React.ButtonHTMLAttributes<HTMLButtonElement>&VariantProps<typeof buttonVariants>&{asChild?:boolean}
const Button=React.forwardRef<HTMLButtonElement,Props>(({className,variant,size,asChild=false,...props},ref)=>{
 const Comp=asChild?Slot:'button'
 return <Comp className={cn(buttonVariants({variant,size}),className)} ref={ref} {...props}/>
})
Button.displayName='Button'
export {Button,buttonVariants}
