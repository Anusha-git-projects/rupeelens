import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Brand } from '../components/Layout';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { api, tokenStore } from '../api';
import { Button, GhostButton, Input } from '../components/ui';

export default function Login(){
  const [visible,toggle]=useState(false);
  const [samples,setSamples]=useState(false);
  const [username,setUsername]=useState('');
  const [password,setPassword]=useState('');
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(false);
  const client=useQueryClient();
  const nav=useNavigate();
  const availability=useQuery({queryKey:['availability'],queryFn:api.availability,retry:1});
  const guestOnly=availability.data?.personal===false;
  const GuestButton=guestOnly?Button:GhostButton;
  async function doLogin(guest=false){
    setLoading(true); setError('');
    try{ const res=await (guest ? api.guest(samples) : api.login(username.trim(),password)); client.clear(); client.setQueryData(['me'],res.user); tokenStore.set(); nav('/',{replace:true}); }
    catch(e){ setError(guest?'Guest access failed. Please try again.':'Could not sign in. Check your username and password.'); }
    finally{ setLoading(false); }
  }
  return <main className="signin">
    <aside className="welcome">
      <Brand/>
      <div className="intro">
        <h1>One place for<br/>your money<span>.</span></h1>
        <p>Track spending, plan a move and compare transfer costs across 30 countries.</p>
      </div>
      <svg viewBox="0 0 640 390" aria-hidden="true" preserveAspectRatio="xMidYMax slice">
        <circle cx="454" cy="160" r="100" fill="#f4c681"/>
        <path d="M0 70Q132 40 290 194T640 180V390H0Z" fill="#8e659b"/>
        <path d="M0 310C268 320 370 74 640 116V390H0Z" fill="#cda6cf"/>
        <path d="M0 160C252 115 310 390 640 280V390H0Z" fill="#61466d"/>
        <path d="M0 350Q180 180 640 390H0Z" fill="#3f2a4b"/>
        {Array.from({length:19},(_,i)=><path key={i} d={'M-10 '+(80+i*12)+' Q160 '+(i*9)+' 312 '+(210+i*10)+' T680 '+(210+i*6)} fill="none" stroke="#fff" strokeOpacity=".34"/>)}
      </svg>
    </aside>
    <section className="login-form">
      <div className="lg:hidden mb-8"><Brand/></div>
      <h2 className="text-3xl font-bold">{guestOnly?'Explore RupeeLens':'Welcome back'}</h2>
      <p className="mt-2 mb-7 text-slate-600">{guestOnly?'Try the finance tools in a temporary workspace.':'Sign in to your personal workspace.'}</p>
      {availability.data?.personal ? <form className="grid gap-5" onSubmit={e=>{e.preventDefault();doLogin()}}>
        <label>Username<Input required className="mt-2" autoComplete="username" value={username} onChange={e=>setUsername(e.target.value)}/></label>
        <div><label htmlFor="password">Password</label>
          <div className="relative mt-2">
            <Input id="password" required className="pr-12" type={visible?'text':'password'} autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/>
            <button type="button" className="absolute right-0 h-full px-4 text-slate-600" aria-label={visible?'Hide password':'Show password'} onClick={()=>toggle(!visible)}>{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button>
          </div>
        </div>
        <Button disabled={loading} type="submit">Sign in <ArrowRight size={17}/></Button>
      </form> : !guestOnly && <p className="text-amberx" role="status">{availability.isLoading?'Checking availability...':'Personal sign-in is temporarily unavailable.'}</p>}
      {!guestOnly && <div className="my-6 flex items-center gap-4 text-xs text-slate-500"><hr className="flex-1"/>or explore without signing in<hr className="flex-1"/></div>}
      <label className="mb-4 flex items-center gap-3 text-sm">
        <input type="checkbox" className="h-4 w-4 accent-accent" checked={samples} onChange={e=>setSamples(e.target.checked)}/>
        Include Indian sample data for May and June 2026
      </label>
      <GuestButton className="w-full justify-center" disabled={loading} onClick={()=>doLogin(true)}>Continue as guest</GuestButton>
      <p className="mt-3 text-center text-xs text-slate-600">Guest changes are temporary. Use fictional data only.</p>
      {error && <p className="mt-3 text-amberx" role="alert">{error}</p>}
    </section>
  </main>
}
