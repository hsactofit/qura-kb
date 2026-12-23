// Portal quote pick → CRM, against throwaway servers (CRM :4555, portal :8797).
if (!process.env.SEED_PASSWORD) { console.error('Set SEED_PASSWORD to the seed users password (local throwaway DB only).'); process.exit(2); }
const SEED_PASSWORD = process.env.SEED_PASSWORD;
const CRM = 'http://127.0.0.1:4555/api/v1';

// New users must pick their own password first (main's sign-in rule).
async function boPassword() {
  const fresh = 'Bk-0ffice!Desk2027';
  const tryLogin = (pw) => fetch(`${CRM}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'bo@qurainsure.com', password: pw }) });
  let r = await tryLogin('Bk-0ffice!Desk2026');
  if (r.status === 200) {
    const cookie = r.headers.get('set-cookie').split(';')[0];
    await fetch(`${CRM}/auth/change-password`, { method: 'POST', headers: { Cookie: cookie, 'Content-Type': 'application/json' }, body: JSON.stringify({ currentPassword: 'Bk-0ffice!Desk2026', newPassword: fresh }) });
  }
  return fresh;
}
const PORTAL = 'http://127.0.0.1:8797/api/client';
let pass = 0, fail = 0;
const check = (n, c, d) => { if (c) { pass++; console.log('  ok  ', n); } else { fail++; console.log('  FAIL', n, d !== undefined ? JSON.stringify(d).slice(0, 500) : ''); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function crmLogin(email) {
  const res = await fetch(`${CRM}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: email.startsWith('bo@') ? await boPassword() : SEED_PASSWORD }) });
  return { cookie: res.headers.get('set-cookie').split(';')[0] };
}
async function crm(who, method, p, body) {
  const res = await fetch(`${CRM}${p}`, { method, headers: { Cookie: who.cookie, 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: res.status, json: await res.json().catch(() => null) };
}
const jar = {};
async function portal(method, p, body) {
  const headers = { 'Content-Type': 'application/json', Cookie: Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ') };
  if (jar.qura_client_csrf && method !== 'GET') headers['X-CSRF-Token'] = jar.qura_client_csrf;
  const res = await fetch(`${PORTAL}${p}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  for (const c of res.headers.getSetCookie?.() ?? []) { const [kv] = c.split(';'); const i = kv.indexOf('='); jar[kv.slice(0, i)] = kv.slice(i + 1); }
  return { status: res.status, json: await res.json().catch(() => null) };
}

for (let i = 0; i < 60; i++) { try { await fetch(`${PORTAL}/health`); break; } catch { await sleep(2000); } }
const RUN = Date.now().toString(36);
const NAME = `Portal Buyer ${RUN}`;
const admin = await crmLogin('admin@qurainsure.com');
await crm(admin, 'POST', '/users', { name: 'Back Office Bina', email: 'bo@qurainsure.com', role: 'BACK_OFFICE', password: 'Bk-0ffice!Desk2026', branch: 'Ahmedabad' });
const boRow = (await crm(admin, 'GET', '/users')).json.data.find((u) => u.email === 'bo@qurainsure.com');
await crm(admin, 'PUT', '/settings/quote_desk', { value: { assigneeIds: [boRow.id], tatHours: 4, defaultInsurers: ['TATA_AIG'], branches: ['Ahmedabad'], commissionPct: { TATA_AIG: 15, BAJAJ_ALLIANZ: 12.5 } } });
const agent = await crmLogin('agent@qurainsure.com');
const bo = await crmLogin('bo@qurainsure.com');

let r = await portal('POST', '/auth/signup', { email: `portal.buyer.${RUN}@qura-e2e-check.com`, password: 'Str0ng!Passw0rd', fullName: NAME });
check('client signs up on portal', r.status === 200 || r.status === 201, r.json);
r = await portal('GET', '/quotes');
check('no quotes yet', r.status === 200 && Array.isArray(r.json?.data) && r.json.data.length === 0, r.json);

// CRM links the sign-up to a customer
let account;
for (let i = 0; i < 15 && !account; i++) {
  await sleep(1000);
  account = (await crm(admin, 'GET', '/accounts')).json.data.find((a) => a.displayName === NAME && a.clientUserId);
}
check('CRM created the customer from the sign-up', !!account, null);

const fd = new FormData();
fd.append('data', JSON.stringify({ customerName: NAME, accountId: account?.id, categoryId: 'MOTOR', vehicleMake: 'Hyundai', vehicleModel: 'Creta', registrationNumber: `GJ01PB${RUN.slice(-4).toUpperCase()}`, breakIn: true, claimTaken: false, requiredCoverages: ['Zero Depreciation', 'Engine Protector'] }));
let res = await fetch(`${CRM}/quotations`, { method: 'POST', headers: { Cookie: agent.cookie }, body: fd });
const qrId = (await res.json()).data?.id;
await crm(bo, 'POST', `/quotations/${qrId}/start`);
await crm(bo, 'POST', `/quotations/${qrId}/offers`, { insurerId: 'TATA_AIG', premium: 18500, idv: 900000, addOns: ['Zero Depreciation', 'Engine Protector'], addOnPremiums: { 'Zero Depreciation': 2400 }, validUntil: '2027-01-15' });
r = await crm(bo, 'POST', `/quotations/${qrId}/offers`, { insurerId: 'BAJAJ_ALLIANZ', premium: 17200, idv: 880000, addOns: ['Zero Depreciation'] });
const offers = r.json?.data?.offers ?? [];
const tata = offers.find((o) => o.insurerId === 'TATA_AIG'), bajaj = offers.find((o) => o.insurerId === 'BAJAJ_ALLIANZ');
const cf = new FormData(); cf.append('recommendedOfferId', tata?.id ?? '');
res = await fetch(`${CRM}/quotations/${qrId}/complete`, { method: 'POST', headers: { Cookie: bo.cookie }, body: cf });
r = await portal('GET', '/quotes');
check('not shown before the employee shares it', r.json?.data?.length === 0, r.json);
r = await crm(agent, 'POST', `/quotations/${qrId}/customer-update`, { customerStatus: 'SHARED', remark: 'Sent on WhatsApp' });
check('employee shares with customer', r.json?.data?.status === 'SHARED', r.json);

r = await portal('GET', '/quotes');
const q = r.json?.data?.[0];
check('portal shows the shared quotation', r.status === 200 && q && q.quotes.length === 2 && q.open && !q.chosen, r.json);
const pt = q?.quotes.find((x) => x.insurer.toLowerCase().includes('tata')), pb = q?.quotes.find((x) => x.insurer.toLowerCase().includes('bajaj'));
check('add-on match per insurer', pt?.missing.length === 0 && pt.recommended && JSON.stringify(pb?.missing) === '["Engine Protector"]' && pt.add_ons.find((a) => a.name === 'Zero Depreciation')?.premium === 2400 && pt.valid_until === '2027-01-15', q);
console.log('     portal quote:', JSON.stringify(pt));

r = await portal('POST', `/quotes/${qrId}/choose`, { offer_id: bajaj?.id, note: 'Cheaper is fine' });
check('client picks without CSRF header? (sent) ok', r.status === 200 && r.json.data[0].chosen?.offer_id === bajaj?.id, r.json);
const saved = jar.qura_client_csrf; delete jar.qura_client_csrf;
r = await portal('POST', `/quotes/${qrId}/choose`, { offer_id: tata?.id });
check('pick refused without CSRF token', r.status === 403, r.json);
jar.qura_client_csrf = saved;
r = await portal('POST', `/quotes/${qrId}/choose`, { offer_id: '00000000-0000-4000-8000-000000000000' });
check('unknown quote refused', r.status === 404, r.json);

let detail;
for (let i = 0; i < 15; i++) {
  await sleep(1000);
  detail = (await crm(agent, 'GET', `/quotations/${qrId}`)).json.data;
  if (detail.events.some((e) => e.type === 'CUSTOMER_CHOSE')) break;
}
const ev = detail.events.filter((e) => e.type === 'CUSTOMER_CHOSE');
check('CRM got the pick', ev.length === 1 && ev[0].body.includes('BAJAJ ALLIANZ') && ev[0].body.includes('Cheaper is fine'), detail.events.map((e) => e.type));
check('request marked interested, pick recommended', detail.customerStatus === 'INTERESTED' && detail.recommendedOfferId === bajaj?.id, { s: detail.customerStatus, rec: detail.recommendedOfferId });
r = await crm(agent, 'GET', '/tasks/my-day?view=all');
check('employee got a task to collect payment', JSON.stringify(r.json).includes('chose BAJAJ ALLIANZ on the portal'), null);
await sleep(5000);
detail = (await crm(agent, 'GET', `/quotations/${qrId}`)).json.data;
check('imported once only', detail.events.filter((e) => e.type === 'CUSTOMER_CHOSE').length === 1, null);

// Convert → commission on Insights; portal shows closed
const cv = new FormData(); cv.append('customerStatus', 'CONVERTED'); cv.append('finalInsurer', 'BAJAJ_ALLIANZ'); cv.append('remark', 'Paid');
res = await fetch(`${CRM}/quotations/${qrId}/customer-update`, { method: 'POST', headers: { Cookie: agent.cookie }, body: cv });
const cj = await res.json();
check('converted', cj?.data?.status === 'CONVERTED', cj);
const manager = await crmLogin('manager@qurainsure.com');
r = await crm(manager, 'GET', '/quotations/analytics');
const rev = r.json?.data?.revenue;
const bj = rev?.byInsurer?.find((x) => x.insurerId === 'BAJAJ_ALLIANZ');
check('commission: 12.5% of 17,200 = 2,150 per policy', bj && bj.ratePct === 12.5 && bj.commission === 2150 * bj.policies && rev.commission === 2150 * bj.policies, rev);
r = await portal('GET', '/quotes');
check('portal shows it closed / issued', r.json?.data?.[0]?.status === 'CONVERTED' && r.json.data[0].open === false, r.json?.data?.[0]?.status);
r = await portal('POST', `/quotes/${qrId}/choose`, { offer_id: tata?.id });
check('no picking after it closed', r.status === 409, r.json);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
