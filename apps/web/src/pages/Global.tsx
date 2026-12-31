import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, ExternalLink } from 'lucide-react';
import { api } from '../api';
import { Card, Input, Select } from '../components/ui';
import { code, countries, country, eu, formatMoney as money, localDate } from '../region';
import { quote, schedules, tax } from '../finance';
import { steps, links, eures } from '../guides';

function Heading({title,detail}:{title:string;detail:string}){
  return <header className="mb-6">
    <p className="mb-2 text-sm font-semibold text-emeraldx">{country.name} / {country.currency}</p>
    <h1 className="text-3xl font-bold">{title}</h1>
    <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{detail}</p>
  </header>;
}
function Field({label,value,set,placeholder}:{label:string;value:string;set:(s:string)=>void;placeholder?:string}){
  return <label className="grid gap-2 text-sm text-slate-600">{label}
    <Input type="number" lang={country.locale} inputMode="decimal" min="0" step="any" value={value} placeholder={placeholder} onChange={e=>set(e.target.value)}/>
  </label>;
}
function Result({label,value}:{label:string;value:string}){
  return <div className="flex flex-wrap justify-between gap-2 border-b border-slate-200 py-3 text-sm"><span className="text-slate-600">{label}</span><strong>{value}</strong></div>;
}
function Source({href,label}:{href:string;label:string}){
  return <a className="inline-flex items-center gap-1 text-sm text-emeraldx hover:underline" href={href} rel="noreferrer" target="_blank">{label}<ExternalLink size={13}/></a>;
}

export function Taxes(){
  const [amount,setAmount]=useState('');
  const [salary,setSalary]=useState(false);
  const [extra,setExtra]=useState('');
  const [credits,setCredits]=useState('');
  const rule=schedules[code];
  const income=salary?Math.max(0,Number(amount)-75000):Number(amount);
  const base=amount===''||+amount<0||+extra<0||+credits<0 ? null : tax(code,income);
  const result=base===null?null:Math.max(0,base-Number(credits))+Number(extra);
  return <main className="max-w-4xl">
    <Heading title="Income tax estimate" detail="Enter annual taxable income after deductions. Moving partway through a year, visa status and treaty rules can change which schedule applies."/>
    <div className="grid gap-5 md:grid-cols-2">
      <Card className="space-y-5">
        <h2 className="text-lg font-bold">{rule?.year??'Custom effective rate'}</h2>
        <p className="text-sm leading-6 text-slate-600">{rule?.note??'No verified schedule is built in for this country. Use the average effective rate from a local assessment for a planning scenario. A top marginal rate will overstate the result.'}</p>
        {code==='IN' && <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={salary} onChange={e=>{setSalary(e.target.checked);setAmount('')}}/>
          Salary only, before the ₹75,000 standard deduction
        </label>}
        <Field label={(salary?'Annual salary':'Annual taxable income')+' ('+country.currency+')'} value={amount} set={setAmount}/>
        {salary&&amount&&<Result label="Taxable after standard deduction" value={money(income)}/>}
        <details>
          <summary className="cursor-pointer text-sm text-emeraldx">Adjust for local taxes and credits</summary>
          <div className="mt-4 grid gap-3">
            <Field label="Additional annual tax or charges" value={extra} set={setExtra} placeholder="0"/>
            <Field label="Non-refundable credits against estimated tax" value={credits} set={setCredits} placeholder="0"/>
            <p className="text-xs text-slate-600">Use amounts in {country.currency}. Only add items outside this schedule.</p>
          </div>
        </details>
        {rule?.bands && <details><summary className="cursor-pointer text-sm text-emeraldx">View marginal rates</summary>
          {rule.bands.map(([low,r])=><Result key={low} label={'Above '+money(low)} value={r+'%'}/>)}
        </details>}
        <Source href={rule?.url??eures(country.name)} label={rule?'Tax schedule source':'Country guide and tax contacts'}/>
      </Card>
      <Card aria-live="polite">
        <p className="text-sm text-slate-600">Estimated annual tax and adjustments</p>
        {result===null?<p className="mt-4 text-slate-600">{amount===''?'Enter income to calculate.':code==='IN'&&income>5000000?'Above the supported limit. Use the official calculator for surcharge and relief.':'Check that income and adjustments are non-negative.'}</p>:<>
          <h2 className="my-4 break-words text-3xl font-bold text-emeraldx">{money(result)}</h2>
          {(extra||credits)&&<Result label="Before your adjustments" value={money(base??0)}/>}
          <Result label="Average tax per month"  value={money(result/12)}/>
          <Result label="Rate on taxable income" value={(income?100*result/income:0).toFixed(2)+'%'}/>
          <Result label="Taxable income less tax" value={money(income-result)}/>
        </>}
        <p className="my-5 text-sm leading-6 text-slate-600">This is a planning estimate. Actual take-home pay depends on gross salary, contributions, credits and local taxes.</p>
        <Link className="text-emeraldx" to="/move">Check payroll steps</Link>
      </Card>
    </div>
  </main>;
}

