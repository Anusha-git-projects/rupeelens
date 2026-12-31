import { country } from '../region';
import { Link, useOutletContext } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ChevronDown, Upload } from 'lucide-react';
import { api } from '../api';
import { rupee } from '../lib';
import { Input } from '../components/ui';

function displayDate(day:string){
  return new Date(day+'T12:00:00').toLocaleDateString(country.locale,{day:'numeric',month:'short',year:'numeric'});
}

function Breakdown({values}:{values:Record<string,number>}){
  const rows=Object.entries(values).sort((a,b)=>b[1]-a[1]);
  const total=rows.reduce((sum,[,amount])=>sum+amount,0);
  const row=([name,amount]:[string,number])=>
    <div key={name} className="my-5">
      <div className="mb-2 flex justify-between gap-3 text-sm">
        <span className="break-words">{name}</span><span className="font-semibold">{rupee(amount)}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-emeraldx" style={{width:total ? amount/total*100+'%' : '0%'}}/>
      </div>
    </div>;
  return <>
    {rows.slice(0,4).map(row)}
    {rows.length>4 && <details>
      <summary className="cursor-pointer text-sm text-emeraldx">View remaining categories ({rows.length-4})</summary>
      {rows.slice(4).map(row)}
    </details>}
  </>;
}

export default function Dashboard(){
  const [month,setMonth]=useOutletContext<[string,(value:string)=>void]>();
  const summary=useQuery({queryKey:['summary',month],queryFn:()=>api.summary(month)});
  const s=summary.data;
  const label=new Date(month+'-01T12:00:00').toLocaleDateString(country.locale,{month:'long',year:'numeric'});
  const panel='rounded-2xl border border-white/10 bg-white/[.035] p-5 sm:p-7';
  return <div className="mx-auto max-w-4xl space-y-6 tabular-nums">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl font-bold">{country.name} spending</h1>
      <Input className="max-w-48" aria-label="Reporting month" type="month" value={month} onChange={e=>setMonth(e.target.value)}/>
    </header>
    <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-emeraldx">
      <Link to="/move">Moving to {country.name}</Link><Link to="/tax">Estimate income tax</Link><Link to="/transfer">Convert &amp; send money</Link>
    </div>
    {summary.isError ? <p role="alert">Could not load spending. <button className="text-emeraldx" onClick={()=>summary.refetch()}>Retry</button></p>
    : !s ? <p role="status">Loading spending...</p>
    : !s.transaction_count ? <section className={panel+' text-center'}>
      <Upload className="mx-auto mb-4 text-emeraldx"/>
      <h2 className="text-xl font-bold">No transactions for {label}</h2>
      <p className="my-3 text-sm text-white/70">This workspace keeps {country.currency} transactions separate. Switch countries to see other records or import a local statement.</p>
      <Link to="/upload" className="mt-3 inline-flex rounded-lg bg-emeraldx px-5 py-3 font-bold text-ink">Import a statement</Link>
    </section> : <>
      <section className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold text-white/80">Net spending in {label}</h2>
          {s.sample_count>0 && <span className="rounded-md bg-saffronx/10 px-3 py-1 text-sm text-saffronx">
            {s.sample_count===s.transaction_count?'Sample data only':'Includes '+s.sample_count+' sample transactions'}
          </span>}
        </div>
        <p className="my-3 break-words text-4xl font-bold tracking-tight sm:text-5xl">{rupee(s.total_spend)}</p>
        <p className="text-sm leading-6 text-white/70">
          {s.transaction_count} {s.transaction_count===1?'transaction':'transactions'} recorded
          {s.first_date===s.last_date?' on '+displayDate(s.last_date):' from '+displayDate(s.first_date)+' to '+displayDate(s.last_date)}.
        </p>
        {s.budget_limit>0 && <Link to="/budgets" className="mt-4 block text-sm text-emeraldx">
          {rupee(Math.abs(s.budget_limit-s.total_spend))} {s.total_spend>s.budget_limit?'over budget':'left'} of {rupee(s.budget_limit)}
        </Link>}
        <details className="group mt-5 border-t border-white/10 pt-4">
          <summary className="flex cursor-pointer list-none items-center justify-between text-sm text-white/80">How is this calculated?<ChevronDown size={16} className="group-open:rotate-180"/></summary>
          <p className="mt-3 text-sm leading-6 text-white/70">Purchases of {rupee(s.total_spend+s.refunds)} minus {rupee(s.refunds)} in refunds. Transfers, card repayments and duplicates are excluded. Only transactions recorded in Rupee Lens are counted.</p>
        </details>
      </section>
      {Object.keys(s.category).length>0 && <section className={panel}>
        <h2 className="text-xl font-bold">Purchases by category</h2>
        <p className="mt-1 text-sm text-white/60">Before refunds</p>
        <Breakdown values={s.category}/>
      </section>}
      <div className="flex flex-wrap justify-between gap-4 text-sm font-semibold text-emeraldx">
        <Link className="inline-flex items-center gap-2" to="/transactions">View transactions <ArrowRight size={16}/></Link>
        <Link className="inline-flex items-center gap-2" to="/reports">Monthly report <ArrowRight size={16}/></Link>
      </div>
    </>}
  </div>
}
