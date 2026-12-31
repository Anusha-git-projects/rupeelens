import { useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, Upload, ChevronDown, ArrowLeftRight, Calculator, Globe2, ReceiptText, Wallet, FileSpreadsheet } from 'lucide-react';
import { country,localDate } from '../region';
import { api } from '../api';
import { rupee } from '../lib';
import { Card, Input } from '../components/ui';

const colors=['#078578','#f39a64','#8580cf','#5aa4ca','#d95d88','#a0aeae'];

function Categories({values}:{values:Record<string,number>}){
  const [expanded,setExpanded]=useState(false);
  const rows=Object.entries(values).sort((a,b)=>b[1]-a[1]);
  const total=rows.reduce((n,[,v])=>n+v,0);
  const top=rows.slice(0,5);
  if(rows.length>5) top.push(['Other categories',rows.slice(5).reduce((n,[,v])=>n+v,0)]);
  let start=0;
  const stops=top.map(([,v],i)=>{
    const a=start;start+=100*v/total;
    return colors[i]+' '+a+'% '+start+'%';
  });
  return <Card>
    <h2>Purchases by category</h2>
    <div className="wheel" style={{background:'conic-gradient('+stops.join(',')+')'}}>
      <div><strong>{rupee(total)}</strong><span>Before refunds</span></div>
    </div>
    {(expanded?rows:top).map(([name,value],i)=>
      <div key={name} className="flex items-center gap-2 py-2 text-sm">
        <i className="h-2.5 w-2.5 rounded-full" style={{background:colors[Math.min(i,5)]}}/>
        <span>{name}</span><strong className="ml-auto">{rupee(value)}</strong>
      </div>)}
    {rows.length>5&&<button className="mt-3 text-sm font-semibold text-emeraldx" onClick={()=>setExpanded(!expanded)}>{expanded?'Show less':'See all '+rows.length+' categories'}</button>}
  </Card>
}

function Spending({s,month}:{s:any;month:string}){
  const [year,m]=month.split('-').map(Number);
  const days=Array.from({length:new Date(year,m,0).getDate()},(_,i)=>month+'-'+String(i+1).padStart(2,'0'));
  const max=Math.max(1,...days.map(d=>s.daily[d]||0));
  const [active,show]=useState('');
  return <section className="summary">
    <div className="flex flex-wrap items-center gap-3">
      <strong>Net spending</strong>
      {s.sample_count>0&&<span className="sample">{s.sample_count===s.transaction_count?'Sample data only':'Includes '+s.sample_count+' sample transactions'}</span>}
    </div>
    <h2 className="my-2 text-4xl font-bold sm:text-5xl">{rupee(s.total_spend)}</h2>
    <p className="text-sm">{s.transaction_count} {s.transaction_count===1?'transaction recorded':'transactions recorded'} · <span className="whitespace-nowrap">{new Intl.DateTimeFormat(country.locale,{day:'numeric',month:'short'}).formatRange(new Date(s.first_date+'T12:00:00'),new Date(s.last_date+'T12:00:00'))}</span></p>
    <div className="mt-7 flex justify-between text-xs"><span>Daily purchases</span><span>{active?localDate(active)+' · '+rupee(s.daily[active]):'Before refunds'}</span></div>
    <div className="bars" onMouseLeave={()=>show('')}>
      {days.map((d,i)=><button key={d} aria-label={localDate(d)+' '+rupee(s.daily[d])} onFocus={()=>show(d)} onMouseEnter={()=>show(d)} onBlur={()=>show('')} onClick={()=>show(d)}>
        <i style={{height:Math.max(3,100*(s.daily[d]||0)/max)+'%',background:active===d?'#ffb378':s.daily[d]?'#8feaca':'#ffffff44'}}/>
        <span>{i===0||i===days.length-1||[7,14,21].includes(i+1)?i+1:''}</span>
      </button>)}
    </div>
    <details><summary className="flex cursor-pointer items-center justify-between text-sm">How is this calculated?<ChevronDown size={16}/></summary>
      <p className="pt-3 text-sm">Purchases of {rupee(s.total_spend+s.refunds)} minus {rupee(s.refunds)} in refunds. Transfers, card repayments and duplicate entries are excluded. Only recorded transactions are shown.</p>
    </details>
  </section>
}

