import React, {useEffect,useState} from 'react';
import {ArrowLeft, Loader2, RefreshCw} from 'lucide-react';
import {readRecovery} from '../lib/dashboardRead';

interface Application { id:string; status:string; requesting_for?:string; academic_year?:string; created_at?:string; date?:string }
export default function CheckStatus({onBack}:{onBack:()=>void}) {
 const [rows,setRows]=useState<Application[]>([]);
 const [error,setError]=useState<string|null>(null);
 const [loading,setLoading]=useState(true);
 const [revision,setRevision]=useState(0);
 useEffect(()=>{
  let active=true;
  const c=new AbortController();
  setRows([]);setError(null);setLoading(true);
  const t=window.setTimeout(()=>c.abort(),20000);
  readRecovery('student-applications',c.signal).then(v=>{
   if(!active)return;
   if(!Array.isArray(v.applications)||!v.applications.every((r:any)=>r&&typeof r.id==='string'&&typeof r.status==='string'))throw new Error('Invalid server response.');
   setRows(v.applications);
  }).catch(e=>{if(active)setError(e instanceof Error&&e.name!=='AbortError'?e.message:'Could not load application status. Try again.');})
   .finally(()=>{if(active)setLoading(false);window.clearTimeout(t);});
  return ()=>{active=false;c.abort();window.clearTimeout(t);};
 },[revision]);
 const label=(s:string)=>({pending:'Pending review',pending_branch:'Pending Branch',pending_super:'Pending Super Incharge',pending_chairman:'Pending Chairman',approved:'Approved',rejected:'Rejected'} as Record<string,string>)[s]||s;
 return <div className="min-h-screen bg-slate-50 pt-12 pb-12 px-4"><div className="max-w-2xl mx-auto">
  <button onClick={onBack} className="flex items-center gap-2 text-slate-600 font-bold mb-6"><ArrowLeft size={18}/> Back to Home</button>
  <div className="bg-white rounded-3xl shadow-lg border overflow-hidden">
    <header className="bg-slate-900 p-7 text-white"><h1 className="text-2xl font-bold">Check Application Status</h1><p className="text-sm text-slate-300">Your verified account’s fee applications</p></header>
    <div className="p-6 space-y-4">
     {loading?<p role="status" className="flex items-center gap-2"><Loader2 className="animate-spin" size={18}/> Loading applications…</p>:error?<p role="alert" className="text-red-700 font-medium">{error}</p>:rows.length===0?<p>No applications linked to this account.</p>:rows.map(r=><article key={r.id} className="rounded-2xl border bg-slate-50 p-4">
      <p className="font-bold text-slate-900">{r.requesting_for||'Fee application'}</p>
      <p className="text-sm text-slate-500">{r.academic_year||''} {r.date||r.created_at?.slice(0,10)||''}</p>
      <span className={'mt-3 inline-block text-sm font-bold rounded-full px-3 py-1 '+(r.status==='approved'?'bg-emerald-100 text-emerald-800':r.status==='rejected'?'bg-red-100 text-red-700':'bg-amber-100 text-amber-900')}>{label(r.status)}</span>
     </article>)}
     <button className="flex items-center gap-2 font-bold text-slate-700 disabled:opacity-50" disabled={loading} onClick={()=>setRevision(x=>x+1)}><RefreshCw size={16}/> Refresh</button>
    </div>
  </div>
 </div></div>
}
