// ============ 1. SAVED DATA (in the online database, see cloud.js) ============
const empty = { members: [], records: [], activities: [], availability: {}, tasks: [], duties: {}, equipment: [] };
let db = structuredClone(empty);
let currentUser = null;
let activityId = '';          // the activity being recorded
let pickedDay = '';           // the day opened on the heatmap
let editingId = '';           // the scheduled item being edited
let shownMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let lastLoad = 0;             // when the data was last downloaded

function save() {
  Cloud.save(db, async (error) => {
    console.error(error);
    toast(error.code === '23505' ? 'Not saved: that ID or email is already used' : 'Not saved. Check your internet connection.');
    await refresh(true);      // show what the database really has
  });
}

// Downloads the newest data, so changes made on other computers show up.
async function refresh(force = false) {
  if (!currentUser || (!force && (Cloud.busy() || Date.now() - lastLoad < 15000))) return;
  if (!force && (document.querySelector('dialog[open]') || document.activeElement?.matches('input, textarea, select'))) return;
  try {
    const data = await Cloud.load();
    if (!data || !currentUser) return;
    db = data;
    lastLoad = Date.now();
    render();
  } catch (error) {
    console.error(error);
  }
}
window.addEventListener('focus', () => refresh());
window.addEventListener('beforeunload', (event) => { if (Cloud.busy()) event.preventDefault(); });   // still saving

// ============ 2. SMALL HELPERS ============
const $ = (selector) => document.querySelector(selector);
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');
const pad = (n) => String(n).padStart(2, '0');
const dateKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// Dates are saved as YYYY-MM-DD (so they sort correctly) and shown as MM-DD-YYYY.
const showDate = (key) => { const [year, month, day] = key.split('-'); return `${month}-${day}-${year}`; };
// Same, with the weekday in front: "Tuesday 12-01-2026".
const showDay = (key) => `${new Date(`${key}T00:00`).toLocaleDateString('en-US', { weekday: 'long' })} ${showDate(key)}`;
const clock = (d = new Date()) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const isAdmin = () => currentUser?.role === 'admin';
const findRecord = (personKey, id) => db.records.find(r => r.personKey === personKey && r.activityId === id);
const currentActivity = () => db.activities.find(a => a.id === activityId);
// Times are saved as 24-hour ("18:54"). This shows them like the time picker does ("6:54 pm").
function time12(time) {
  if (!time) return '';
  const [h, m] = time.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}

const statusOf = (record, activity) => record ? (record.late ? 'Late' : 'On time')
  : activity && activity.date <= dateKey() ? 'Absent' : '';
// Active members, plus anyone who already has a record for the activity.
const membersOf = (activity) => activity ? db.members.filter(p => p.active || findRecord(p.key, activity.id)) : [];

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
      else if (value instanceof Node) td.append(value);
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

// A link styled as a button that opens a chat with the person in a new tab.
// Shows a dash when the person has no Telegram username.
function telegramButton(person) {
  if (!person.telegram) return '—';
  const link = Object.assign(document.createElement('a'), {
    className: 'btn small telegram', textContent: 'Chat', target: '_blank', rel: 'noopener noreferrer',
    href: `https://t.me/${encodeURIComponent(person.telegram)}`, ariaLabel: `Chat with ${person.name} on Telegram`,
  });
  link.insertAdjacentHTML('afterbegin', '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 4 3 11l6 2 2 6 3-4 5 4zM9 13l12-9"/></svg>');
  return link;
}

// ============ 3. LOGIN ============
let signingUp = false;        // false = "Log in" form, true = "Create account" form

// Eye button: shows or hides what was typed in the password box.
function showPassword(show) {
  const button = $('#togglePassword');
  const label = show ? 'Hide password' : 'Show password';
  $('#password').type = show ? 'text' : 'password';
  button.ariaPressed = String(show);
  button.ariaLabel = button.title = label;
}
$('#togglePassword').onmousedown = (event) => event.preventDefault();      // the cursor stays in the box
$('#togglePassword').onclick = () => showPassword($('#password').type === 'password');

// Shrinks the login card only when the window is too short for it, so the page never scrolls.
function fitLogin() {
  const card = $('#loginForm');
  card.style.zoom = 1;                                  // measure it at normal size first
  const art = parseFloat(getComputedStyle($('#login'), '::after').height) || 0;   // the building picture
  const room = window.innerHeight - art - 20;           // leaves a little space above and below
  if (card.offsetHeight > room) card.style.zoom = Math.max(room / card.offsetHeight, 0.6);
}
window.addEventListener('resize', fitLogin);
new ResizeObserver(() => requestAnimationFrame(fitLogin)).observe($('#loginForm'));   // e.g. an error message appears

// ---- Checking the fields. Each rule returns a message, or '' when the value is fine. ----
const RULES = {
  name: (value) => !signingUp || value.trim() ? '' : 'Enter your name.',
  email: (value) => !value.trim() ? 'Enter your email.' : $('#email').validity.typeMismatch ? 'Enter a full email, like name@school.edu.' : '',
  password: (value) => !value ? 'Enter your password.' : value.length < 6 ? `Passwords have at least 6 characters. You typed ${value.length}.` : '',
};

function showError(id, message) {
  const box = $(`#${id}`);
  box.textContent = message;
  box.hidden = !message;
}

function checkField(key) {
  const message = RULES[key]($(`#${key}`).value);
  showError(`${key}Error`, message);
  $(`#${key}`).ariaInvalid = String(!!message);
  return !message;
}

Object.keys(RULES).forEach(key => {
  const input = $(`#${key}`);
  input.onblur = () => { if (!$('#login').hidden) checkField(key); };                  // check when leaving the box
  input.oninput = () => { showError('formError', ''); if (input.ariaInvalid === 'true') checkField(key); };
});
$('#password').addEventListener('input', () => $('#passwordRule').classList.toggle('met', $('#password').value.length >= 6));

function setMode(signup) {
  showPassword(false);        // always start hidden
  signingUp = signup;
  $('#nameField').hidden = !signup;
  $('#passwordRule').hidden = !signup;      // the rule only matters when choosing a password
  $('#password').autocomplete = signup ? 'new-password' : 'current-password';
  $('#loginHint').textContent = signup ? 'Register, then a leader approves your account.' : 'Log in to continue.';
  $('#loginBtn').textContent = signup ? 'Register my account' : 'Log In';
  $('#switchMode').textContent = signup ? 'Already registered? Log in' : 'New here? Register';
  Object.keys(RULES).forEach(key => { showError(`${key}Error`, ''); $(`#${key}`).ariaInvalid = 'false'; });
  showError('formError', '');
}

// Puts the cursor in the first box so you can start typing right away.
const focusFirst = () => $(signingUp ? '#name' : '#email').focus();

// Shows one of the screens: the login form, or "waiting for approval".
function showLogin(waitingFor) {
  currentUser = null;
  $('#loginForm').reset();
  setMode(false);
  $('#loginForm').hidden = !!waitingFor;
  $('#pending').hidden = !waitingFor;
  $('#pendingEmail').textContent = waitingFor ?? '';
  $('#login').hidden = false;
  $('#app').hidden = true;
  if (!waitingFor) focusFirst();
}

// Called after logging in: only people on the "leaders" list get into the app.
async function openApp(user) {
  const { data: leader, error } = await supa.from('leaders').select('name').eq('user_id', user.id).maybeSingle();
  if (error) throw error;
  if (!leader) return showLogin(user.email);
  const data = await Cloud.load();
  db = data ?? db;
  lastLoad = Date.now();
  enter({ key: user.id, username: leader.name, role: 'admin' });
}

// Runs a login step and shows a message if it fails.
async function attempt(step) {
  try { await step(); }
  catch (error) {
    console.error(error);
    toast(error.message || 'Could not reach the database');
  }
}

$('#loginForm').onsubmit = async (event) => {
  event.preventDefault();
  const invalid = Object.keys(RULES).filter(key => !checkField(key));
  if (invalid.length) return $(`#${invalid[0]}`).focus();

  const { name = '', email, password } = Object.fromEntries(new FormData(event.target));
  const button = $('#loginBtn');
  button.disabled = true;
  showError('formError', '');
  try {       // on failure, what was typed stays in the boxes
    const { data, error } = signingUp
      ? await supa.auth.signUp({ email, password, options: { data: { name: name.trim() } } })
      : await supa.auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (!data.session) return toast('Check your email to confirm your account');
    await openApp(data.user);
  } catch (error) {
    console.error(error);
    showError('formError', error.message === 'Invalid login credentials'
      ? 'That email and password do not match. Check both and try again.'
      : error.message || 'Could not reach the database');
  } finally {
    button.disabled = false;
  }
};

// Keeps the cursor where it is, so no error pops up and moves the link while you click it.
$('#switchMode').onmousedown = (event) => event.preventDefault();
$('#switchMode').onclick = () => {
  document.activeElement.blur();      // leave the box first, so setMode can clear the message it causes
  setMode(!signingUp);
  focusFirst();
};

function enter(user) {
  currentUser = user;
  $('#login').hidden = true;
  $('#app').hidden = false;
  $('#app').classList.toggle('viewer', !isAdmin());
  $('#whoami').textContent = user.username;
  activityId = db.activities.find(a => a.date === dateKey())?.id ?? '';
  showPage('activities');
}