export default function Dashboard(){
  const [month,setMonth]=useOutletContext<[string,(value:string)=>void]>();
  const summary=useQuery({queryKey:['summary',month],queryFn:()=>api.summary(month)});
  const s=summary.data;
  const tx=useQuery({queryKey:['tx','?month='+month],queryFn:()=>api.transactions('?month='+month),enabled:!!s?.transaction_count});
  const label=new Date(month+'-01T12:00:00').toLocaleDateString(country.locale,{month:'long',year:'numeric'});
  const tools=[['Moving guide','/move',Globe2],['Income tax','/tax',Calculator],['Transfer costs','/transfer',ArrowLeftRight]] as const;
  return <div className="space-y-6 tabular-nums">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl font-bold">{country.name} spending</h1>
      <div className="flex items-center gap-3">
        <Input className="max-w-44" aria-label="Reporting month" type="month" value={month} onChange={e=>setMonth(e.target.value)}/>
        {!!s?.transaction_count&&<Link to="/upload" className="primary"><Upload size={16}/>Import</Link>}
      </div>
    </header>
    {summary.isError?<p role="alert">Could not load spending. <button onClick={()=>summary.refetch()}>Retry</button></p>
    :!s?<p role="status">Loading spending…</p>
    :!s.transaction_count?<Card className="text-center py-12">
      <div className="tile mx-auto mb-4"><FileSpreadsheet/></div>
      <h2>No transactions for {label}</h2>
      <p className="mx-auto my-4 max-w-sm text-sm leading-6 text-slate-600">Import a {country.currency} statement to see your spending here, or choose another month or country.</p>
      <Link className="primary" to="/upload"><Upload size={16}/>Import a statement</Link>
    </Card>:<div className="overview">
      <div className="space-y-5">
        <Spending key={month} s={s} month={month}/>
        <Link className="panel flex items-center gap-4" to="/budgets">
          <div className="tile"><Wallet size={21}/></div>
          <div className="flex-1"><strong>{s.budget_limit>0?rupee(Math.abs(s.budget_limit-s.total_spend))+(s.total_spend>s.budget_limit?' over budget':' left'):'Set a monthly budget'}</strong>
            {s.budget_limit>0&&<><p className="text-xs text-slate-600">Monthly limit {rupee(s.budget_limit)}</p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className={'h-full '+(s.total_spend>s.budget_limit?'bg-rose-500':'bg-emeraldx')} style={{width:Math.max(0,Math.min(100,s.budget_progress))+'%'}}/></div></>}
          </div><ArrowUpRight size={18}/>
        </Link>
        <Card>
          <div className="mb-3 flex items-center justify-between"><h2>Recent activity</h2><Link className="text-sm font-semibold text-emeraldx" to="/transactions">View all</Link></div>
          {tx.isError?<p>Could not load activity.</p>:tx.data?.slice(0,4).map(t=><div key={t.id} className="flex items-center gap-3 border-t border-slate-100 py-3 text-sm">
            <ReceiptText size={18} className="shrink-0 text-slate-500"/>
            <div className="min-w-0 flex-1"><p className="truncate font-semibold">{t.merchant_normalized||t.description_raw}</p><span className="text-xs text-slate-600">{localDate(t.transaction_date)} · {t.category}</span></div>
            <strong className={t.direction==='credit'?'text-emeraldx':''}>{t.direction==='credit'?'+':'−'}{rupee(t.amount)}</strong>
          </div>)}
        </Card>
      </div>
      <div className="space-y-5">
        {Object.keys(s.category).length>0&&<Categories key={month} values={s.category}/>}
        <Link className="panel flex items-center justify-between font-semibold" to="/reports">Monthly report <ArrowUpRight size={18}/></Link>
      </div>
    </div>}
    <div className="grid gap-3 sm:grid-cols-3">{tools.map(([label,path,Icon])=>
      <Link key={path} to={path} className="panel flex items-center gap-3 text-sm font-semibold"><Icon size={19} className="text-emeraldx"/>{label}<ArrowUpRight className="ml-auto" size={16}/></Link>)}</div>
  </div>
}