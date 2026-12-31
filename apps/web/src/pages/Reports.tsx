import { code } from '../region';
import { useOutletContext } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { API_URL, api } from '../api';
import { rupee } from '../lib';
import { Card, Input } from '../components/ui';

export default function Reports(){
  const [month,setMonth]=useOutletContext<[string,(value:string)=>void]>();
  const [year,number]=month.split('-').map(Number);
  const previous=new Date(Date.UTC(year,number-2,1)).toISOString().slice(0,7);
  const report=useQuery({queryKey:['report',month], queryFn:()=>api.report(month)});
  const prior=useQuery({queryKey:['report',previous], queryFn:()=>api.report(previous)});
  const r=report.data;
  const compare=!!prior.data?.transaction_count;
  const categories=[...new Set([...Object.keys(r?.category??{}),...Object.keys(prior.data?.category??{})])];
  const amount=(name:string)=>Number(r?.category[name]??0);
  const peak=Math.max(1,...categories.map(amount));
  const change=(value:number)=>value===0?'Unchanged':(value>0?'+':'-')+rupee(Math.abs(value));
  return <div className="space-y-5">
    <div className="flex flex-wrap items-center gap-3">
      <h2 className="mr-auto text-2xl font-black">Monthly report</h2>
      <Input aria-label="Reporting month" className="max-w-44" type="month" value={month} onChange={e=>setMonth(e.target.value)}/>
      {!!r?.transaction_count && ['csv','pdf'].map(format=>
        <a key={format} className="rounded-md bg-emeraldx px-4 py-3 text-sm font-bold text-ink"
           href={API_URL+'/reports/export.'+format+'?month='+month+'&region='+code}>Export {format.toUpperCase()}</a>)}
    </div>
    {report.isError ? <p role="alert">Report unavailable. <button onClick={()=>report.refetch()}>Retry</button></p>
      : !r ? <p role="status">Loading report?</p>
      : !r.transaction_count ? <Card>No transactions for {month}. Choose another month or import a statement.</Card>
      : <>
        <div className="grid gap-4 md:grid-cols-3">
          <Card>Net spend<h3 className="my-2 text-3xl font-black text-emeraldx">{rupee(r.total_spend)}</h3>
            {compare ? change(r.total_spend-prior.data.total_spend)+' vs '+previous : prior.isLoading?'Comparing?':prior.isError?'Comparison unavailable':'No records for '+previous}</Card>
          <Card>Top merchant<h3 className="my-2 break-words text-2xl font-bold">{r.top_merchant}</h3>{rupee(r.refunds)} refunded</Card>
          <Card>Awareness score<h3 className="my-2 text-3xl font-black">{r.financial_awareness_score}/100</h3>{r.needs_revisit} flagged for review</Card>
        </div>
        <Card>
          <h3 className="text-xl font-black">Purchases by category</h3>
          <p className="mb-6 text-sm text-white/60">Before refunds and excluding transfers.{compare && ' Changes shown against '+previous+'.'}</p>
          {categories.sort((a,b)=>amount(b)-amount(a)).map(name=>
            <div key={name} className="mb-5">
              <div className="flex flex-wrap justify-between gap-2 text-sm">
                <span>{name}</span><strong>{rupee(amount(name))}</strong>
              </div>
              <div className="mt-2 flex items-center gap-4">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full bg-emeraldx" style={{width:100*amount(name)/peak+'%'}}/>
                </div>
                {compare && <span className="w-24 text-right text-xs">{change(amount(name)-(prior.data.category[name]??0))}</span>}
              </div>
            </div>)}
        </Card>
      </>}
  </div>
}