async function logOut() {
  await supa.auth.signOut();
  Cloud.forget();
  db = structuredClone(empty);
  activityId = '';
  render();                     // clears the data from the screen
  showLogin();
}
$('#logout').onclick = () => attempt(logOut);
$('#pendingLogout').onclick = () => attempt(logOut);
$('#checkAgain').onclick = () => attempt(async () => {
  const { data } = await supa.auth.getSession();
  if (!data.session) return showLogin();
  await openApp(data.session.user);
  if (!currentUser) toast('Not approved yet');
});

// ============ 4. PAGES ============
function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p.id === name));
  document.querySelectorAll('[data-page]').forEach(b => b.classList.toggle('active', b.dataset.page === name));
  render();
}
document.querySelectorAll('[data-page]').forEach(b => b.onclick = () => { showPage(b.dataset.page); refresh(); });

function render() {
  renderActivities();
  renderAttendance();
  renderMembers();
  renderReport();
  renderAvailability();
  renderDuty();
  renderTasks();
  renderEquipment();
}

// ============ 5. ACTIVITIES ============
function countsOf(activity) {
  const list = membersOf(activity).map(p => findRecord(p.key, activity.id));
  const present = list.filter(Boolean);
  return {
    present: present.length,
    late: present.filter(r => r.late).length,
    absent: activity.date <= dateKey() ? list.length - present.length : 0,
  };
}

// What percent of the members on the masterlist (Masterlist tab) went to this activity.
function summaryOf(activity) {
  const total = membersOf(activity).length;
  const { present, late } = countsOf(activity);
  if (activity.date > dateKey()) return 'Upcoming';
  if (!total) return '—';
  const percent = Math.round(present / total * 100);
  // One bar shared by everyone: green is on time, yellow is late, red is absent.
  const parts = [['on-time', present - late, 'present'], ['late', late, 'late'], ['absent', total - present, 'absent']];
  const segments = parts.filter(([, count]) => count).map(([name, count, label]) => {
    const segment = make('i', { className: name, title: `${count} ${label}` });
    segment.style.width = `${count / total * 100}%`;
    return segment;
  });
  return make('div', { className: 'summary' },
    make('b', { textContent: `${percent}% attended` }),
    make('div', { className: 'bar' }, ...segments));
}

function deleteActivity(a) {
  if (!confirm(`Delete ${a.title} (${showDate(a.date)}) and its records?`)) return;
  db.activities = db.activities.filter(x => x.id !== a.id);
  db.records = db.records.filter(r => r.activityId !== a.id);
  delete db.duties[a.id];
  if (activityId === a.id) activityId = '';
  save();
  render();
}

function openActivity(id, page) {
  activityId = id;
  showPage(page);
}

function renderActivities() {
  const newestFirst = [...db.activities].sort((a, b) => b.date.localeCompare(a.date));
  fillTable('#activityRows', filterActivities([...db.activities]).map(a => {
    const { present, late, absent } = countsOf(a);
    const buttons = [actionButton('Open', () => openActivity(a.id, 'attendance'))];
    if (isAdmin()) buttons.push(actionButton('Delete', () => deleteActivity(a)));
    const actions = document.createElement('span');
    actions.append(...buttons);
    return [a.title, showDate(a.date), present, late, absent, actions, summaryOf(a)];
  }), 7);

  $('#activitySelect').replaceChildren(new Option('Choose an activity', ''),
    ...newestFirst.map(a => new Option(`${a.title} (${showDate(a.date)})`, a.id)));
  $('#activitySelect').value = activityId;
}

$('#activityForm').onsubmit = (event) => {
  event.preventDefault();
  if (!isAdmin()) return;
  const data = Object.fromEntries(new FormData(event.target));
  if (!data.title.trim()) return toast('Activity name is required');
  if (!data.late) return toast('Set the late-after time');
  const activity = { id: newId(), title: data.title.trim(), date: data.date, late: data.late };
  db.activities.push(activity);
  if (activity.date === dateKey()) activityId = activity.id;
  save();
  event.target.reset();
  setTime(event.target.elements.late, '');
  $('#activityDialog').close();
  render();
  toast('Activity added');
};

$('#addActivity').onclick = () => {
  $('#activityForm').reset();
  setTime($('#activityForm').elements.late, '');
  $('#activityDialog').showModal();
};

// Suggestions under "Activity name", taken from the events and tasks in Schedule.
const nameInput = $('#activityName');
const suggestList = $('#suggestList');
let highlighted = -1;       // which suggestion the arrow keys are on

function suggestionsFor(typed) {
  const items = [
    ...db.activities.map(a => ({ type: 'Event', title: a.title, date: a.date, time: a.late })),
    ...db.tasks.map(t => ({ type: 'Task', title: t.title, date: t.date, time: t.time })),
  ].sort((a, b) => b.date.localeCompare(a.date));          // newest first
  const seen = new Set();
  return items.filter(item => {
    const name = item.title.toLowerCase();
    if (!name.startsWith(typed.trim().toLowerCase()) || seen.has(name)) return false;
    seen.add(name);                                        // show each name only once
    return true;
  }).slice(0, 6);
}

const closeSuggestions = () => { suggestList.hidden = true; highlighted = -1; };

// Fills the name and time. The date is left for you to choose.
function pickSuggestion(item) {
  nameInput.value = item.title;
  if (item.time) setTime($('#activityForm').elements.late, item.time);
  closeSuggestions();
}

function showSuggestions() {
  // Nothing typed yet means nothing to suggest.
  const items = nameInput.value.trim() ? suggestionsFor(nameInput.value) : [];
  highlighted = -1;
  suggestList.replaceChildren(...items.map(item => {
    const option = document.createElement('button');
    option.type = 'button';                                // so clicking it does not submit the form
    option.setAttribute('role', 'option');
    option.append(Object.assign(document.createElement('b'), { textContent: item.title }),
      Object.assign(document.createElement('small'), { textContent: `${item.type} · ${showDate(item.date)}` }));
    option.onclick = () => pickSuggestion(item);
    return option;
  }));
  suggestList.hidden = items.length === 0;
}

nameInput.oninput = showSuggestions;
nameInput.onfocus = showSuggestions;
nameInput.onblur = closeSuggestions;
suggestList.onmousedown = (event) => event.preventDefault();   // keeps the box focused while clicking
nameInput.onkeydown = (event) => {
  const options = [...suggestList.children];
  if (suggestList.hidden) return;
  if (event.key === 'Escape') { event.preventDefault(); return closeSuggestions(); }   // keeps the popup open
  if (event.key === 'Enter' && highlighted >= 0) { event.preventDefault(); return options[highlighted].click(); }
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
  if (!step) return;
  event.preventDefault();
  highlighted = highlighted < 0 && step < 0 ? options.length - 1 : (highlighted + step + options.length) % options.length;
  options.forEach((option, i) => option.classList.toggle('on', i === highlighted));
};

// ============ 6. ATTENDANCE ============
// The popup for adding, correcting or deleting one attendance record.
let recordPersonKey = '';      // the member being edited; empty when adding

function openRecordDialog(person) {
  const activity = currentActivity();
  if (!activity) return toast('Choose an activity first');
  if (activity.date > dateKey()) return toast('That activity has not happened yet');
  const waiting = membersOf(activity).filter(p => !findRecord(p.key, activity.id));
  if (!person && !waiting.length) return toast(db.members.length ? 'Everyone is already recorded' : 'Add members in the Masterlist tab first');

  const form = $('#recordForm').elements;
  const rec = person && findRecord(person.key, activity.id);
  recordPersonKey = person?.key ?? '';
  $('#recordTitle').textContent = person ? `Edit - ${person.name}` : 'Manual add';
  form.person.replaceChildren(...waiting.map(p => new Option(p.name, p.key)));
  form.person.hidden = Boolean(person);
  setTime(form.time, rec?.timeIn || activity.late);
  form.status.value = rec ? (rec.late ? 'late' : 'ontime') : person ? 'absent' : 'ontime';
  form.status.options[2].hidden = !person;              // "Absent" is only for editing
  $('#recordDelete').hidden = !rec;
  $('#recordDialog').showModal();
}

// Removing the record is what marks someone absent.
function removeRecord(personKey) {
  db.records = db.records.filter(r => !(r.personKey === personKey && r.activityId === activityId));
}

function closeRecordDialog(message) {
  save();
  render();
  $('#recordDialog').close();
  toast(message);
}

$('#manualAdd').onclick = () => openRecordDialog();
$('#recordClose').onclick = () => $('#recordDialog').close();

$('#recordTime').onclick = () => {
  const form = $('#recordForm').elements;
  openTimePicker(form.time.value, (time) => {
    setTime(form.time, time);
    form.status.value = time > currentActivity().late ? 'late' : 'ontime';   // can still be changed
  });
};

$('#recordDelete').onclick = () => {
  if (!confirm('Delete this attendance record?')) return;
  removeRecord(recordPersonKey);
  closeRecordDialog('Record deleted');
};

$('#recordForm').onsubmit = (event) => {
  event.preventDefault();
  const activity = currentActivity();
  if (!isAdmin() || !activity) return;
  const form = event.target.elements;
  const personKey = recordPersonKey || form.person.value;
  const time = form.time.value;
  const status = form.status.value;
  if (status === 'absent') {
    removeRecord(personKey);
    return closeRecordDialog('Marked absent');
  }
  let rec = findRecord(personKey, activity.id);
  if (!rec) {
    rec = { personKey, activityId: activity.id, date: activity.date, stamp: Date.now() };
    db.records.push(rec);
  }
  const late = status === 'late';
  // manual: the chosen status differs from the clock, so keep it if the activity time changes.
  Object.assign(rec, { timeIn: time, late, manual: late !== time > activity.late });
  closeRecordDialog('Attendance saved');
};

