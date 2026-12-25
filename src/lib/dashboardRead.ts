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
  alert('This action is paused during data recovery. Records are preserved; only authorized viewing is enabled.');
}