const currencies=Array.from(new Set([...Object.values(countries).map(c=>c.currency),'GBP','CAD','SGD','CHF','NZD','JPY','CNY','AED','SAR','BRL','MXN','ZAR','PHP','KRW','HKD','NOK','IDR','THB','TRY','MYR','ILS','ISK'])).sort();
export function Transfer(){
  const [from,setFrom]=useState(country.currency);
  const [to,setTo]=useState(code==='IN'?'EUR':'INR');
  const [amount,setAmount]=useState('');
  const [manual,setManual]=useState('');
  const [offer,setOffer]=useState('');
  const [fee,setFee]=useState('');
  const [percent,setPercent]=useState('');
  const [recipient,setRecipient]=useState('');
  const {data,isLoading}=useQuery({queryKey:['rates'],queryFn:api.rates,retry:1,staleTime:3600000});
  const reference=from===to?1:data?data.rates[to]/data.rates[from]:NaN;
  const ref=from===to?1:manual?Number(manual):reference;
  const offered=offer?Number(offer):ref;
  const q=quote(+amount,ref,offered,+fee,+percent,+recipient);
  const reset=(a:string,b:string)=>{
    setFrom(a);setTo(b);setOffer('');setManual('');setFee('');setPercent('');setRecipient('');setAmount('');
  };
  const options=currencies.map(c=><option key={c}>{c}</option>);
  return <main className="max-w-5xl">
    <Heading title="Convert & send money" detail="Start with the total you will pay. Add a provider quote to see the exchange margin and fees. This calculation does not move money."/>
    <div className="grid gap-5 md:grid-cols-2">
      <Card className="space-y-5">
        <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-3">
          <label className="grid gap-2 text-sm">Send<Select value={from} onChange={e=>reset(e.target.value,to)}>{options}</Select></label>
          <button className="p-3 text-emeraldx" aria-label="Swap currencies" onClick={()=>reset(to,from)}><ArrowLeftRight size={18}/></button>
          <label className="grid gap-2 text-sm">Receive<Select value={to} onChange={e=>reset(from,e.target.value)}>{options}</Select></label>
        </div>
        <Field label={'Total paid ('+from+')'} value={amount} set={setAmount}/>
        {from!==to && <>
          <p className="text-sm text-slate-600">{Number.isFinite(reference)&&data?'ECB · '+localDate(data.date)+' · 1 '+from+' = '+reference.toPrecision(7)+' '+to:isLoading?'Checking ECB rates…':'ECB rate unavailable. Enter a reference rate below.'}</p>
          <Field label={'Reference rate ('+to+' per '+from+')'} value={manual} set={setManual} placeholder={Number.isFinite(reference)?String(+reference.toPrecision(9)):'Required'}/>
          <Field label={'Provider rate ('+to+' per '+from+')'} value={offer} set={setOffer} placeholder="Defaults to reference rate"/>
        </>}
        <div className="grid grid-cols-2 gap-3">
          <Field label={'Flat fee ('+from+')'} value={fee} set={setFee} placeholder="0"/>
          <Field label="Fee on total (%)" value={percent} set={setPercent} placeholder="0"/>
        </div>
        <Field label={'Receiving fees ('+to+')'} value={recipient} set={setRecipient} placeholder="0"/>
      </Card>
      <Card aria-live="polite">
        <p className="text-sm text-slate-600">Recipient gets</p>
        {q?<><h2 className="my-4 break-words text-3xl font-bold text-emeraldx">{money(q.received,to)}</h2>
          <Result label="Sending fees" value={money(q.fee,from)}/>
          <Result label="Exchange margin" value={q.margin.toFixed(3)+'%'}/>
          <Result label="Cost of exchange margin" value={money(q.exchangeCost,from)}/>
          <Result label="Receiving fees" value={money(+recipient,to)}/>
          <Result label="Total cost vs reference" value={money(q.cost,from)}/>
          <Result label="Rate on taxable income" value={q.effective.toPrecision(7)+' '+to+' / '+from}/>
        </>:<p className="mt-4">{!amount?'Enter an amount to begin.':'Use positive rates and check that fees fit within the transfer.'}</p>}
        <p className="my-5 text-sm leading-6 text-slate-600">Sender fees come out before conversion. Receiving fees come out afterward. Negative margins mean a better rate than the reference. Check the publication date and add any applicable taxes or intermediary charges to the fees.</p>
        <Source href="https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html" label="ECB reference rates"/>
      </Card>
    </div>
  </main>;
}