function editButton(person) {
  const button = actionButton('Edit', () => openRecordDialog(person));
  button.classList.add('with-icon');
  button.insertAdjacentHTML('afterbegin', '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/></svg>');
  return button;
}

// The rows shown on screen are also the rows that get exported.
function attendanceList() {
  const activity = currentActivity();
  const term = $('#search').value.trim().toLowerCase();
  return membersOf(activity)
    .filter(p => `${p.idNo} ${p.name}`.toLowerCase().includes(term))
    .map(p => ({ person: p, activity, rec: findRecord(p.key, activity.id) }));
}

const searchTerm = () => $('#search').value.trim().toLowerCase();
const matchesSearch = (p, term) => `${p.idNo} ${p.name}`.toLowerCase().includes(term);

// Searching a person: every activity they should be in, newest first, whatever is chosen in the dropdown.
function historyList(term) {
  const newestFirst = [...db.activities].sort((a, b) => b.date.localeCompare(a.date));
  return db.members.filter(p => matchesSearch(p, term)).flatMap(p => newestFirst
    .map(activity => ({ person: p, activity, rec: findRecord(p.key, activity.id) }))
    .filter(row => row.rec || (p.active && row.activity.date <= dateKey())));
}

// Sets which activity the record popup and buttons work on.
function useActivity(id) {
  activityId = id;
  $('#activitySelect').value = id;
}

function renderHistory(term) {
  const rows = historyList(term);
  const late = rows.filter(row => row.rec?.late).length;
  const present = rows.filter(row => row.rec).length;
  $('#counts').textContent = `Present: ${present}   Late: ${late}   Absent: ${rows.length - present}`;
  fillTable('#attendanceRows', filterAttendance(rows).map(({ person, activity, rec }) => {
    const buttons = [];
    if (isAdmin() && activity.date <= dateKey()) {
      const edit = editButton(person);
      edit.onclick = () => { useActivity(activity.id); openRecordDialog(person); };
      buttons.push(edit);
    }
    return [person.idNo, person.name, activity.title, showDate(activity.date), time12(rec?.timeIn), statusOf(rec, activity), buttons];
  }), 7);
}

function renderAttendance() {
  const term = searchTerm();
  for (const th of document.querySelectorAll('#attendance .history-col')) th.hidden = !term;
  if (term) return renderHistory(term);
  const activity = currentActivity();
  if (activity) {
    const { present, late, absent } = countsOf(activity);
    $('#counts').textContent = `Present: ${present}   Late: ${late}   Absent: ${absent}`;
  } else $('#counts').textContent = '';
  fillTable('#attendanceRows', filterAttendance(attendanceList()).map(({ person, rec }) => {
    const buttons = [];
    if (isAdmin() && activity.date <= dateKey()) buttons.push(editButton(person));   // not for future activities
    return [person.idNo, person.name, time12(rec?.timeIn), statusOf(rec, activity), buttons];
  }), 5);
}
$('#activitySelect').onchange = (event) => { activityId = event.target.value; render(); };
// ---- Name suggestions under the search box ----
let suggested = [];   // the people in the list
let marked = 0;       // which one is highlighted

function showNameSuggestions() {
  const term = searchTerm();
  const hasRecord = (p) => db.records.some(r => r.personKey === p.key);
  suggested = term ? db.members.filter(p => (p.active || hasRecord(p)) && matchesSearch(p, term) && p.name.toLowerCase() !== term).slice(0, 6) : [];
  marked = Math.min(marked, Math.max(suggested.length - 1, 0));
  $('#suggestions').replaceChildren(...suggested.map((p, i) => make('li', {
    role: 'option', ariaSelected: String(i === marked),
    onmousedown: (event) => { event.preventDefault(); chooseSuggestion(p); },
  }, avatar(p), make('span', {}, make('b', { textContent: p.name }), make('small', { textContent: `ID ${p.idNo}` })))));
  $('#suggestions').hidden = !suggested.length;
  $('#search').ariaExpanded = String(suggested.length > 0);
}

function hideSuggestions() {
  $('#suggestions').hidden = true;
  $('#search').ariaExpanded = 'false';
}

function chooseSuggestion(person) {
  $('#search').value = person.name;
  hideSuggestions();
  renderAttendance();
}

$('#search').oninput = () => { marked = 0; showNameSuggestions(); renderAttendance(); };
$('#search').onfocus = showNameSuggestions;
$('#search').onblur = hideSuggestions;
$('#search').onkeydown = (event) => {
  if ($('#suggestions').hidden) return;                      // no list: keys behave as usual
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    const step = event.key === 'ArrowDown' ? 1 : -1;
    marked = (marked + step + suggested.length) % suggested.length;
    showNameSuggestions();
  } else if ((event.key === 'Tab' && !event.shiftKey) || event.key === 'Enter') {
    event.preventDefault();                                  // Tab fills in the name
    chooseSuggestion(suggested[marked]);
  } else if (event.key === 'Escape') {
    event.preventDefault();
    hideSuggestions();
  }
};

// ============ 7. MASTERLIST ============
function renderMembers() {
  fillTable('#membersRows', filterMembers([...db.members]).map(p => [
    avatar(p), p.idNo, p.name, p.email ?? '', p.duty ?? '', p.telegram ? `@${p.telegram}` : '', p.active ? 'Active' : 'Inactive',
    isAdmin() ? [
      actionButton('Edit', () => openPersonDialog(p)),
    ] : [],
    telegramButton(p),
  ]), 9);
}

