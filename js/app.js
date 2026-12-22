// ============ 1. SAVED DATA (kept in this browser only) ============
const KEY = 'attendance-v1';
const empty = { users: [], people: [], records: [], lateTime: '08:00' };
let db = load();
let currentUser = null;
let camera = null;

function load() {
  try { return { ...empty, ...JSON.parse(localStorage.getItem(KEY)) }; }
  catch { return structuredClone(empty); }
}
function save() { localStorage.setItem(KEY, JSON.stringify(db)); }

// ============ 2. SMALL HELPERS ============
const $ = (selector) => document.querySelector(selector);
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');
const pad = (n) => String(n).padStart(2, '0');
const dateKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const clock = (d = new Date()) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const isAdmin = () => currentUser?.role === 'admin';
const findRecord = (personKey, date) => db.records.find(r => r.personKey === personKey && r.date === date);
const statusOf = (record) => !record ? 'Absent' : record.late ? 'Late' : 'On time';

async function hash(password, salt) {
  const bytes = new TextEncoder().encode(salt + password);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
}

function toast(message) {
  const box = $('#toast');
  box.textContent = message;
  box.classList.add('show');
  clearTimeout(box.timer);
  box.timer = setTimeout(() => box.classList.remove('show'), 2500);
}

// Fills a table body. textContent is used so typed text can never run as code.
function fillTable(selector, rows, columns) {
  const body = $(selector);
  body.replaceChildren();
  if (rows.length === 0) {
    const cell = body.insertRow().insertCell();
    cell.colSpan = columns;
    cell.className = 'empty';
    cell.textContent = 'No records yet';
    return;
  }
  rows.forEach(values => {
    const tr = body.insertRow();
    values.forEach(value => {
      const td = tr.insertCell();
      if (Array.isArray(value)) { td.className = 'admin-only'; td.append(...value); }
      else td.textContent = value;
    });
  });
}

function actionButton(label, onClick) {
  const button = document.createElement('button');
  button.className = 'btn small';
  button.textContent = label;
  button.onclick = onClick;
  return button;
}

// ============ 3. LOGIN ============
const REQUIRE_LOGIN = false; // set to true to bring the login back

function showLogin() {
  stopCamera();
  currentUser = null;
  const firstRun = db.users.length === 0;
  $('#loginHint').textContent = firstRun ? 'First time: create your admin account.' : 'Log in to continue.';
  $('#loginBtn').textContent = firstRun ? 'Create admin' : 'Log in';
  $('#loginForm').reset();
  $('#login').hidden = false;
  $('#app').hidden = true;
}

async function addUser(username, password, role) {
  const salt = newId();
  db.users.push({ key: newId(), username, role, salt, hash: await hash(password, salt) });
  save();
}

$('#loginForm').onsubmit = async (event) => {
  event.preventDefault();
  const { username, password } = Object.fromEntries(new FormData(event.target));
  if (db.users.length === 0) await addUser(username.trim(), password, 'admin');
  const user = db.users.find(u => u.username === username.trim());
  if (!user || user.hash !== await hash(password, user.salt)) return toast('Wrong username or password');
  enter(user);
};

function enter(user) {
  currentUser = user;
  $('#login').hidden = true;
  $('#app').hidden = false;
  $('#app').classList.toggle('viewer', !isAdmin());
  $('#whoami').textContent = `${user.username} (${user.role})`;
  $('#dateFilter').value = dateKey();
  showPage('dashboard');
}

$('#logout').onclick = showLogin;

// ============ 4. PAGES ============
function showPage(name) {
  if (name !== 'scan') stopCamera();
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p.id === name));
  document.querySelectorAll('[data-page]').forEach(b => b.classList.toggle('active', b.dataset.page === name));
  render();
  if (name === 'scan') $('#scanInput').focus();
}
document.querySelectorAll('[data-page]').forEach(b => b.onclick = () => showPage(b.dataset.page));

function render() {
  renderDashboard();
  renderAttendance();
  renderPeople();
  renderUsers();
}

