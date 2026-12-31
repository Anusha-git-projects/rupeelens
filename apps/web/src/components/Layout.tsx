import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Globe2, Calculator, ArrowLeftRight, LayoutDashboard, Upload, ReceiptText, Sparkles, WalletCards, RotateCcw, FileText, Landmark, Settings, ShieldCheck, PlugZap, LogOut, Menu, X, ChartNoAxesColumnIncreasing } from 'lucide-react';
import { api, tokenStore, type User } from '../api';
import { currentMonth } from '../lib';
import { code, countries, selectCountry } from '../region';

const groups = [
  ['Workspace', [['Dashboard','/',LayoutDashboard],['Transactions','/transactions',ReceiptText],['Budgets','/budgets',WalletCards],['Import statement','/upload',Upload]]],
  ['Analysis', [['Insights','/insights',Sparkles],['Review','/revisit',RotateCcw],['Reports','/reports',FileText]]],
  ['Global tools', [['Moving guide','/move',Globe2],['Income tax','/tax',Calculator],['Transfer costs','/transfer',ArrowLeftRight]]],
  ['Manage', [['Accounts & cards','/accounts',Landmark],['Rules','/rules',ShieldCheck],['Integrations','/integrations',PlugZap],['Settings','/settings',Settings]]]
] as const;

export function Brand(){
  return <span className="brand"><span><ChartNoAxesColumnIncreasing size={22} strokeWidth={3}/></span>Rupee Lens</span>
}

function Navigation({close}:{close?:()=>void}){
  return <nav className="links" aria-label="All pages">
    {groups.map(([section,items])=><section key={section}>
      <h2>{section}</h2>
      {items.map(([label,path,Icon])=><NavLink key={path} to={path} onClick={close}><Icon size={17}/>{label}</NavLink>)}
    </section>)}
  </nav>
}

export default function Layout({user}:{user:User}) {
  const client=useQueryClient();
  const drawer=useRef<HTMLDialogElement>(null);
  const {pathname}=useLocation();
  const [month,changeMonth]=useState(()=>user.samples && code==='IN'?'2026-06':currentMonth());
  const setMonth=(value:string)=>{if(/^[1-9][0-9]{3}-(0[1-9]|1[0-2])$/.test(value)) changeMonth(value)};
  useEffect(()=>{window.scrollTo(0,0);drawer.current?.close()},[pathname]);
  const logout=async()=>{
    try {await api.logout()} finally {
      Object.keys(countries).forEach(id=>sessionStorage.removeItem('move-'+id));
      sessionStorage.removeItem('country'); tokenStore.clear();client.clear();window.location.replace('/login');
    }
  };
  const session=user.account_type==='main'?'Personal account':user.samples && code==='IN'?'Guest • Sample data':'Guest session';
  return <div className="shell">
    <aside className="rail"><Brand/><Navigation/></aside>
    <div className="min-w-0">
      <header className="topbar">
        <div className="lg:hidden"><Brand/><span className="block text-[10px] text-slate-600">{session}</span></div>
        <label className="country"><Globe2 size={17}/>
          <select aria-label="Country" value={code} onChange={e=>selectCountry(e.target.value)}>
            {['Countries','European Union'].map((group,i)=><optgroup key={group} label={group}>
              {Object.entries(countries).filter(([id])=>['IN','US','AU'].includes(id)===!i).map(([id,c])=><option key={id} value={id}>{c.name} ({c.currency})</option>)}
            </optgroup>)}
          </select>
        </label>
        <span className="session hidden lg:flex"><span className="avatar">{user.username[0].toUpperCase()}</span>{session}</span>
        <button className="logout" aria-label="Logout" title="Logout" onClick={logout}><LogOut size={18}/></button>
      </header>
      <div className="workspace">
        <Outlet context={[month,setMonth]}/>
      </div>
    </div>
    <div className="dock" role="navigation" aria-label="Quick actions">
      {groups[0][1].map(([label,path,Icon])=><NavLink key={path} to={path}><Icon size={20}/>{path==='/upload'?'Import':label}</NavLink>)}
      <button onClick={()=>drawer.current?.showModal()}><Menu size={20}/>More</button>
    </div>
    <dialog ref={drawer} aria-label="Navigation" onClick={e=>{if(e.target===drawer.current) drawer.current.close()}}>
      <div className="flex items-center justify-between"><Brand/><button aria-label="Close menu" onClick={()=>drawer.current?.close()}><X/></button></div>
      <Navigation close={()=>drawer.current?.close()}/>
    </dialog>
  </div>
}