// Small square button that shows only an icon (the label is read by screen readers and on hover).
function iconButton(label, path, onClick) {
  const button = make('button', { type: 'button', className: 'btn icon-btn', title: label, ariaLabel: label, onclick: onClick });
  button.innerHTML = `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
  return button;
}

// Numbers shown on a member's card.
function statsOf(person) {
  const past = db.activities.filter(a => a.date <= dateKey());
  const attended = past.filter(a => findRecord(person.key, a.id)).length;
  const tasks = db.tasks.filter(t => t.personKey === person.key);    // "Whole team" tasks are not counted
  const done = tasks.filter(t => t.done).length;
  return {
    attendance: past.length ? Math.round(attended / past.length * 100) : null,
    done, total: tasks.length,
    completion: tasks.length ? Math.round(done / tasks.length * 100) : null,
  };
}

// mainButtons replaces the "Edit profile" button (used by the Tasks tab).
function personCard(p, mainButtons) {
  const { attendance, done, total, completion } = statsOf(p);
  const stat = (label, value) => make('div', {}, make('small', { textContent: label }), make('b', { textContent: value }));
  const bar = (label, percent) => {
    const fill = make('i');
    fill.style.width = `${percent ?? 0}%`;
    return make('div', {}, make('span', { textContent: label }), make('div', { className: 'bar' }, fill));
  };

  const actions = make('div', { className: 'pcard-actions' });
  if (mainButtons) actions.append(...mainButtons);
  else if (isAdmin()) actions.append(make('button', { type: 'button', className: 'btn wide', textContent: 'Edit profile', onclick: () => openPersonDialog(p) }));
  if (p.telegram) {
    const chat = telegramButton(p);
    chat.lastChild.remove();                 // keep the icon, drop the "Chat" text
    chat.className = 'btn icon-btn telegram';
    chat.title = 'Chat on Telegram';
    actions.append(chat);
  }
  if (p.email) actions.append(iconButton('Copy email', 'M9 4h6v3H9zM9 5H6v16h12V5h-3', () =>
    navigator.clipboard.writeText(p.email).then(() => toast('Email copied'), () => toast('Could not copy'))));

  const card = make('div', { className: 'pcard' },
    make('div', { className: 'pcard-banner' },
      make('span', { className: `badge${p.active ? '' : ' off'}`, textContent: p.active ? 'Active' : 'Inactive' })),
    avatar(p),
    make('b', { className: 'pcard-name', textContent: p.name }),
    make('small', { className: 'muted', textContent: p.idNo }),
    make('div', { className: 'pcard-stats' },
      stat('Attend', attendance === null ? '—' : `${attendance}%`),
      stat('Tasks', total ? `${done}/${total}` : '—'),
      stat('Duty', p.duty || '—')),
    actions,
    make('div', { className: 'pcard-bars' },
      make('h4', { textContent: 'Performance' }),
      bar('Attendance', attendance),
      bar('Task completion', completion)));
  if (mainButtons) { actions.classList.add('at-bottom'); card.append(actions); }
  return card;
}

$('#personForm').onsubmit = async (event) => {
  event.preventDefault();
  if (!isAdmin()) return;
  const data = Object.fromEntries(new FormData(event.target));
  const fields = {
    idNo: data.idNo.trim(),
    email: data.email.trim().toLowerCase(),
    firstName: data.firstName.trim(),
    lastName: data.lastName.trim(),
    duty: data.duty.trim(),
    telegram: data.telegram.trim().replace(/^@+/, ''),
  };
  if (Object.values(fields).some(value => !value)) return toast('Please fill in every field');
  fields.name = `${fields.firstName} ${fields.lastName}`;   // used by the other pages
  if (db.members.some(p => p.idNo === fields.idNo && p.key !== data.key)) return toast('That school ID is already used');
  if (db.members.some(p => p.email === fields.email && p.key !== data.key)) return toast('That email is already used');
  if (data.photo?.size) {
    try { fields.photo = await shrinkPhoto(data.photo); }
    catch { return toast('That file is not a readable picture'); }
  }
  const person = db.members.find(p => p.key === data.key);
  if (person) Object.assign(person, fields);
  else db.members.push({ key: newId(), code: newId(), active: true, ...fields });
  try { save(); }
  catch { return toast('Browser storage is full. Use fewer photos.'); }
  $('#personDialog').close();
  render();
  toast('Saved');
};
// Opens the popup. With a member it edits them; without one it adds a new member.
function openPersonDialog(person) {
  const form = $('#personForm');
  form.reset();
  ['key', 'idNo', 'email', 'firstName', 'lastName', 'duty', 'telegram']
    .forEach(f => form.elements[f].value = person?.[f] ?? '');
  // Members saved earlier only have a full name: split it to fill both boxes.
  if (person && !person.firstName) {
    const words = person.name.split(' ');
    form.elements.lastName.value = words.length > 1 ? words.pop() : '';
    form.elements.firstName.value = words.join(' ');
  }
  $('#personTitle').textContent = person ? 'Edit member' : 'Add member';
  showPhoto(person?.photo);
  $('#personDialog').showModal();
}
// Shows the picture inside the square, or the placeholder icon when there is none.
function showPhoto(source) {
  const image = $('#photoPreview');
  image.hidden = !source;
  if (source) image.src = source;
  $('#photoHint').textContent = source ? 'Change photo' : 'Add 2x2 photo';
}
$('#personForm').elements.photo.onchange = async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try { showPhoto(await shrinkPhoto(file)); }
  catch { event.target.value = ''; showPhoto(); toast('That file is not a readable picture'); }
};
$('#addPerson').onclick = () => openPersonDialog();
$('#closePerson').onclick = () => $('#personDialog').close();

// ============ 8. REPORT ============
// Either one activity (who was there) or all of them (totals for each member).
function reportData() {
  const one = db.activities.find(a => a.id === $('#reportSelect').value);
  const activities = one ? [one] : db.activities.filter(a => a.date <= dateKey());
  return db.members.map(person => {
    const records = activities.map(a => findRecord(person.key, a.id));
    const present = records.filter(Boolean).length;
    return {
      person, one, rec: one && records[0], present,
      late: records.filter(r => r?.late).length,
      absent: activities.filter(a => a.date <= dateKey()).length - (one && one.date > dateKey() ? 0 : present),
    };
  }).filter(row => row.present || (row.person.active && activities.length));
}

// The same title, columns and rows are used on screen and in every file type.
function reportTable() {
  const data = filterReport(reportData());
  const one = data[0]?.one ?? db.activities.find(a => a.id === $('#reportSelect').value);
  const title = [currentUser?.team, one ? `${one.title} (${showDate(one.date)})` : 'All activities'].filter(Boolean).join(' - ');
  const header = one ? ['ID', 'Name', 'Time', 'Status'] : ['ID', 'Name', 'Present', 'Late', 'Absent'];
  const rows = data.map(({ person, rec, present, late, absent }) => one
    ? [person.idNo, person.name, time12(rec?.timeIn), statusOf(rec, one)]
    : [person.idNo, person.name, present, late, absent]);
  return { title, header, rows, date: one?.date ?? dateKey() };
}

function renderReport() {
  const chosen = $('#reportSelect').value;
  $('#reportSelect').replaceChildren(new Option('All activities (totals)', ''),
    ...[...db.activities].sort((a, b) => b.date.localeCompare(a.date)).map(a => new Option(`${a.title} (${showDate(a.date)})`, a.id)));
  $('#reportSelect').value = db.activities.some(a => a.id === chosen) ? chosen : '';
  const { title, header, rows } = reportTable();
  $('#reportTitle').textContent = $('#reportSelect').value ? title : '';   // nothing to label on the totals view
  const headRow = document.createElement('tr');
  headRow.append(...header.map(text => Object.assign(document.createElement('th'), { textContent: text })));
  $('#reportHead').replaceChildren(headRow);
  fillTable('#reportRows', rows, header.length);
}
$('#reportSelect').onchange = renderReport;

function download(name, text, type) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob(['\ufeff' + text], { type }));
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}

// Saves one table as PDF, Word or Excel (CSV). Used by Report, Attendance and Masterlist.
function exportTable(format, name, { title, header, rows }) {
  if (rows.length === 0) return toast('Nothing to export yet');
  const heading = make('h2', { textContent: title });
  const table = make('table', {},
    make('thead', {}, make('tr', {}, ...header.map(text => make('th', { textContent: text })))),
    make('tbody', {}, ...rows.map(row => make('tr', {}, ...row.map(value => make('td', { textContent: value }))))));

  if (format === 'pdf') {
    // Opens the print window with only this table: choose "Save as PDF" there.
    const area = make('div', { id: 'printArea' }, heading, table);
    const oldTitle = document.title;
    document.body.append(area);
    document.body.classList.add('printing');
    document.title = name;          // becomes the suggested file name
    window.print();
    document.title = oldTitle;
    document.body.classList.remove('printing');
    area.remove();
  } else if (format === 'doc') {
    download(`${name}.doc`, `<html><head><meta charset="utf-8"><style>table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:6px;text-align:left}</style></head><body>${heading.outerHTML}${table.outerHTML}</body></html>`, 'application/msword');
  } else {
    // A leading ' stops Excel from treating typed text as a formula.
    const safe = (v) => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
    download(`${name}.csv`, [[title], header, ...rows].map(row => row.map(safe).join(',')).join('\r\n'), 'text/csv');
  }
}

$('#exportBtn').onclick = () => {
  renderReport();
  const sheet = reportTable();
  exportTable($('#formatSelect').value, `attendance-${showDate(sheet.date)}`, sheet);
};

// What the Attendance tab is showing now, with its search, status and sort choices.
function attendanceTable() {
  const term = searchTerm();
  if (term) {
    const rows = filterAttendance(historyList(term)).map(({ person, activity, rec }) =>
      [person.idNo, person.name, activity.title, showDate(activity.date), time12(rec?.timeIn), statusOf(rec, activity)]);
    return { title: `Attendance history - search: ${$('#search').value.trim()}`, header: ['ID', 'Name', 'Activity', 'Date', 'Time', 'Status'], rows, date: dateKey() };
  }
  const activity = currentActivity();
  const rows = activity ? filterAttendance(attendanceList()).map(({ person, rec }) =>
    [person.idNo, person.name, time12(rec?.timeIn), statusOf(rec, activity)]) : [];
  return { title: activity ? `${activity.title} (${showDate(activity.date)})` : '', header: ['ID', 'Name', 'Time', 'Status'], rows, date: activity?.date ?? dateKey() };
}

function membersTable() {
  const rows = filterMembers([...db.members]).map(p =>
    [p.idNo, p.name, p.email ?? '', p.duty ?? '', (p.telegram ?? '').replace(/^@/, ''), p.active ? 'Active' : 'Inactive']);
  return { title: 'Masterlist', header: ['School ID', 'Name', 'Email', 'Church duty', 'Telegram', 'Status'], rows };
}

// The same "file type" dropdown and Export button as the Report tab.
function exportButtons(onExport) {
  const format = make('select', { className: 'format', ariaLabel: 'File type' },
    ...[...$('#formatSelect').options].map(option => new Option(option.text, option.value)));
  return [format, make('button', { type: 'button', className: 'btn export', textContent: 'Export', onclick: () => onExport(format.value) })];
}

// ============ 9. AVAILABILITY HEATMAP ============
// db.availability looks like { '2026-12-23': { personKey: true or false } }
const answerOf = (date, personKey) => db.availability[date]?.[personKey];
const activeMembers = () => db.members.filter(p => p.active);

function setAnswer(date, personKey, value) {
  const day = db.availability[date] ??= {};
  if (day[personKey] === value) delete day[personKey];    // press again to clear
  else day[personKey] = value;
  save();
  renderAvailability();
}

function renderAvailability() {
  const members = activeMembers();
  const year = shownMonth.getFullYear();
  const month = shownMonth.getMonth();
  if (!pickedDay) pickedDay = dateKey();
  $('#monthName').textContent = shownMonth.toLocaleDateString('en', { month: 'long', year: 'numeric' });

  const cells = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(name =>
    Object.assign(document.createElement('span'), { className: 'weekday', textContent: name }));
  for (let i = 0; i < shownMonth.getDay(); i++) cells.push(document.createElement('span'));

  const lastDay = new Date(year, month + 1, 0).getDate();
  for (let n = 1; n <= lastDay; n++) {
    const date = dateKey(new Date(year, month, n));
    const free = members.filter(p => answerOf(date, p.key) === true);
    const busy = members.filter(p => answerOf(date, p.key) === false).length;
    const cell = document.createElement('button');
    cell.className = ['day', date === pickedDay && 'picked', date === dateKey() && 'today',
      members.length && free.length === members.length && 'all-free'].filter(Boolean).join(' ');
    const text = (value) => Object.assign(document.createElement('span'), { textContent: value });
    // Pressing an event or task opens it, ready to edit or delete.
    const itemText = (type, item) => {
      const color = item.color || DEFAULT_COLORS[type];
      const chip = Object.assign(text(item.title), { className: `item ${type}`, onclick: (e) => {
      e.stopPropagation();
      pickedDay = date;
      renderAvailability();
      $('#scheduleDialog').showModal();
      editSchedule(type, item);
    } });
      chip.style.background = `${color}1f`;      // "1f" makes a very light tint of the color
      chip.style.borderLeftColor = color;
      return chip;
    };
    cell.append(make('span', { className: 'day-num', textContent: n }),
      ...db.activities.filter(a => a.date === date).map(a => itemText('event', a)),
      ...db.tasks.filter(t => t.date === date).map(t => itemText('task', t)),
      ...(free.length || busy ? [dayAvailability(free, busy, members.length)] : []));
    cell.onclick = () => { pickedDay = date; renderAvailability(); };
    cells.push(cell);
  }
  $('#calendar').replaceChildren(...cells);
  renderDay(members);
  renderSchedule(members);
}

// The bottom of a calendar day: faces of who is free, a count, and a green/red bar.
function dayAvailability(free, busy, total) {
  const faces = free.slice(0, 3).map(p => { const face = avatar(p); face.title = p.name; return face; });
  if (free.length > 3) faces.push(make('span', { className: 'avatar', textContent: `+${free.length - 3}` }));
  const part = (className, count) => {
    const piece = make('i', { className });
    piece.style.width = `${count / total * 100}%`;
    return piece;
  };
  return make('span', { className: 'day-status' },
    make('span', { className: 'day-people' },
      make('span', { className: 'faces' }, ...faces),
      make('span', { className: 'day-count', textContent: free.length === total ? 'All free' : `${free.length}/${total} free` })),
    make('span', { className: 'day-bar' }, part('yes', free.length), part('no', busy)));
}

function renderDay(members) {
  $('#dayTitle').textContent = showDay(pickedDay);
  const count = (value) => members.filter(p => answerOf(pickedDay, p.key) === value).length;
  $('#daySummary').replaceChildren(...[['yes', 'Available', true], ['no', 'Not available', false], ['none', 'No answer', undefined]]
    .map(([className, label, value]) => make('span', { className: `pill ${className}`, textContent: `${label}: ${count(value)}` })));
  const order = (p) => ({ true: 0, undefined: 1, false: 2 })[answerOf(pickedDay, p.key)];
  fillTable('#dayRows', [...members].sort((a, b) => order(a) - order(b)).map(p => {
    const answer = answerOf(pickedDay, p.key);
    const buttons = isAdmin() ? [['Available', true], ['Not available', false]].map(([label, value]) => {
      const button = actionButton(label, () => setAnswer(pickedDay, p.key, value));
      if (answer === value) button.classList.add(value ? 'picked-yes' : 'picked-no');
      return button;
    }) : [];
    return [p.name, answer === true ? 'Available' : answer === false ? 'Not available' : 'No answer', buttons, telegramButton(p)];
  }), 4);
}

function changeMonth(step) {
  shownMonth = new Date(shownMonth.getFullYear(), shownMonth.getMonth() + step, 1);
  pickedDay = dateKey(shownMonth);
  renderAvailability();
}
$('#prevMonth').onclick = () => changeMonth(-1);
$('#nextMonth').onclick = () => changeMonth(1);

// ============ 10. SCHEDULE ============
// Events are activities (so attendance can be taken). Tasks can be assigned to a member.
function renderSchedule(members) {
  const select = $('#scheduleForm').elements.person;
  const chosen = select.value;
  // Each name shows the answer for the picked day, to help choose who to assign.
  select.replaceChildren(new Option('Whole team', ''), ...members.map(p => {
    const answer = answerOf(pickedDay, p.key);
    return new Option(`${p.name}${answer === true ? ' (available)' : answer === false ? ' (not available)' : ''}`, p.key);
  }));
  select.value = members.some(p => p.key === chosen) ? chosen : '';

  const events = db.activities.filter(a => a.date === pickedDay).map(a => ['Event', a.title, time12(a.late), 'Whole team', isAdmin() ? [
    actionButton('Attendance', () => { $('#scheduleDialog').close(); openActivity(a.id, 'attendance'); }),
    actionButton('Edit', () => editSchedule('event', a)),
    actionButton('Delete', () => deleteActivity(a)),
  ] : []]);
  const tasks = db.tasks.filter(t => t.date === pickedDay).map(t => [t.done ? 'Task (done)' : 'Task', t.title, time12(t.time),
    db.members.find(p => p.key === t.personKey)?.name ?? 'Whole team', isAdmin() ? [
      actionButton(t.done ? 'Undo' : 'Done', () => { t.done = !t.done; save(); render(); }),
      actionButton('Edit', () => editSchedule('task', t)),
      actionButton('Delete', () => {
        if (!confirm(`Delete ${t.title}?`)) return;
        db.tasks = db.tasks.filter(x => x.id !== t.id);
        save();
        render();
      }),
    ] : []]);
  const items = [...events, ...tasks].sort((a, b) => a[2].localeCompare(b[2]));
  $('#scheduleTitle').textContent = `Create schedule - ${showDay(pickedDay)}`;
  fillTable('#scheduleRows', items, 5);
  $('#scheduleRows').closest('table').hidden = items.length === 0;
}

const DEFAULT_COLORS = { event: '#067647', task: '#b54708' };
// White text on dark colors, black text on light ones.
function textColorFor(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 > 150 ? '#000' : '#fff';
}

// Clears the form. With no item being edited it adds a new one on the picked day.
function resetScheduleForm() {
  const form = $('#scheduleForm');
  editingId = '';
  form.reset();
  form.elements.type.disabled = false;
  form.elements.type.onchange({ target: form.elements.type });
  form.elements.date.value = pickedDay;
  setTime(form.elements.time, '');
  form.elements.color.value = DEFAULT_COLORS.event;
  markSwatch();
  $('#scheduleSave').textContent = 'Add';
}

function editSchedule(type, item) {
  resetScheduleForm();
  const form = $('#scheduleForm').elements;
  editingId = item.id;
  form.type.value = type;
  form.type.onchange({ target: form.type });
  form.title.value = item.title;
  form.date.value = item.date;
  setTime(form.time, type === 'event' ? item.late : item.time);
  if (type === 'task') form.person.value = item.personKey;
  form.color.value = item.color || DEFAULT_COLORS[type];
  markSwatch();
  $('#scheduleSave').textContent = 'Save';
}

$('#openSchedule').onclick = () => { resetScheduleForm(); $('#scheduleDialog').showModal(); };
$('#closeSchedule').onclick = () => $('#scheduleDialog').close();

$('#scheduleForm').elements.type.onchange = (event) => {
  const task = event.target.value === 'task';
  const form = event.target.form.elements;
  form.person.hidden = !task;
  if (!editingId) form.color.value = DEFAULT_COLORS[event.target.value];
  markSwatch();
};

$('#scheduleForm').onsubmit = (event) => {
  event.preventDefault();
  if (!isAdmin()) return;
  const elements = event.target.elements;
  const type = elements.type.value;
  const title = elements.title.value.trim();
  const date = elements.date.value;
  const time = elements.time.value;
  if (!title) return toast('Title is required');
  if (type === 'event' && !time) return toast('Set a time: later time-ins count as late');
  // Changing Event <-> Task moves the item from one list to the other.
  const oldEvent = type === 'task' && db.activities.find(x => x.id === editingId);
  const oldTask = type === 'event' && db.tasks.find(x => x.id === editingId);
  if (oldEvent) {
    const hasData = db.records.some(r => r.activityId === editingId) || db.duties[editingId]?.length;
    if (hasData && !confirm(`Change ${oldEvent.title} to a task? Its attendance records and assigned duties will be deleted.`)) return;
    db.activities = db.activities.filter(x => x !== oldEvent);
    db.records = db.records.filter(r => r.activityId !== editingId);
    delete db.duties[editingId];
    if (activityId === editingId) activityId = '';
  }
  if (oldTask) db.tasks = db.tasks.filter(x => x !== oldTask);
  const item = (type === 'event' ? db.activities : db.tasks).find(x => x.id === editingId) ?? { id: editingId || newId(), done: false };
  const target = type === 'event' ? db.activities : db.tasks;   // read again: the lists may have changed above
  if (!target.includes(item)) target.push(item);
  Object.assign(item, { title, date, color: elements.color.value }, type === 'event' ? { late: time } : { time, personKey: elements.person.value });
  // Keep existing time-ins in step with a changed date or start time.
  if (type === 'event') db.records.filter(r => r.activityId === item.id)
    .forEach(r => Object.assign(r, { date, late: r.manual ? r.late : r.timeIn > time }));
  const message = editingId ? 'Changes saved' : 'Added to the schedule';
  pickedDay = date;
  shownMonth = new Date(`${date.slice(0, 7)}-01T00:00`);
  save();
  render();
  $('#scheduleDialog').close();
  toast(message);
};

// ============ 11. SCROLL TIME PICKER ============
const WHEEL_ITEM = 30;        // height of one row, same as in the CSS
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
let onTimeSet = null;         // what to do with the time once "Set" is pressed

// Shows "HH:MM" (24-hour) on the button as "9:00 am".
function setTime(input, value) {
  input.value = value;
  input.nextElementSibling.textContent = value ? time12(value) : 'Set time';
}

function buildWheel(selector, labels) {
  const wheel = $(selector);
  wheel.replaceChildren(...labels.map((label, i) => {
    const row = Object.assign(document.createElement('div'), { textContent: label });
    row.onclick = () => wheel.scrollTo({ top: i * WHEEL_ITEM, behavior: 'smooth' });
    return row;
  }));
  // Arrow keys move one row.
  wheel.onkeydown = (e) => {
    const step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    wheel.scrollBy({ top: step * WHEEL_ITEM });
  };
}
buildWheel('#hourWheel', range(1, 12));
buildWheel('#minuteWheel', range(0, 59).map(pad));
buildWheel('#periodWheel', ['am', 'pm']);
const wheelIndex = (selector) => Math.round($(selector).scrollTop / WHEEL_ITEM);

// Opens the picker on a starting time ("HH:MM") and hands the chosen time to done().
function openTimePicker(value, done) {
  onTimeSet = done;
  const [h, m] = (value || '09:00').split(':').map(Number);
  $('#timeDialog').showModal();   // must be open before it can scroll
  $('#hourWheel').scrollTop = ((h % 12 || 12) - 1) * WHEEL_ITEM;
  $('#minuteWheel').scrollTop = m * WHEEL_ITEM;
  $('#periodWheel').scrollTop = (h < 12 ? 0 : 1) * WHEEL_ITEM;
}
document.querySelectorAll('[data-time]').forEach(button => button.onclick = () => {
  const input = button.previousElementSibling;
  openTimePicker(input.value, (time) => setTime(input, time));
});
$('#timeSet').onclick = () => {
  const hour = (wheelIndex('#hourWheel') + 1) % 12 + wheelIndex('#periodWheel') * 12;
  onTimeSet(`${pad(hour)}:${pad(wheelIndex('#minuteWheel'))}`);
  $('#timeDialog').close();
};
$('#timeCancel').onclick = () => $('#timeDialog').close();

// ============ 12. DUTY ASSIGNMENT ============
// db.duties looks like { activityId: [ { personKey, role } ] }
let openDutyId = '';          // the event card that is open

// Makes a small copy of a photo (cropped from the center) so it fits in browser storage.
async function shrinkPhoto(file, width = 300, height = 300) {
  const image = await createImageBitmap(file);
  const scale = Math.max(width / image.width, height / image.height);
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  canvas.getContext('2d').drawImage(image, (width - image.width * scale) / 2, (height - image.height * scale) / 2,
    image.width * scale, image.height * scale);
  return canvas.toDataURL('image/jpeg', 0.8);
}

const make = (tag, props = {}, ...children) => {
  const element = Object.assign(document.createElement(tag), props);
  element.append(...children);
  return element;
};

function avatar(person) {
  if (person.photo) return make('img', { className: 'avatar', src: person.photo, alt: '' });
  const initials = person.name.split(/\s+/).map(word => word[0]).slice(0, 2).join('').toUpperCase();
  return make('span', { className: 'avatar', textContent: initials });
}

function memberCard(activity, duty) {
  const person = db.members.find(p => p.key === duty.personKey);
  const role = isAdmin()
    ? make('input', { value: duty.role, placeholder: 'Role / duty', ariaLabel: `Duty of ${person.name}`,
        onchange: (e) => { duty.role = e.target.value.trim(); save(); toast('Duty saved'); } })
    : make('span', { textContent: duty.role || 'No duty yet' });
  const card = make('div', { className: 'member' }, avatar(person), make('b', { textContent: person.name }),
    make('small', { className: 'muted', textContent: `ID ${person.idNo}` }), role);
  if (isAdmin()) card.append(actionButton('Remove', () => {
    db.duties[activity.id] = db.duties[activity.id].filter(d => d !== duty);
    save();
    renderDuty();
  }));
  return card;
}

// File type dropdown and export button, shown at the end of an event's header.
function exportControls(activity, duties) {
  const format = make('select', { ariaLabel: 'File type' },
    new Option('PDF', 'pdf'), new Option('PNG image', 'png'), new Option('JPEG image', 'jpeg'));
  const button = actionButton('Export task assignment', async () => {
    const rows = duties.map(duty => ({ duty, person: db.members.find(p => p.key === duty.personKey) }));
    button.disabled = true;
    try { await exportSheet(activity, rows, format.value); }
    catch { toast('Export failed'); }
    button.disabled = false;
  });
  // Download icon, placed before the button's text.
  button.insertAdjacentHTML('afterbegin', '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>');
  return make('div', { className: 'row controls' }, format, button);
}

// Venue and times printed at the top of the exported sheet.
function sheetDetails(activity) {
  const field = (label, key, props) => make('label', {}, label, make('input', { ...props, value: activity[key] ?? '',
    onchange: (e) => { activity[key] = e.target.value.trim(); save(); toast('Saved'); } }));
  return make('div', { className: 'row' },
    field('Venue', 'venue', { placeholder: 'e.g. University Hall' }),
    field('Call time', 'callTime', { type: 'time' }),
    field('All-in', 'allIn', { type: 'time' }));
}

// The dropdown and button for adding a member to one event.
function addMemberRow(activity, duties) {
  // Leaves out people already added, and people marked "Not available" on that day.
  const free = activeMembers().filter(p => !duties.some(d => d.personKey === p.key) && answerOf(activity.date, p.key) !== false);
  const select = make('select', { ariaLabel: 'Member to add' }, new Option('Choose a member', ''),
    ...free.map(p => {
      return new Option(`${p.name}${answerOf(activity.date, p.key) === true ? ' (available)' : ''}`, p.key);
    }));
  const button = actionButton('Add member', () => {
    if (!select.value) return toast(free.length ? 'Choose a member first' : activeMembers().length ? 'No one else is available for this event' : 'Add members in the Masterlist tab first');
    (db.duties[activity.id] ??= []).push({ personKey: select.value, role: '' });
    save();
    renderDuty();
  });
  return make('div', { className: 'row' }, select, button);
}

// Opens the same popup the calendar uses, filled in with this event.
function openEventDetails(activity) {
  pickedDay = activity.date;
  renderAvailability();               // lists that day's schedule inside the popup
  $('#scheduleDialog').showModal();
  editSchedule('event', activity);
}

// How each "Sort by" choice compares two events.
const assignedCount = (activity) => db.duties[activity.id]?.length ?? 0;
const DUTY_SORTS = {
  newest: (a, b) => b.date.localeCompare(a.date),
  oldest: (a, b) => a.date.localeCompare(b.date),
  az: (a, b) => a.title.localeCompare(b.title, undefined, { numeric: true }),
  za: (a, b) => b.title.localeCompare(a.title, undefined, { numeric: true }),
  most: (a, b) => assignedCount(b) - assignedCount(a) || b.date.localeCompare(a.date),
  fewest: (a, b) => assignedCount(a) - assignedCount(b) || b.date.localeCompare(a.date),
};

// The events to list, after the search box, "Show" and "Sort by".
function filteredEvents() {
  const term = dutyFilters.term();
  const show = dutyFilters.show();
  const today = dateKey();
  return db.activities
    .filter(a => a.title.toLowerCase().includes(term))
    .filter(a => show === 'all' || (show === 'upcoming' ? a.date >= today : a.date < today))
    .sort(DUTY_SORTS[dutyFilters.sort()]);
}

function renderDuty() {
  const events = filteredEvents();
  const cards = events.map(activity => {
    const duties = db.duties[activity.id] ?? [];
    const open = activity.id === openDutyId;
    const head = make('button', { className: 'event-head', ariaExpanded: String(open),
      onclick: () => { openDutyId = open ? '' : activity.id; renderDuty(); } },
      make('b', { textContent: activity.title }),
      make('span', { className: 'tags' },
        make('span', { className: 'tag date', textContent: showDay(activity.date) }),
        make('span', { className: `tag ${duties.length ? 'filled' : 'empty'}`, textContent: `${duties.length} assigned` })));
    const top = make('div', { className: 'event-top' }, head);
    if (isAdmin()) top.append(make('button', { type: 'button', className: 'btn edit-event', textContent: 'Edit details',
      onclick: () => openEventDetails(activity) }));
    if (duties.length) top.append(exportControls(activity, duties));
    const card = make('div', { className: 'card event-card' }, top);
    card.style.borderLeft = `6px solid ${activity.color || DEFAULT_COLORS.event}`;
    if (open) {
      if (isAdmin()) card.append(make('div', { className: 'row controls setup-row' }, sheetDetails(activity), addMemberRow(activity, duties)));
      card.append(make('div', { className: 'members' }, ...duties.map(d => memberCard(activity, d))));
    }
    return card;
  });
  $('#dutyList').replaceChildren(...(cards.length ? cards
    : [make('p', { className: 'muted', textContent: db.activities.length ? 'No events match these filters.' : 'No events yet. Create one in Schedule.' })]));
}

// ============ 13. TASKS ============
// One card per active member, with buttons to assign and to view their tasks.
let viewedKey = '';            // whose tasks are open in the popup
const tasksOf = (key) => db.tasks.filter(t => t.personKey === key).sort((a, b) => a.date.localeCompare(b.date));
const priorityTag = (priority) => make('span', { className: `priority ${priority.toLowerCase()}`, textContent: priority });

function taskCard(p) {
  const button = (text, onclick) => make('button', { type: 'button', className: 'btn wide', textContent: text, onclick });
  const buttons = [button('View task', () => { viewedKey = p.key; renderTaskList(); $('#viewTaskDialog').showModal(); })];
  if (isAdmin()) buttons.unshift(button('Assign task', () => openTaskDialog(p)));
  return personCard(p, buttons);
}

function renderTaskList() {
  const person = db.members.find(p => p.key === viewedKey);
  if (!person) return;
  $('#viewTaskTitle').textContent = `Tasks - ${person.name}`;
  fillTable('#viewTaskRows', tasksOf(person.key).map(t => [
    t.title,
    `${showDate(t.date)}${t.time ? ` ${time12(t.time)}` : ''}`,
    t.priority ? priorityTag(t.priority) : '—',
    make('div', { className: 'task-note', textContent: t.description || '—' }),
    isAdmin() ? [
      actionButton('Edit', () => openTaskDialog(person, t)),
      actionButton('Delete', () => {
        if (!confirm(`Delete ${t.title}?`)) return;
        db.tasks = db.tasks.filter(x => x.id !== t.id);
        save();
        render();
      }),
      actionButton(t.done ? 'Undo' : 'Done', () => { t.done = !t.done; save(); render(); }),
    ] : [],
  ]), 5);
}

const TASKS_PER_PAGE = 16;     // 4 columns x 4 rows
let taskPage = 0;              // the first page is 0

function renderTasks() {
  const members = activeMembers();
  const pages = Math.max(1, Math.ceil(members.length / TASKS_PER_PAGE));
  taskPage = Math.min(taskPage, pages - 1);
  const start = taskPage * TASKS_PER_PAGE;
  $('#taskCards').replaceChildren(...(members.length ? members.slice(start, start + TASKS_PER_PAGE).map(taskCard)
    : [make('p', { className: 'muted', textContent: 'Add members in the Masterlist tab first.' })]));
  $('#taskPager').hidden = pages === 1;      // page buttons only when there are more than 16
  $('#taskPageLabel').textContent = `Page ${taskPage + 1} of ${pages}`;
  $('#prevTasks').disabled = taskPage === 0;
  $('#nextTasks').disabled = taskPage === pages - 1;
  renderTaskList();
}
$('#prevTasks').onclick = () => { taskPage--; renderTasks(); };
$('#nextTasks').onclick = () => { taskPage++; renderTasks(); };

// With a task it edits that task; without one it assigns a new task.
function openTaskDialog(person, task) {
  const form = $('#taskForm');
  form.reset();
  form.elements.person.value = person.key;
  form.elements.id.value = task?.id ?? '';
  form.elements.date.value = task?.date ?? dateKey();
  if (task) {
    form.elements.title.value = task.title;
    form.elements.priority.value = task.priority || 'Medium';
    form.elements.description.value = task.description ?? '';
  }
  $('#taskTitle').textContent = `${task ? 'Edit' : 'Assign'} task - ${person.name}`;
  $('#taskSave').textContent = task ? 'Save' : 'Assign';
  $('#taskDialog').showModal();
}
$('#closeTask').onclick = () => $('#taskDialog').close();

$('#taskForm').onsubmit = (event) => {
  event.preventDefault();
  if (!isAdmin()) return;
  const { person, id, title, date, priority, description } = Object.fromEntries(new FormData(event.target));
  if (!title.trim()) return toast('Task is required');
  if (!description.trim()) return toast('Description is required');
  const fields = { title: title.trim(), description: description.trim(), date, priority };
  const existing = db.tasks.find(t => t.id === id);
  if (existing) Object.assign(existing, fields);
  else db.tasks.push({ id: newId(), ...fields, time: '', personKey: person, done: false });
  save();
  render();
  $('#taskDialog').close();
  toast(existing ? 'Task saved' : 'Task assigned');
};

// ============ 14. EQUIPMENTS ============
// db.equipment looks like [ { id, name, description, quantity, photo } ]
function equipmentCard(item) {
  const picture = item.photo
    ? make('img', { className: 'equipment-photo', src: item.photo, alt: item.name })
    : make('div', { className: 'equipment-photo', textContent: 'No picture' });
  const card = make('div', { className: 'pcard equipment-card' }, picture,
    make('b', { className: 'pcard-name', textContent: item.name }),
    make('small', { className: 'muted description', textContent: item.description }),
    make('span', { className: `tag quantity ${Number(item.quantity) > 0 ? 'filled' : 'out'}`, textContent: `Quantity: ${item.quantity}` }));
  if (isAdmin()) card.append(make('div', { className: 'pcard-actions' },
    make('button', { type: 'button', className: 'btn wide', textContent: 'Edit', onclick: () => openEquipmentDialog(item) }),
    make('button', { type: 'button', className: 'btn wide', textContent: 'Delete', onclick: () => {
      if (!confirm(`Delete ${item.name}?`)) return;
      db.equipment = db.equipment.filter(x => x.id !== item.id);
      save();
      renderEquipment();
    } })));
  return card;
}

function renderEquipment() {
  const items = filterEquipment([...db.equipment]);
  $('#equipmentCards').replaceChildren(...(items.length ? items.map(equipmentCard)
    : [make('p', { className: 'muted', textContent: db.equipment.length ? 'No equipment matches these filters.' : 'No equipment yet' })]));
}

let equipmentPhoto = '';       // the picture currently shown in the popup

function showEquipmentPhoto(source = '') {
  equipmentPhoto = source;
  const image = $('#equipmentPreview');
  image.hidden = !source;
  if (source) image.src = source;
  $('#equipmentHint').textContent = source ? 'Change picture' : 'Add picture';
}

// With an item it edits it; without one it adds new equipment.
function openEquipmentDialog(item) {
  const form = $('#equipmentForm');
  form.reset();
  ['id', 'name', 'quantity', 'description'].forEach(f => form.elements[f].value = item?.[f] ?? '');
  $('#equipmentTitle').textContent = item ? 'Edit equipment' : 'Add equipment';
  showEquipmentPhoto(item?.photo);
  $('#equipmentDialog').showModal();
}
$('#addEquipment').onclick = () => openEquipmentDialog();

$('#equipmentForm').elements.photo.onchange = async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try { showEquipmentPhoto(await shrinkPhoto(file, 400, 300)); }
  catch { event.target.value = ''; toast('That file is not a readable picture'); }
};

$('#equipmentForm').onsubmit = (event) => {
  event.preventDefault();
  if (!isAdmin()) return;
  const { id, name, quantity, description } = Object.fromEntries(new FormData(event.target));
  const fields = { name: name.trim(), description: description.trim(), quantity: Number(quantity), photo: equipmentPhoto };
  if (!fields.name || !fields.description) return toast('Please fill in every field');
  const before = db.equipment;
  db.equipment = id ? before.map(x => x.id === id ? { ...x, ...fields } : x) : [...before, { id: newId(), ...fields }];
  try { save(); }
  catch { db.equipment = before; return toast('Browser storage is full. Use fewer pictures.'); }
  $('#equipmentDialog').close();
  renderEquipment();
  toast('Saved');
};

// ============ CLOSE POPUPS BY PRESSING OUTSIDE ============
const isOutside = (dialog, e) => {
  const box = dialog.getBoundingClientRect();
  return e.target === dialog && (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom);
};
document.querySelectorAll('dialog').forEach(dialog => {
  let pressedOutside = false;      // so dragging from inside to outside does not close it
  dialog.addEventListener('mousedown', (e) => { pressedOutside = isOutside(dialog, e); });
  dialog.addEventListener('click', (e) => { if (pressedOutside && isOutside(dialog, e)) dialog.close(); });
});

// ============ START ============
// Round color choices in the schedule popup. The last circle opens the full color picker.
const SWATCHES = [['Green', '#067647'], ['Orange', '#b54708'], ['Blue', '#1570ef'], ['Red', '#b42318'], ['Purple', '#6941c6'], ['Navy', '#24324f']];
$('#swatchList').replaceChildren(...SWATCHES.map(([name, color]) => {
  const dot = make('button', { type: 'button', className: 'swatch', title: name, ariaLabel: name, value: color,
    onclick: () => { $('#scheduleForm').elements.color.value = color; markSwatch(); } });
  dot.style.background = color;
  return dot;
}));

// Puts the check mark on the chosen color.
function markSwatch() {
  const color = $('#scheduleForm').elements.color.value;
  for (const dot of $('#swatchList').children) dot.classList.toggle('chosen', dot.value === color);
  const custom = $('.swatch.custom');
  const other = !SWATCHES.some(([, c]) => c === color);
  custom.classList.toggle('chosen', other);
  custom.style.background = other ? color : '';
}
$('#scheduleForm').elements.color.oninput = markSwatch;

// ============ SEARCH, SHOW AND SORT BARS ============
// One icon per sort choice. The words appear when you hover over an icon.
const calendarPath = '<path d="M3 6h11v14H3zM3 10h11M6 4v4M11 4v4"/>';
const clockPath = '<circle cx="9" cy="12" r="7"/><path d="M9 8v4l3 2"/>';
const arrowDown = '<path d="M19.5 4v16M17 17l2.5 3 2.5-3"/>';
const arrowUp = '<path d="M19.5 20V4M17 7l2.5-3 2.5 3"/>';
const letters = (top, bottom) => `<text x="3" y="10">${top}</text><text x="3" y="22">${bottom}</text>` + arrowDown;
const SORT_ICONS = {
  az: letters('A', 'Z'),
  za: letters('Z', 'A'),
  newest: calendarPath + arrowDown,
  oldest: calendarPath + arrowUp,
  early: clockPath + arrowUp,
  latest: clockPath + arrowDown,
  id: '<path d="M10 4 8 20M17 4l-2 16M5 9h15M4 15h15"/>',
  most: '<path d="M4 6h16M4 12h10M4 18h5"/>',
  fewest: '<path d="M4 6h5M4 12h10M4 18h16"/>',
  present: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  late: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',
  absent: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6M15 9l-6 6"/>',
  default: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
};

// Builds one row above "before": start items, search, show, sort icons, end items.
// "sortBeside" (optional) moves the sort icons to the right end of that line of text, just above the table.
function filterBar(before, { start = [], search, show, sort, end = [], sortBeside }, onChange) {
  const oldRows = [...start, ...end].map(el => el.parentElement).filter(Boolean);   // new buttons have no row yet
  const bar = make('div', { className: 'row filters no-print' }, ...start);

  let searchBox;
  if (search) bar.append(searchBox = make('input', { type: 'search', placeholder: search, ariaLabel: search, oninput: onChange }));
  const showSelect = make('select', { ariaLabel: 'Show', onchange: onChange }, ...show.map(([value, text]) => new Option(text, value)));

  let sortBy = sort[0][0];
  const sortBar = make('div', { className: 'sort-bar' }, make('span', { className: 'sort-label', textContent: 'Sort by' }));
  for (const [value, text] of sort) {
    const button = make('button', { type: 'button', className: 'sort-icon', ariaLabel: text, ariaPressed: String(value === sortBy) });
    button.dataset.tip = text;
    button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${SORT_ICONS[value]}</svg>`;   // our own fixed icons
    button.onclick = () => {
      sortBy = value;
      for (const other of sortBar.querySelectorAll('button')) other.ariaPressed = String(other === button);
      onChange();
    };
    sortBar.append(button);
  }

  // Every page has the same layout: controls row, then "Sort by" line, then the content.
  const line = make('div', { className: 'table-line' });
  const target = sortBeside ? sortBeside.parentElement : before.parentElement;
  (sortBeside || before).before(line);
  sortBar.classList.add('no-print');
  if (sortBeside) line.append(sortBeside);
  line.append(sortBar);
  end[0]?.classList.add('push');          // keeps the end buttons on the right
  bar.append(showSelect, ...end);
  line.before(bar);                       // the controls row goes above the text line
  oldRows.forEach(row => { if (row.matches('.row') && !row.children.length) row.remove(); });
  return {
    term: () => searchBox?.value.trim().toLowerCase() ?? '',
    show: () => showSelect.value,
    sort: () => sortBy,
  };
}

