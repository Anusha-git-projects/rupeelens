import { useQuery } from '@tanstack/react-query';
import { api } from '../api';
import { Badge, Card } from '../components/ui';

export default function Settings(){
  const {data:user}=useQuery({queryKey:['me'], queryFn:api.me});
  const guest=user?.account_type!=='main';
  return <div className="grid gap-4 md:grid-cols-2"><h1 className="text-3xl font-bold md:col-span-2">Settings</h1>
    <Card>
      <Badge tone={guest?'warn':'good'}>{guest?'Guest session':'Personal account'}</Badge>
      <h2 className="mt-4 text-xl font-bold">{user?.username}</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">{guest
        ? 'Your sample workspace is temporary. Signing out and entering as a guest again starts a fresh session. Use fictional data only.'
        : 'Your transactions, budgets and merchant rules are saved in your personal account. Sign out before leaving a shared device.'}</p>
    </Card>
    <Card>
      <Badge>Statement imports</Badge>
      <h2 className="mt-4 text-xl font-bold">What gets stored</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">Original files are removed after parsing. The workspace keeps the filename, parsed rows and any import errors. Confirming a batch adds its transactions to your reports.</p>
    </Card>
  </div>
}
