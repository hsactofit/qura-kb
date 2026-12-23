// No desk people and no BACK_OFFICE user: a new request must go to a manager or admin, never to nobody.
if (!process.env.SEED_PASSWORD) { console.error('Set SEED_PASSWORD to the seed users password (local throwaway DB only).'); process.exit(2); }
const SEED_PASSWORD = process.env.SEED_PASSWORD;
const BASE = 'http://127.0.0.1:4555/api/v1';
const login = async (email) => { const r = await fetch(`${BASE}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: SEED_PASSWORD }) }); return r.headers.get('set-cookie').split(';')[0]; };
const agent = await login('agent@qurainsure.com'), admin = await login('admin@qurainsure.com');
const users = (await (await fetch(`${BASE}/users`, { headers: { Cookie: admin } })).json()).data;
const bo = users.filter((u) => u.role === 'BACK_OFFICE' && u.isActive !== false);
const fd = new FormData();
fd.append('data', JSON.stringify({ customerName: 'Fallback Check', customerMobile: '9000022222', policyExpiryDate: new Date(Date.now() + 10 * 864e5).toISOString().slice(0, 10), categoryId: 'MOTOR' }));
const r = await fetch(`${BASE}/quotations`, { method: 'POST', headers: { Cookie: agent }, body: fd });
const j = await r.json();
const who = users.find((u) => u.id === j.data?.assignedToId);
const ok = bo.length === 0 && r.status === 201 && who && who.role === 'MANAGER';
console.log(ok ? '  ok   no back office: request goes to ' + who.role : '  FAIL fallback ' + JSON.stringify({ bo: bo.length, status: r.status, who: who?.role, j }).slice(0, 400));
const tasks = (await (await fetch(`${BASE}/tasks?view=team&limit=100`, { headers: { Cookie: admin } })).json()).data ?? [];
const t = tasks.find((x) => x.relatedId === j.data?.id);
console.log(t && t.ownerUserId === who?.id ? '  ok   "Prepare quotation" task created for them' : '  FAIL no task ' + JSON.stringify(tasks.length));
process.exit(ok && t ? 0 : 1);