const byText = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true });
const DATE_SHOW = [['all', 'All events'], ['upcoming', 'Upcoming'], ['past', 'Past']];
const NAME_SORT = [['az', 'Name (A to Z)'], ['za', 'Name (Z to A)']];

const activityFilters = filterBar($('#activityRows').closest('.card'), {
  search: 'Search activity name', show: DATE_SHOW, end: [$('#addActivity')],
  sort: [['newest', 'Newest first'], ['oldest', 'Oldest first'], ...NAME_SORT],
}, () => renderActivities());

const attendanceFilters = filterBar($('#counts'), {
  start: [$('#activitySelect'), $('.search-suggest')], sortBeside: $('#counts'),
  end: [...exportButtons(format => { const sheet = attendanceTable(); exportTable(format, `attendance-${showDate(sheet.date)}`, sheet); }), $('#manualAdd')],
  show: [['all', 'All statuses'], ['present', 'Present'], ['ontime', 'On time'], ['late', 'Late'], ['absent', 'Absent']],
  sort: [['default', 'Default order'], ...NAME_SORT, ['newest', 'Newest date'], ['oldest', 'Oldest date'], ['early', 'Earliest time'], ['latest', 'Latest time']],
}, () => renderAttendance());

const memberFilters = filterBar($('#membersTable'), {
  search: 'Search name, ID, email or duty',
  end: [...exportButtons(format => exportTable(format, `masterlist-${showDate(dateKey())}`, membersTable())), $('#addPerson')],
  show: [['all', 'All members'], ['active', 'Active'], ['inactive', 'Inactive']],
  sort: [...NAME_SORT, ['id', 'School ID'], ['newest', 'Newest added'], ['oldest', 'Oldest added']],
}, () => renderMembers());

