import { code, countries, selectCountry } from '../region';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { currentMonth } from '../lib';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Globe2, Calculator, ArrowLeftRight, BarChart3, Upload, ReceiptText, Sparkles, WalletCards, RotateCcw, FileText, Landmark, Settings, ShieldCheck, PlugZap, LogOut, Menu, Bell, Shield } from 'lucide-react';
import { api, tokenStore, type User } from '../api';
import { Badge, GhostButton } from './ui';

const nav = [['Dashboard','/',BarChart3],['Import','/upload',Upload],['Transactions','/transactions',ReceiptText],['Insights','/insights',Sparkles],['Budgets','/budgets',WalletCards],['Review','/revisit',RotateCcw],['Reports','/reports',FileText],['Moving guide','/move',Globe2],['Income tax','/tax',Calculator],['Send money','/transfer',ArrowLeftRight],['Accounts & Cards','/accounts',Landmark],['Rules','/rules',ShieldCheck],['Integrations','/integrations',PlugZap],['Settings','/settings',Settings]] as const;

function NavItems(){ return <nav className="grid gap-1.5">{nav.map(([label,path,Icon])=><NavLink key={path} to={path} className={({isActive})=>`group flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-bold transition ${isActive?'border border-emeraldx/20 bg-emeraldx/12 text-emeraldx shadow-[inset_0_1px_0_rgba(255,255,255,.07)]':'text-white/58 hover:bg-white/7 hover:text-white'}`}><Icon className="shrink-0 transition group-hover:scale-105" size={17}/><span className="truncate">{label}</span></NavLink>)}</nav> }

export default function Layout({user}:{user:User}) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const [month, changeMonth] = useState(() => user.samples && code==='IN' ? '2026-06' : currentMonth());
  const setMonth = (value:string) => {
    if (/^[1-9][0-9]{3}-(0[1-9]|1[0-2])$/.test(value)) changeMonth(value);
  };
  const logout = async () => { try { await api.logout(); } finally { Object.keys(countries).forEach(id=>sessionStorage.removeItem('move-'+id)); sessionStorage.removeItem('country'); tokenStore.clear(); client.clear(); window.location.replace('/login'); } };
  return <div className="min-h-screen lg:flex">
    <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:flex-col lg:border-r lg:border-white/10 lg:bg-[#050b09]/82 lg:p-5 lg:backdrop-blur-2xl">
      <div className="mb-7 flex items-center gap-3">
        <div className="grid h-12 w-12 place-items-center rounded-md bg-emeraldx text-2xl font-black text-ink shadow-glow">R</div>
        <div className="text-xl font-black">Rupee Lens</div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto pr-1"><NavItems /></div>
      <button onClick={logout} className="mt-5 flex w-full items-center gap-3 rounded-md border border-white/10 bg-white/5 px-3 py-2.5 text-sm font-bold text-white/60 transition hover:bg-white/10 hover:text-white"><LogOut size={17}/> Logout</button>
    </aside>

    <main className="relative flex-1 overflow-hidden">
      <div className="sticky top-0 z-30 border-b border-white/10 bg-[#050b09]/78 px-4 py-3 backdrop-blur-2xl lg:hidden">
        <div className="flex items-center justify-between gap-3"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-md bg-emeraldx font-black text-ink">R</div><div><div className="font-black">Rupee Lens</div><div className="text-xs text-white/42">{user.account_type!=='main'?'Guest session':user.username}</div></div></div><GhostButton onClick={logout}><LogOut size={17}/> Logout</GhostButton></div>
        <div className="no-scrollbar mt-3 flex gap-2 overflow-auto pb-1">{nav.map(([label,path,Icon])=><NavLink key={path} to={path} className={({isActive})=>`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold ${isActive?'border-emeraldx/30 bg-emeraldx/14 text-emeraldx':'border-white/10 bg-white/5 text-white/60'}`}><Icon size={14}/>{label}</NavLink>)}</div>
      </div>
      <div className="mx-auto max-w-6xl p-4 sm:p-6 lg:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <span className="text-sm text-white/65">{user.account_type==='main'?'Personal account':user.samples && code==='IN'?'Guest session with sample data':'Temporary guest session'}</span>
          <label className="flex items-center gap-2 text-sm text-white/70"><Globe2 size={16}/> Country
            <select aria-label="Country" value={code} onChange={e=>selectCountry(e.target.value)} className="rounded-lg border border-white/15 bg-ink px-3 py-2 font-semibold text-white">
              {['Countries','European Union'].map((group,i)=><optgroup key={group} label={group}>
                {Object.entries(countries).filter(([id])=>['IN','US','AU'].includes(id)===!i).map(([id,c])=><option key={id} value={id}>{c.name} ({c.currency})</option>)}
              </optgroup>)}
            </select>
          </label>
        </div>
        <Outlet context={[month,setMonth]} />
      </div>
    </main>
  </div>
}