// ============ 5. DASHBOARD ============
function renderDashboard() {
  const today = dateKey();
  const active = db.people.filter(p => p.active);
  const records = db.records.filter(r => r.date === today);
  $('#today').textContent = new Date().toDateString();
  $('#statPresent').textContent = records.length;
  $('#statLate').textContent = records.filter(r => r.late).length;
  $('#statAbsent').textContent = active.filter(p => !findRecord(p.key, today)).length;
  $('#lateTime').value = db.lateTime;
  const recent = [...records].sort((a, b) => b.timeIn.localeCompare(a.timeIn)).slice(0, 8);
  fillTable('#recentRows', recent.map(r => [db.people.find(p => p.key === r.personKey)?.name ?? '-', r.timeIn, statusOf(r)]), 3);
}
$('#lateTime').onchange = (event) => {
  if (!isAdmin() || !event.target.value) return;
  db.lateTime = event.target.value;
  save();
  toast('Late time saved (applies to new time-ins)');
};

// ============ 6. ATTENDANCE ============
// Returns a message describing what happened.
function record(person, action) {
  const now = new Date();
  const existing = findRecord(person.key, dateKey(now));
  if (action === 'in') {
    if (existing) return { ok: false, text: `${person.name} already timed in` };
    db.records.push({ personKey: person.key, date: dateKey(now), timeIn: clock(now), timeOut: '', late: clock(now) > db.lateTime, stamp: now.getTime() });
  } else {
    if (!existing) return { ok: false, text: `${person.name} has not timed in yet` };
    if (existing.timeOut) return { ok: false, text: `${person.name} already timed out` };
    existing.timeOut = clock(now);
  }
  save();
  return { ok: true, text: `${person.name}: time ${action} at ${clock(now)}` };
}

// The rows shown on screen are also the rows that get exported.
function attendanceList() {
  const date = $('#dateFilter').value || dateKey();
  const term = $('#search').value.trim().toLowerCase();
  return db.people
    .filter(p => p.active || findRecord(p.key, date))
    .filter(p => `${p.idNo} ${p.name}`.toLowerCase().includes(term))
    .map(p => ({ person: p, date, rec: findRecord(p.key, date) }));
}

function renderAttendance() {
  fillTable('#attendanceRows', attendanceList().map(({ person, date, rec }) => {
    const buttons = date === dateKey() && isAdmin()
      ? ['in', 'out'].map(a => actionButton(`Time ${a}`, () => { toast(record(person, a).text); render(); }))
      : [];
    return [person.idNo, person.name, person.department, rec?.timeIn ?? '', rec?.timeOut ?? '', statusOf(rec), buttons];
  }), 7);
}
$('#dateFilter').onchange = renderAttendance;
$('#search').oninput = renderAttendance;