const equipmentFilters = filterBar($('#equipmentCards'), {
  search: 'Search equipment', end: [$('#addEquipment')],
  show: [['all', 'All equipment'], ['in', 'In stock'], ['out', 'Out of stock']],
  sort: [...NAME_SORT, ['most', 'Most quantity'], ['fewest', 'Fewest quantity'], ['newest', 'Newest added'], ['oldest', 'Oldest added']],
}, () => renderEquipment());

const reportFilters = filterBar($('#reportTitle'), {
  search: 'Search name or ID', sortBeside: $('#reportTitle'), start: [$('#reportSelect')], end: [$('#formatSelect'), $('#exportBtn')],
  show: [['all', 'Everyone'], ['present', 'Has present'], ['late', 'Has late'], ['absent', 'Has absent']],
  sort: [...NAME_SORT, ['id', 'School ID'], ['present', 'Most present'], ['late', 'Most late'], ['absent', 'Most absent']],
}, () => renderReport());

const dutyFilters = filterBar($('#dutyList'), {
  search: 'Search event name', show: DATE_SHOW,
  sort: [['newest', 'Newest first'], ['oldest', 'Oldest first'], ...NAME_SORT, ['most', 'Most assigned'], ['fewest', 'Fewest assigned']],
}, () => renderDuty());

