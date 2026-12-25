export type DashboardRole = 'chairman' | 'super_incharge' | 'branch_incharge';
export type DashboardSnapshot = {
  role: DashboardRole; branchNames: string[]; todayDate: string;
  students: any[]; applications: any[]; attendance: any[]; notices: any[]; branches: any[]; incharges: any[];
};
export async function readRecovery(action: 'dashboard'|'student-applications', signal?: AbortSignal): Promise<any> {
  const response = await fetch('/api/dashboard', {
    method:'POST', mode:'same-origin', credentials:'same-origin', cache:'no-store', redirect:'error',
    headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({action}),signal,
  });
  const body = await response.json();
  if (!response.ok || body?.success!==true || body?.ok!==true) {
    const message = typeof body?.error==='string' ? body.error : 'Data could not be loaded. Please retry.';
    throw new Error(message);
  }
  return body;
}
export async function readDashboard(role: DashboardRole,signal?: AbortSignal): Promise<DashboardSnapshot> {
  const d = await readRecovery('dashboard',signal);
  if(d.role!==role || !Array.isArray(d.branchNames) || !d.branchNames.every((v: unknown)=>typeof v==='string') ||
    !/^\d{4}-\d{2}-\d{2}$/.test(d.todayDate) || !['students','applications','attendance','notices','branches','incharges'].every(k=>Array.isArray(d[k])))
    throw new Error('Unexpected server response. Please sign in again.');
  return d;
}
export function pausedAction(): void {
  alert('This operation requires separate Trust administrator authorization. Existing records are preserved.');
}

export async function portalAction(action: string, data: Record<string, unknown> = {}, signal?: AbortSignal): Promise<any> {
  const response = await fetch('/api/dashboard', {method:'POST',credentials:'same-origin',cache:'no-store',redirect:'error',
    headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({action,data}),signal});
  const body=await response.json();
  if (!response.ok || body?.ok!==true || body?.success!==true) throw new Error(body?.error || 'Request failed. Please retry.');
  return body;
}

export async function openApplicationDocument(id:string):Promise<void> {
  const tab=window.open('about:blank','_blank');
  if(!tab){alert('Allow pop-ups to open the document.');return;}
  tab.opener=null;
  try{
    const d=await portalAction('application-document',{id});
    const url=new URL(d.url);
    if(url.origin!=='https://cnhdlvvuoebmshnxmyvg.supabase.co')throw new Error('Unexpected document location.');
    tab.location.replace(url.href);
  }catch(e){tab.close();alert(e instanceof Error?e.message:'Could not load document.');}
}
