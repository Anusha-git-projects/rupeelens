import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { api, tokenStore } from '../api';
import { Button, GhostButton, Input } from '../components/ui';

export default function Login(){
  const [samples,setSamples]=useState(false);
  const [username,setUsername]=useState('');
  const [password,setPassword]=useState('');
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(false);
  const client=useQueryClient();
  const nav=useNavigate();
  const availability=useQuery({queryKey:['availability'],queryFn:api.availability,retry:1});
  async function doLogin(guest=false){
    setLoading(true); setError('');
    try{ const res=await (guest ? api.guest(samples) : api.login(username.trim(),password)); client.clear(); client.setQueryData(['me'],res.user); tokenStore.set(); nav('/',{replace:true}); }
    catch(e){ setError(guest?'Guest access failed. Please try again.':'Could not sign in. Check your username and password.'); }
    finally{ setLoading(false); }
  }
  return <main className="grid min-h-screen place-items-center px-5 py-10">
    <section className="w-full max-w-md">
      <h1 className="flex items-center gap-3 text-3xl font-black">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-emeraldx text-ink">&#8377;</span> Rupee Lens
      </h1>
      <p className="mb-7 mt-3 text-white/70">See where your money went, one month at a time.</p>
      <div className="rounded-2xl border border-white/10 bg-white/5 p-6 sm:p-8">
        <h2 className="mb-5 text-xl font-bold">Personal sign-in</h2>
            {availability.data?.personal ? <form className="grid gap-3" onSubmit={e=>{e.preventDefault();doLogin()}}>
              <label>Username<Input required className="mt-1" autoComplete="username" value={username} onChange={e=>setUsername(e.target.value)}/></label>
              <label>Password<Input required className="mt-1" type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/></label>
              <Button disabled={loading} type="submit">Sign in</Button>
            </form> : <p className="text-saffronx" role="status">{availability.isLoading?'Checking availability...':'Personal sign-in is temporarily unavailable.'}</p>}
        <div className="mt-6 grid gap-4 border-t border-white/15 pt-5">
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" className="h-4 w-4 accent-emeraldx" checked={samples} onChange={e=>setSamples(e.target.checked)}/>
            Include Indian sample data for May and June 2026
          </label>
          <GhostButton disabled={loading} onClick={()=>doLogin(true)}>Continue as guest <ArrowRight size={16}/></GhostButton>
          <p className="text-sm leading-5 text-white/65">Guest sessions are temporary. Only use fictional data.</p>
        </div>
        {error && <p className="mt-3 text-saffronx" role="alert">{error}</p>}
      </div>
    </section>
  </main>
}