// Each function takes the full list and returns what should be on screen.
function filterActivities(list) {
  const term = activityFilters.term(), show = activityFilters.show(), today = dateKey();
  return list.filter(a => a.title.toLowerCase().includes(term))
    .filter(a => show === 'all' || (show === 'upcoming' ? a.date >= today : a.date < today))
    .sort({
      newest: (a, b) => b.date.localeCompare(a.date),
      oldest: (a, b) => a.date.localeCompare(b.date),
      az: (a, b) => byText(a.title, b.title),
      za: (a, b) => byText(b.title, a.title),
    }[activityFilters.sort()]);
}

function filterAttendance(rows) {
  const show = attendanceFilters.show(), sort = attendanceFilters.sort();
  const kept = rows.filter(({ rec, activity }) => {
    if (show === 'all') return true;
    if (show === 'present') return Boolean(rec);
    return statusOf(rec, activity) === { ontime: 'On time', late: 'Late', absent: 'Absent' }[show];
  });
  const time = (row, empty) => row.rec?.timeIn || empty;     // people with no time go last
  const compare = {
    az: (a, b) => byText(a.person.name, b.person.name),
    za: (a, b) => byText(b.person.name, a.person.name),
    newest: (a, b) => b.activity.date.localeCompare(a.activity.date),
    oldest: (a, b) => a.activity.date.localeCompare(b.activity.date),
    early: (a, b) => time(a, '99').localeCompare(time(b, '99')),
    latest: (a, b) => time(b, '').localeCompare(time(a, '')),
  }[sort];
  return compare ? kept.sort(compare) : kept;
}

