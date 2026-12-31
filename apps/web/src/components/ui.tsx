import type { ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../lib';

export const Card = ({className='', children, ...props}: HTMLAttributes<HTMLElement> & {children: ReactNode}) => <section className={cn('glass card p-5', className)} {...props}>{children}</section>;

export const Surface = ({className='', children, ...props}: HTMLAttributes<HTMLElement> & {children: ReactNode}) => <section className={cn('rounded-xl border border-slate-200 bg-slate-50 p-4', className)} {...props}>{children}</section>;

export const Button = ({className='', ...props}: ButtonHTMLAttributes<HTMLButtonElement>) => <button className={cn('inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-emeraldx/40 bg-emeraldx px-4 py-2 text-sm font-bold text-white transition hover:bg-teal-900 focus:outline-none focus:ring-4 focus:ring-emeraldx/25 disabled:opacity-50', className)} {...props} />;

export const GhostButton = ({className='', ...props}: ButtonHTMLAttributes<HTMLButtonElement>) => <button className={cn('inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-bold text-slate-600 transition duration-200 hover:-translate-y-0.5 hover:bg-slate-50 focus:outline-none focus:ring-4 focus:ring-white/10 disabled:opacity-50', className)} {...props} />;

export const Input = ({className='', ...props}: InputHTMLAttributes<HTMLInputElement>) => <input className={cn('min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none ring-emeraldx/30 transition placeholder:text-slate-600 focus:border-emeraldx/45 focus:ring-4', className)} {...props} />;

export const Select = ({className='', ...props}: SelectHTMLAttributes<HTMLSelectElement>) => <select className={cn('min-h-10 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-emeraldx/45 focus:ring-4 focus:ring-emeraldx/25', className)} {...props} />;

export const Badge = ({children, tone='default', className=''}:{children:ReactNode; tone?:'default'|'warn'|'good'|'danger'; className?: string}) => <span className={cn('inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-bold', tone==='warn'?'border-saffronx/30 bg-saffronx/14 text-saffronx':tone==='good'?'border-emeraldx/30 bg-emeraldx/14 text-emeraldx':tone==='danger'?'border-red-400/30 bg-red-400/14 text-rose-800':'border-slate-200 bg-slate-50 text-slate-600', className)}>{children}</span>;

export const PageTitle = ({title,description,action}:{eyebrow:string; title:string; description:string; action?:ReactNode}) =>
  <header className="flex flex-wrap items-center justify-between gap-4">
    <div><h1 className="text-3xl font-bold">{title}</h1><p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">{description}</p></div>
    {action}
  </header>;

export const EmptyState = ({icon, title, body, action}:{icon:ReactNode; title:string; body:string; action?:ReactNode}) => <Card className="p-10 text-center"><div className="mx-auto grid h-14 w-14 place-items-center rounded-xl border border-emeraldx/25 bg-teal-50 text-emeraldx">{icon}</div><h3 className="mt-5 text-2xl font-bold">{title}</h3><p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">{body}</p>{action && <div className="mt-5 flex justify-center">{action}</div>}</Card>;

export const Reveal = ({children, delay=0, className=''}:{children:ReactNode; delay?:number; className?:string}) => <motion.div initial={{opacity:0,y:14}} animate={{opacity:1,y:0}} transition={{duration:.42, delay, ease:[.2,.8,.2,1]}} className={className}>{children}</motion.div>;
