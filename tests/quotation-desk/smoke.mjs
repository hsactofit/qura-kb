// Smoke test of the quotation desk API against a throwaway server. Usage: node smoke.mjs <todoDir>
if (!process.env.SEED_PASSWORD) { console.error('Set SEED_PASSWORD to the seed users password (local throwaway DB only).'); process.exit(2); }
const SEED_PASSWORD = process.env.SEED_PASSWORD;
import fs from 'fs';
import path from 'path';
const BASE = 'http://127.0.0.1:4555/api/v1';

// New users must pick their own password first (main's sign-in rule).
async function boPassword() {
  const fresh = 'Bk-0ffice!Desk2027';
  const tryLogin = (pw) => fetch(`${BASE}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'bo@qurainsure.com', password: pw }) });
  let r = await tryLogin('Bk-0ffice!Desk2026');
  if (r.status === 200) {
    const cookie = r.headers.get('set-cookie').split(';')[0];
    await fetch(`${BASE}/auth/change-password`, { method: 'POST', headers: { Cookie: cookie, 'Content-Type': 'application/json' }, body: JSON.stringify({ currentPassword: 'Bk-0ffice!Desk2026', newPassword: fresh }) });
  }
  return fresh;
}
const TODO = process.argv[2];
let pass = 0, fail = 0;
const check = (name, cond, detail) => { if (cond) { pass++; console.log('  ok  ', name); } else { fail++; console.log('  FAIL', name, detail !== undefined ? JSON.stringify(detail).slice(0, 400) : ''); } };

async function login(email) {
  const res = await fetch(`${BASE}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: email.startsWith('bo@') ? await boPassword() : SEED_PASSWORD }) });
  const cookie = res.headers.get('set-cookie')?.split(';')[0];
  const json = await res.json();
  if (!cookie) throw new Error('login failed ' + JSON.stringify(json));
  return { cookie, user: json.data.user };
}
async function call(who, method, p, { body, form } = {}) {
  const res = await fetch(`${BASE}${p}`, {
    method,
    headers: { Cookie: who.cookie, ...(form ? {} : { 'Content-Type': 'application/json' }) },
    body: form ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
}
const file = (name, type = 'application/pdf') => new Blob([fs.readFileSync(path.join(TODO, name))], { type });

const admin = await login('admin@qurainsure.com');
// Back-office user + branch for the agent
let r = await call(admin, 'POST', '/users', { body: { name: 'Back Office Bina', email: 'bo@qurainsure.com', role: 'BACK_OFFICE', password: 'Bk-0ffice!Desk2026', branch: 'Ahmedabad' } });
check('admin creates BACK_OFFICE user', r.status === 201, r.json);
const users = (await call(admin, 'GET', '/users')).json.data;
const agentRow = users.find((u) => u.email === 'agent@qurainsure.com');
const boRow = users.find((u) => u.email === 'bo@qurainsure.com');
r = await call(admin, 'PATCH', `/users/${agentRow.id}`, { body: { branch: 'Ahmedabad' } });
check('admin sets agent branch', r.json?.data?.branch === 'Ahmedabad', r.json);
r = await call(admin, 'PUT', '/settings/quote_desk', { body: { value: { assigneeIds: [boRow.id], tatHours: 4, defaultInsurers: ['TATA_AIG', 'BAJAJ_ALLIANZ', 'KIWI_GENERAL'], branches: ['Ahmedabad', 'Surat'] } } });
check('admin saves quote desk', r.status === 200, r.json);

const agent = await login('agent@qurainsure.com');
const bo = await login('bo@qurainsure.com');
const manager = await login('manager@qurainsure.com');

r = await call(agent, 'GET', '/quotations/options');
check('options for agent', r.json?.data?.isDesk === false && r.json.data.myBranch === 'Ahmedabad' && r.json.data.deskUsers.length === 1, r.json);

let fd = new FormData();
fd.append('file', file('Policy - 2026-12-16T140443.600.pdf'), 'policy.pdf');
r = await call(agent, 'POST', '/quotations/read-policy', { form: fd });
check('read previous policy', r.status === 200 && r.json.data.fields, r.json);
console.log('     read fields:', JSON.stringify(r.json?.data?.fields));

// Missing expiry → refused
fd = new FormData();
fd.append('data', JSON.stringify({ customerName: 'Test Customer', customerMobile: '9000011111' }));
r = await call(agent, 'POST', '/quotations', { form: fd });
check('expiry or breaking case required', r.status === 400, r.json);

fd = new FormData();
fd.append('data', JSON.stringify({
  customerName: 'Vrajesh Shah', customerMobile: '9000011111', categoryId: 'MOTOR', policyType: 'Comprehensive (Package)',
  vehicleMake: 'BMW', vehicleModel: 'X3', vehicleVariant: 'xDrive20d Luxury', registrationNumber: 'mh 12 se 8690', manufacturingYear: '2019',
  previousInsurer: 'BAJAJ_ALLIANZ', previousPolicyNumber: 'OG-27-2001-1801-00007414', previousPremium: 52000, policyExpiryDate: '2027-01-10',
  claimTaken: true, claimDetails: 'Bumper claim Rs 18,000 in Aug', previousNcb: '0%', requiredIdv: 2800000,
  requiredCoverages: ['Zero Depreciation', 'Consumables'], insurersRequested: ['TATA_AIG', 'BAJAJ_ALLIANZ'], remarks: 'Provide best quote',
}));
fd.append('previousPolicy', file('Policy - 2026-12-16T140443.600.pdf'), 'prev.pdf');
fd.append('attachments', file('WhatsApp Image 2026-12-19 at 16.41.50.jpeg', 'image/jpeg'), 'claim.jpeg');
r = await call(agent, 'POST', '/quotations', { form: fd });
check('agent raises request', r.status === 201 && r.json.data.ref && r.json.data.assignedToId === boRow.id, r.json);
const id = r.json?.data?.id;

r = await call(agent, 'GET', `/quotations/${id}`);
const d0 = r.json?.data;
check('detail: branch, reg normalised, docs, previous policy filed', d0?.branch === 'Ahmedabad' && d0.registrationNumber === 'MH12SE8690' && d0.documents.length === 2 && d0.previousPolicyId, d0 && { branch: d0.branch, reg: d0.registrationNumber, docs: d0.documents.length, prev: d0.previousPolicyId });
check('events CREATED+ASSIGNED', d0?.events.map((e) => e.type).join() === 'CREATED,ASSIGNED', d0?.events.map((e) => e.type));

r = await call(bo, 'GET', '/quotations/summary');
check('desk badge', r.json?.data?.deskOpen === 1, r.json);
r = await call(bo, 'GET', '/tasks/my-day?view=all');
const deskTask = JSON.stringify(r.json?.data ?? '');
check('desk task in My Day with customer name', deskTask.includes(id) && deskTask.includes('"customerName":"'), r.status);

// Another agent cannot see it? (manager can)
r = await call(manager, 'GET', `/quotations/${id}`);
check('manager can open', r.status === 200);

r = await call(agent, 'POST', `/quotations/${id}/start`);
check('agent cannot start desk work', r.status === 403, r.json);
r = await call(bo, 'POST', `/quotations/${id}/start`);
check('desk starts', r.json?.data?.status === 'IN_PROGRESS' && r.json.data.startedAt, r.json?.data?.status);

r = await call(bo, 'POST', `/quotations/${id}/messages`, { body: { kind: 'INFO_NEEDED', body: 'Please send RC copy' } });
check('desk asks for missing doc → on hold', r.json?.data?.status === 'INFO_NEEDED' && r.json.data.onHoldSince, r.json?.data?.status);
r = await call(agent, 'GET', '/quotations/summary');
check('agent badge counts info needed', r.json?.data?.toShare === 1, r.json);
fd = new FormData();
fd.append('body', 'RC attached');
fd.append('attachments', file('WhatsApp Image 2026-12-16 at 18.04.14.jpeg', 'image/jpeg'), 'rc.jpeg');
r = await call(agent, 'POST', `/quotations/${id}/messages`, { form: fd });
check('agent reply resumes', r.json?.data?.status === 'IN_PROGRESS' && !r.json.data.onHoldSince, r.json?.data?.status);

r = await call(bo, 'PUT', `/quotations/${id}/insurers`, { body: { insurerIds: ['TATA_AIG', 'BAJAJ_ALLIANZ', 'KIWI_GENERAL', 'RELIANCE_GENERAL'] } });
check('forwarded to 4 insurers', r.json?.data?.offers?.length === 4, r.json);

fd = new FormData();
fd.append('insurerId', 'TATA_AIG');
fd.append('file', file('Tata AIG Motor Premium Quote_3184_QT_26_6215474174.pdf'), 'tata.pdf');
r = await call(bo, 'POST', `/quotations/${id}/offers`, { form: fd });
const tata = r.json?.data?.offers?.find((o) => o.insurerId === 'TATA_AIG');
check('tata quote uploaded, received', tata?.status === 'RECEIVED' && tata.receivedAt && tata.documentId, tata);
console.log('     tata read:', tata?.premium, tata?.idv, '| warning:', r.json?.data?.readWarning);

fd = new FormData();
fd.append('insurerId', 'BAJAJ_ALLIANZ');
fd.append('premium', '61250');
fd.append('idv', '2750000');
fd.append('addOns', JSON.stringify(['Zero Depreciation', 'Consumables', 'Road Side Assistance']));
fd.append('file', file('Quote (66).pdf'), 'bajaj.pdf');
r = await call(bo, 'POST', `/quotations/${id}/offers`, { form: fd });
const bajaj = r.json?.data?.offers?.find((o) => o.insurerId === 'BAJAJ_ALLIANZ');
check('bajaj typed figures kept', bajaj?.premium === 61250 && bajaj.addOns.length === 3, bajaj);

r = await call(bo, 'PATCH', `/quotations/${id}/offers/${tata.id}`, { body: { premium: 59723, idv: 2699900, addOns: ['Zero Depreciation', 'Consumables', 'Key Cover'] } });
check('edit tata figures', r.json?.data?.offers?.find((o) => o.id === tata.id)?.premium === 59723, r.json);
const kiwi = r.json.data.offers.find((o) => o.insurerId === 'KIWI_GENERAL');
r = await call(bo, 'PATCH', `/quotations/${id}/offers/${kiwi.id}`, { body: { declined: true } });
check('kiwi declined', r.json?.data?.offers?.find((o) => o.id === kiwi.id)?.status === 'DECLINED', r.json);

r = await call(agent, 'POST', `/quotations/${id}/customer-update`, { body: { customerStatus: 'CHECKING' } });
check('customer update blocked before comparison', r.status === 409, r.json);

fd = new FormData();
fd.append('recommendedOfferId', tata.id);
fd.append('note', 'Tata cheapest with ZD');
fd.append('comparison', file('WhatsApp Image 2026-12-16 at 18.04.14.jpeg', 'image/jpeg'), 'comparison.jpeg');
r = await call(bo, 'POST', `/quotations/${id}/complete`, { form: fd });
check('desk sends comparison', r.json?.data?.status === 'READY' && r.json.data.completedAt && r.json.data.times.late === false, r.json?.error ?? r.json?.data?.times);
check('net TAT ≥ 0 and hold recorded', r.json?.data?.times?.netMinutes >= 0 && r.json.data.times.quotesReceived === 3, r.json?.data?.times);
r = await call(bo, 'GET', '/tasks/my-day?view=all');
check('desk task closed after sending', !JSON.stringify(r.json?.data ?? '').includes(id), r.status);

const later = new Date(Date.now() + 2 * 86400000).toISOString();
r = await call(agent, 'POST', `/quotations/${id}/customer-update`, { body: { customerStatus: 'CHECKING', remark: 'Checking with wife', nextFollowUpAt: later } });
check('agent: customer checking + follow up', r.json?.data?.status === 'SHARED' && r.json.data.sharedAt && r.json.data.customerRemark === 'Checking with wife', r.json?.error ?? r.json?.data?.status);
r = await call(agent, 'POST', `/quotations/${id}/customer-update`, { body: { customerStatus: 'REVISION_REQUESTED', remark: 'Wants RTI cover added' } });
check('revision → back to desk', r.json?.data?.status === 'IN_PROGRESS' && r.json.data.revisionCount === 1 && !r.json.data.completedAt, r.json?.error ?? r.json?.data?.status);
r = await call(bo, 'POST', `/quotations/${id}/complete`, { body: { recommendedOfferId: tata.id } });
check('desk sends revision', r.json?.data?.status === 'READY', r.json);

fd = new FormData();
fd.append('customerStatus', 'CONVERTED');
fd.append('finalInsurer', 'TATA_AIG');
fd.append('remark', 'Paid online');
fd.append('policy', file('1602226Q23110055087.pdf'), 'newpolicy.pdf');
r = await call(agent, 'POST', `/quotations/${id}/customer-update`, { form: fd });
check('converted, premium from offer, new policy filed', r.json?.data?.status === 'CONVERTED' && r.json.data.finalPremium === 59723 && r.json.data.convertedPolicyId, r.json?.error ?? r.json?.data);
r = await call(agent, 'GET', `/policies/${d0.previousPolicyId}`);
check('previous policy superseded', r.json?.data?.status === 'superseded', r.json?.data?.status);

// Second request: overdue path + cancel
fd = new FormData();
fd.append('data', JSON.stringify({ customerName: 'Narendrabhai Mandaliya', customerMobile: '9000022222', registrationNumber: 'GJ07EF0624', vehicleMake: 'Honda', vehicleModel: 'CB Shine', breakIn: true, claimTaken: false, previousInsurer: 'ICICI_LOMBARD' }));
r = await call(agent, 'POST', '/quotations', { form: fd });
check('breaking case request without expiry', r.status === 201, r.json);
const id2 = r.json?.data?.id;

r = await call(agent, 'GET', '/quotations?scope=mine');
check('agent tracker list', r.json?.data?.length === 2 && r.json.data[0].times, r.json?.data?.length);
r = await call(agent, 'GET', '/quotations?q=GJ07');
check('search by reg', r.json?.data?.length === 1, r.json?.data?.length);
r = await call(manager, 'GET', '/quotations/analytics');
const a = r.json?.data;
check('analytics', a?.totals?.total === 2 && a.totals.converted === 1 && a.byInsurer.length >= 3 && a.byBranch[0].branch === 'Ahmedabad', a?.totals);
console.log('     totals:', JSON.stringify(a?.totals));
console.log('     insurers:', JSON.stringify(a?.byInsurer));
r = await call(agent, 'GET', '/quotations/analytics');
check('agent cannot see dashboard', r.status === 403);
r = await call(agent, 'POST', `/quotations/${id2}/cancel`, { body: { reason: 'Customer sold the bike' } });
check('cancel', r.json?.data?.status === 'CANCELLED', r.json);

// Policy upload: saved straight away (no verify step)
const accounts = (await call(agent, 'GET', '/accounts')).json.data;
fd = new FormData();
fd.append('accountId', accounts[0].id);
fd.append('file', file('Policy - 2026-12-16T140443.600.pdf'), 'p.pdf');
r = await call(agent, 'POST', '/documents/upload', { form: fd });
check('policy upload saves the policy at once', r.status === 201 && r.json.data.policy?.id && r.json.data.document.id, r.json);
const docId = r.json?.data?.document?.id;
r = await call(agent, 'POST', `/documents/${docId}/verify`, { body: { policyNumber: 'TEST-POL-123', insurerId: 'BAJAJ_ALLIANZ', categoryId: 'MOTOR', expiryDate: '2027-03-01' } });
check('save corrections on saved policy', r.status === 200 && r.json.data.policy.policyNumber === 'TEST-POL-123', r.json);
r = await call(agent, 'POST', `/documents/${docId}/verify`, { body: { policyNumber: 'TEST-POL-123', insurerId: 'BAJAJ_ALLIANZ', categoryId: 'MOTOR', expiryDate: '2027-03-02' } });
check('save corrections twice', r.status === 200, r.json);

// Saved policy: no upload needed for a new quotation request
r = await call(agent, 'GET', `/quotations/saved-policies?accountId=${accounts[0].id}`);
const savedPol = r.json?.data?.policies?.find((p) => p.policyNumber === 'TEST-POL-123');
check('saved policies listed for the customer', r.status === 200 && savedPol && savedPol.fields && Array.isArray(savedPol.fields.previousAddOns), r.json);
console.log('     saved fields:', JSON.stringify(savedPol?.fields));
r = await call(agent, 'GET', `/quotations/saved-policies?mobile=0000000001`);
check('unknown mobile → no policies', r.status === 200 && r.json.data.policies.length === 0, r.json);
const mkSaved = (extra = {}) => {
  const f = new FormData();
  f.append('data', JSON.stringify({
    customerName: 'Saved Policy Customer', previousPolicyId: savedPol?.id, categoryId: 'MOTOR', registrationNumber: 'GJ01ZZ9999',
    policyExpiryDate: '2027-03-01', claimTaken: false, previousCoverages: ['zero dep', 'RSA', 'Key Replacement', 'Consumables', 'Engine Protection'],
    requiredCoverages: ['Zero Dep', 'Engine Protector', 'Return to Invoice'], insurersRequested: ['TATA_AIG'], ...extra,
  }));
  return f;
};
r = await call(agent, 'POST', '/quotations', { form: mkSaved() });
check('request from saved policy (no PDF upload)', r.status === 201, r.json);
const id3 = r.json?.data?.id;
r = await call(agent, 'GET', `/quotations/${id3}`);
const d3 = r.json?.data;
check('linked to saved policy + its PDF shown', d3?.previousPolicyId === savedPol?.id && d3.accountId === accounts[0].id && d3.documents.some((x) => x.type === 'QR_PREVIOUS_POLICY' && x.viewUrl), d3 && { prev: d3.previousPolicyId, docs: d3.documents });
check('add-on names tidied', JSON.stringify(d3?.requiredCoverages) === JSON.stringify(['Zero Depreciation', 'Engine Protector', 'Return to Invoice']) && d3.previousCoverages === 'Zero Depreciation, Road Side Assistance, Key Cover, Consumables, Engine Protector', d3 && { req: d3.requiredCoverages, prev: d3.previousCoverages });
r = await call(agent, 'POST', '/quotations', { form: mkSaved() });
check('duplicate request warned', r.status === 409 && r.json?.error?.details?.duplicate?.id === id3, r.json);
r = await call(agent, 'POST', '/quotations', { form: mkSaved({ confirmDuplicate: true }) });
check('duplicate allowed when confirmed', r.status === 201, r.json);
const id4 = r.json?.data?.id;
r = await call(agent, 'POST', `/quotations/${id4}/cancel`, { body: { reason: 'Duplicate' } });
const other = await call(agent, 'GET', `/quotations/saved-policies?accountId=${accounts[1]?.id ?? accounts[0].id}`);
if (accounts[1]) {
  r = await call(agent, 'POST', '/quotations', { form: mkSaved({ accountId: accounts[1].id, registrationNumber: 'GJ01ZZ1111', confirmDuplicate: true }) });
  check('saved policy of another customer refused', r.status === 400, r.json);
}
r = await call(bo, 'POST', `/quotations/${id3}/start`);
r = await call(bo, 'POST', `/quotations/${id3}/offers`, { body: { insurerId: 'TATA_AIG', premium: 30100, idv: 600000, addOns: ['zero dep', 'Engine Protection', 'RTI'], addOnPremiums: { 'Zero Dep': 2100, 'Engine Protection': 900, junk: 'x' }, validUntil: '2027-02-28' } });
let t3 = r.json?.data?.offers?.find((o) => o.insurerId === 'TATA_AIG');
if (!t3 || t3.premium == null) {
  const f = new FormData();
  for (const [k, v] of Object.entries({ insurerId: 'TATA_AIG', premium: '30100', idv: '600000', addOns: JSON.stringify(['zero dep', 'Engine Protection', 'RTI']), addOnPremiums: JSON.stringify({ 'Zero Dep': 2100, 'Engine Protection': 900, junk: 'x' }), validUntil: '2027-02-28' })) f.append(k, v);
  r = await call(bo, 'POST', `/quotations/${id3}/offers`, { form: f });
  t3 = r.json?.data?.offers?.find((o) => o.insurerId === 'TATA_AIG');
}
check('quote add-on prices + validity saved', t3?.premium === 30100 && JSON.stringify(t3.addOns) === JSON.stringify(['Zero Depreciation', 'Engine Protector', 'Return to Invoice']) && t3.addOnPremiums?.['Zero Depreciation'] === 2100 && t3.addOnPremiums?.['Engine Protector'] === 900 && !('junk' in (t3.addOnPremiums ?? {})) && t3.validUntil?.startsWith('2027-02-28'), r.json?.error ?? t3);
r = await call(bo, 'PATCH', `/quotations/${id3}/offers/${t3?.id}`, { body: { addOnPremiums: { 'Return to Invoice': 1500 } } });
check('edit add-on price', r.json?.data?.offers?.find((o) => o.id === t3?.id)?.addOnPremiums?.['Return to Invoice'] === 1500, r.json);

// Office hours in the desk settings
r = await call(admin, 'PUT', '/settings/quote_desk', { body: { value: { assigneeIds: [boRow.id], tatHours: 4, defaultInsurers: ['TATA_AIG'], branches: ['Ahmedabad'], officeStart: '19:00', officeEnd: '10:00' } } });
check('office hours: closing before opening refused', r.status === 400, r.json);
r = await call(admin, 'PUT', '/settings/quote_desk', { body: { value: { assigneeIds: [boRow.id], tatHours: 4, defaultInsurers: ['TATA_AIG', 'BAJAJ_ALLIANZ', 'KIWI_GENERAL'], branches: ['Ahmedabad', 'Surat'], officeStart: '09:30', officeEnd: '18:30', workDays: [1, 2, 3, 4, 5, 6] } } });
check('office hours saved', r.status === 200 && r.json.data.value.officeStart === '09:30' && r.json.data.value.workDays.length === 6, r.json);

// Quote validity: comparison sent, then the quote is about to lapse → reminder
fd = new FormData();
fd.append('recommendedOfferId', t3?.id ?? '');
r = await call(bo, 'POST', `/quotations/${id3}/complete`, { form: fd });
check('saved-policy request: comparison sent', r.json?.data?.status === 'READY', r.json?.error ?? r.json?.data?.status);
const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
r = await call(bo, 'PATCH', `/quotations/${id3}/offers/${t3?.id}`, { body: { validUntil: tomorrow } });
check('validity set to tomorrow', r.json?.data?.offers?.find((o) => o.id === t3?.id)?.validUntil?.startsWith(tomorrow), r.json);
fs.writeFileSync(path.join(process.cwd(), 'id3.txt'), id3 ?? '');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