export function MovingGuide(){
  const [registration,pay,rent,health]=steps[code];
  const tasks=[
    ['Before you travel','Keep your passport, visa or residence permission, admission letter or job contract, proof of funds and insurance documents ready. Check permitted work hours before accepting a job.'],
    ['Register locally',registration],
    ['Arrange health coverage',health+' Ask the insurer to confirm the start date and whether the policy satisfies your visa conditions.'],
    ['Set up salary payments',pay+' Ask which payment details payroll accepts. Compare account fees, ATM access and incoming transfer charges. Bring ID, local address evidence and tax details.'+(eu&&country.currency==='EUR'?' For euro transfers, check EU rules on acceptance of other SEPA IBANs.':'')],
    ['Before paying rent',rent+' Verify the landlord, sign the agreement, document the condition of the home and get a receipt for each payment.'],
    ['Review your first payslip','Match the pay period, gross pay and deposit against your contract. Check withholding, social contributions and local taxes. Keep the payslip and ask payroll about filing deadlines and year-end certificates.']
  ];
  const [rentAmount,setRent]=useState('');
  const [deposit,setDeposit]=useState('');
  const [other,setOther]=useState('');
  const key='move-'+code;
  const [checked,update]=useState<string[]>(()=>JSON.parse(sessionStorage.getItem(key)??'[]'));
  const references=[...(links[code]??[])];
  if(eu) references.push(['EURES · '+country.name,eures(country.name)],['Immigration portal','https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal_en'],['Health coverage','https://europa.eu/youreurope/citizens/health/when-living-abroad/health-insurance-cover/index_en.htm'],['IBAN rules','https://finance.ec.europa.eu/consumer-finance-and-payments/payment-services/iban-discrimination_en']);
  return <main className="max-w-3xl">
    <Heading title={'Moving to '+country.name} detail="Use this checklist for study or work. Requirements vary with nationality, permit, city and length of stay. Confirm which steps are mandatory with local authorities. Progress stays in this browser tab."/>
    <Card>
      <div className="mb-4 flex justify-between"><h2 className="font-bold">Arrival checklist</h2><span className="text-emeraldx">{checked.length} of {tasks.length}</span></div>
      {tasks.map(([title,body])=><label className="flex cursor-pointer gap-4 border-t border-slate-200 py-4" key={title}>
        <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-emeraldx" checked={checked.includes(title)} onChange={e=>{
          const next=e.target.checked?[...checked,title]:checked.filter(t=>t!==title);
          update(next);sessionStorage.setItem(key,JSON.stringify(next));
        }}/>
        <span><strong>{title}</strong><span className="mt-1 block text-sm leading-6 text-slate-600">{body}</span></span>
      </label>)}
    </Card>
    <Card className="mt-5">
      <h2 className="font-bold">Cash needed before your first salary</h2>
      <p className="my-3 text-sm text-slate-600">Use your actual quote in {country.currency}. Include refundable deposits because they tie up cash.</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Advance rent" value={rentAmount} set={setRent}/>
        <Field label="Deposit or bond" value={deposit} set={setDeposit}/>
        <Field label="Insurance and other costs" value={other} set={setOther}/>
      </div>
      <Result label="Upfront total" value={Math.min(+rentAmount,+deposit,+other)<0?'Use positive amounts':money(+rentAmount + +deposit + +other)}/>
    </Card>
    <h2 className="mb-3 mt-6 font-bold">Official resources</h2>
    <div className="flex flex-wrap gap-4">{references.map(([label,url])=><Source key={url} label={label} href={url}/>)}</div>
    <div className="mt-8 flex flex-wrap gap-5 text-emeraldx"><Link to="/tax">Estimate tax</Link><Link to="/transfer">Check transfer costs</Link></div>
  </main>;
}