function filterMembers(list) {
  const term = memberFilters.term(), show = memberFilters.show(), sort = memberFilters.sort();
  const kept = list.filter(p => `${p.name} ${p.idNo} ${p.email ?? ''} ${p.duty ?? ''} ${p.telegram ?? ''}`.toLowerCase().includes(term))
    .filter(p => show === 'all' || p.active === (show === 'active'));
  if (sort === 'oldest') return kept;
  if (sort === 'newest') return kept.reverse();
  return kept.sort({
    az: (a, b) => byText(a.name, b.name),
    za: (a, b) => byText(b.name, a.name),
    id: (a, b) => byText(a.idNo, b.idNo),
  }[sort]);
}

function filterEquipment(list) {
  const term = equipmentFilters.term(), show = equipmentFilters.show(), sort = equipmentFilters.sort();
  const kept = list.filter(x => `${x.name} ${x.description}`.toLowerCase().includes(term))
    .filter(x => show === 'all' || (Number(x.quantity) > 0) === (show === 'in'));
  if (sort === 'oldest') return kept;
  if (sort === 'newest') return kept.reverse();
  return kept.sort({
    az: (a, b) => byText(a.name, b.name),
    za: (a, b) => byText(b.name, a.name),
    most: (a, b) => b.quantity - a.quantity,
    fewest: (a, b) => a.quantity - b.quantity,
  }[sort]);
}

// Used by the screen and by every export, so a file matches what you see.
function filterReport(data) {
  const term = reportFilters.term(), show = reportFilters.show(), sort = reportFilters.sort();
  const name = (a, b) => byText(a.person.name, b.person.name);
  return data.filter(row => matchesSearch(row.person, term))
    .filter(row => show === 'all' || row[show] > 0)
    .sort({
      az: name,
      za: (a, b) => name(b, a),
      id: (a, b) => byText(a.person.idNo, b.person.idNo),
      present: (a, b) => b.present - a.present || name(a, b),
      late: (a, b) => b.late - a.late || name(a, b),
      absent: (a, b) => b.absent - a.absent || name(a, b),
    }[sort]);
}

// Start: stay logged in after a page refresh.
showLogin();
if (!supa) toast('Could not load the database library. Check your internet, then refresh.');
else attempt(async () => {
  const { data } = await supa.auth.getSession();
  if (data.session) await openApp(data.session.user);
});