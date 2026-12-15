'use client'
import * as React from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import {X} from 'lucide-react'
import {cn} from '../../lib/utils'
export const Dialog=DialogPrimitive.Root
export const DialogTitle=DialogPrimitive.Title
export const DialogDescription=DialogPrimitive.Description
export const DialogTrigger=DialogPrimitive.Trigger
export const DialogClose=DialogPrimitive.Close
export const DialogContent=React.forwardRef<React.ElementRef<typeof DialogPrimitive.Content>,React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>>(({className,children,...props},ref)=>(
 <DialogPrimitive.Portal>
  <DialogPrimitive.Overlay className="tw-fixed tw-inset-0 tw-z-[11010] tw-bg-slate-950/50"/>
  <DialogPrimitive.Content ref={ref} className={cn('nk-dialog tw-fixed tw-z-[11011] tw-rounded-2xl tw-bg-white tw-text-ink tw-p-6 tw-w-[94vw] tw-max-w-lg tw-overflow-auto',className)} {...props}>
   {children}
   <DialogPrimitive.Close className="tw-absolute tw-right-3 tw-top-3 tw-grid tw-size-9 tw-place-items-center tw-rounded-lg tw-border-0 tw-bg-slate-50 tw-cursor-pointer hover:tw-bg-slate-100" aria-label="Đóng cửa sổ"><X size={18}/></DialogPrimitive.Close>
  </DialogPrimitive.Content>
 </DialogPrimitive.Portal>
))
DialogContent.displayName='DialogContent'