$('#exportBtn').onclick = () => {
  const header = ['Date', 'ID', 'Name', 'Department', 'Time in', 'Time out', 'Status'];
  const rows = attendanceList().map(({ person, date, rec }) => [date, person.idNo, person.name, person.department, rec?.timeIn ?? '', rec?.timeOut ?? '', statusOf(rec)]);
  // A leading ' stops Excel from treating typed text as a formula.
  const safe = (v) => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const csv = [header, ...rows].map(row => row.map(safe).join(',')).join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv' }));
  link.download = `attendance-${$('#dateFilter').value || dateKey()}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
};

// ============ 7. PEOPLE ============
function renderPeople() {
  fillTable('#peopleRows', db.people.map(p => [
    p.idNo, p.name, p.department, p.active ? 'Active' : 'Inactive',
    isAdmin() ? [
      actionButton('Edit', () => {
        const form = $('#personForm').elements;
        ['key', 'idNo', 'name', 'department'].forEach(f => form[f].value = p[f]);
      }),
      actionButton(p.active ? 'Deactivate' : 'Activate', () => { p.active = !p.active; save(); render(); }),
      actionButton('QR', () => showQr(p)),
    ] : [],
  ]), 5);
}

$('#personForm').onsubmit = (event) => {
  event.preventDefault();
  if (!isAdmin()) return;
  const data = Object.fromEntries(new FormData(event.target));
  const fields = { idNo: data.idNo.trim(), name: data.name.trim(), department: data.department.trim() };
  if (!fields.idNo || !fields.name) return toast('ID number and name are required');
  if (db.people.some(p => p.idNo === fields.idNo && p.key !== data.key)) return toast('That ID number is already used');
  const person = db.people.find(p => p.key === data.key);
  if (person) Object.assign(person, fields);
  else db.people.push({ key: newId(), code: newId(), active: true, ...fields });
  save();
  event.target.reset();
  event.target.elements.key.value = '';
  render();
  toast('Saved');
};
$('#personForm').onreset = (event) => { event.target.elements.key.value = ''; };

// ============ 8. QR CODES AND SCANNING ============
function showQr(person) {
  const qr = qrcode(0, 'M');      // 0 = pick the size automatically
  qr.addData(person.code);
  qr.make();
  $('#qrImage').innerHTML = qr.createSvgTag({ scalable: true });
  $('#qrName').textContent = `${person.name} (${person.idNo})`;
  $('#qrCode').textContent = person.code;
  $('#qrDialog').showModal();
}
$('#printQr').onclick = () => window.print();
$('#closeQr').onclick = () => $('#qrDialog').close();

// First scan of the day = time in. A later scan = time out.
function handleScan(code) {
  if (!isAdmin() || !code) return;
  const person = db.people.find(p => p.code === code);
  let result;
  if (!person) result = { ok: false, text: 'Unknown QR code' };
  else if (!person.active) result = { ok: false, text: `${person.name} is inactive` };
  else {
    const today = findRecord(person.key, dateKey());
    if (today && Date.now() - today.stamp < 60000) result = { ok: false, text: `${person.name} was just scanned` };
    else result = record(person, today ? 'out' : 'in');
  }
  $('#scanResult').textContent = result.text;
  $('#scanResult').className = `result ${result.ok ? 'ok' : 'bad'}`;
  render();
}

$('#scanForm').onsubmit = (event) => {
  event.preventDefault();
  handleScan($('#scanInput').value.trim());
  $('#scanInput').value = '';
  $('#scanInput').focus();
};

// The camera needs https (for example the Netlify link) or localhost.
$('#cameraBtn').onclick = async () => {
  if (camera) return stopCamera();
  camera = new Html5Qrcode('camera');
  let last = '';
  try {
    await camera.start({ facingMode: 'environment' }, { fps: 8, qrbox: 220 }, (code) => {
      if (code === last) return;          // ignore the same code while it stays in view
      last = code;
      setTimeout(() => last = '', 3000);
      handleScan(code);
    });
    $('#cameraBtn').textContent = 'Stop camera';
  } catch {
    camera = null;
    toast('Camera not available');
  }
};

function stopCamera() {
  if (!camera) return;
  const running = camera;
  camera = null;
  running.stop().then(() => running.clear()).catch(() => {});
  $('#cameraBtn').textContent = 'Use camera';
}

// ============ 9. USERS ============
function renderUsers() {
  if (!isAdmin()) return fillTable('#userRows', [], 3);
  fillTable('#userRows', db.users.map(u => [u.username, u.role,
    u.key === currentUser.key ? 'You' : [actionButton('Delete', () => {
      if (!confirm(`Delete ${u.username}?`)) return;
      db.users = db.users.filter(x => x.key !== u.key);
      save();
      render();
    })],
  ]), 3);
}

$('#userForm').onsubmit = async (event) => {
  event.preventDefault();
  if (!isAdmin()) return;
  const form = event.target;
  const { username, password, role } = Object.fromEntries(new FormData(form));
  if (!username.trim() || db.users.some(u => u.username === username.trim())) return toast('Username is empty or taken');
  await addUser(username.trim(), password, role);
  form.reset();
  render();
  toast('User added');
};

// ============ START ============
if (REQUIRE_LOGIN) showLogin();
else {
  $('#logout').style.display = 'none';
  enter({ key: 'guest', username: 'Guest', role: 'admin' });
}