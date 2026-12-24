// ============ DATABASE (Supabase) ============
// The rest of the app keeps working with the "db" object. This file does two jobs:
//   load()  reads every table and builds that object
//   save()  compares the object with what the database has, and sends only the differences

const supa = window.supabase?.createClient(SUPABASE_URL, SUPABASE_KEY);   // empty if the library did not download

const Cloud = (() => {
  const time = (value) => value ? value.slice(0, 5) : '';   // "18:54:00" -> "18:54"

  // Parents come before children. "keys" are the columns that identify one row.
  const TABLES = [
    { name: 'members', keys: ['id'], order: ['created_at', 'id'] },
    { name: 'activities', keys: ['id'], order: ['created_at', 'id'] },
    { name: 'equipment', keys: ['id'], order: ['created_at', 'id'] },
    { name: 'attendance', keys: ['activity_id', 'member_id'], order: ['created_at', 'activity_id', 'member_id'] },
    { name: 'availability', keys: ['date', 'member_id'], order: ['date', 'member_id'] },
    { name: 'duties', keys: ['activity_id', 'member_id'], order: ['created_at', 'activity_id', 'member_id'] },
    { name: 'tasks', keys: ['id'], order: ['created_at', 'id'] },
  ];

  // App object -> database rows
  function toRows(db) {
    const members = new Set(db.members.map(p => p.key));
    const activities = new Set(db.activities.map(a => a.id));
    const linked = (activityId, memberId) => activities.has(activityId) && members.has(memberId);
    return {
      members: db.members.map(p => ({
        id: p.key, school_id: p.idNo, email: p.email, first_name: p.firstName, last_name: p.lastName,
        duty: p.duty ?? '', telegram: p.telegram ?? '', photo: p.photo ?? null, active: p.active !== false })),
      activities: db.activities.map(a => ({ id: a.id, title: a.title, date: a.date, late_after: a.late, color: a.color ?? null })),
      equipment: db.equipment.map(e => ({
        id: e.id, name: e.name, description: e.description ?? '', quantity: e.quantity, photo: e.photo || null })),
      attendance: db.records.filter(r => linked(r.activityId, r.personKey)).map(r => ({
        activity_id: r.activityId, member_id: r.personKey, time_in: r.timeIn, is_late: !!r.late, is_manual: !!r.manual })),
      availability: Object.entries(db.availability).flatMap(([date, day]) =>
        Object.entries(day).filter(([id]) => members.has(id)).map(([id, available]) => ({ date, member_id: id, available }))),
      duties: Object.entries(db.duties).flatMap(([activityId, list]) =>
        list.filter(d => linked(activityId, d.personKey)).map(d => ({ activity_id: activityId, member_id: d.personKey, role: d.role ?? '' }))),
      tasks: db.tasks.map(t => ({
        id: t.id, title: t.title, description: t.description ?? '', date: t.date, time: t.time || null,
        priority: t.priority || 'Medium', member_id: t.personKey || null, color: t.color ?? null, done: !!t.done })),
    };
  }

  // Database rows -> app object
  function fromRows(rows) {
    const dates = Object.fromEntries(rows.activities.map(a => [a.id, a.date]));
    const availability = {};
    rows.availability.forEach(r => { (availability[r.date] ??= {})[r.member_id] = r.available; });
    const duties = {};
    rows.duties.forEach(r => { (duties[r.activity_id] ??= []).push({ personKey: r.member_id, role: r.role }); });
    return {
      members: rows.members.map(m => ({
        key: m.id, idNo: m.school_id, email: m.email, firstName: m.first_name, lastName: m.last_name,
        name: `${m.first_name} ${m.last_name}`.trim(), duty: m.duty, telegram: m.telegram,
        photo: m.photo ?? undefined, active: m.active })),
      activities: rows.activities.map(a => ({ id: a.id, title: a.title, date: a.date, late: time(a.late_after), color: a.color ?? undefined })),
      equipment: rows.equipment.map(e => ({ id: e.id, name: e.name, description: e.description, quantity: e.quantity, photo: e.photo ?? '' })),
      records: rows.attendance.map(r => ({
        personKey: r.member_id, activityId: r.activity_id, date: dates[r.activity_id], stamp: Date.parse(r.created_at),
        timeIn: time(r.time_in), late: r.is_late, manual: r.is_manual })),
      availability,
      duties,
      tasks: rows.tasks.map(t => ({
        id: t.id, title: t.title, description: t.description, date: t.date, time: time(t.time), priority: t.priority,
        personKey: t.member_id ?? '', color: t.color ?? undefined, done: t.done })),
    };
  }

  // { table: Map(row key -> row as text) } so two versions are easy to compare
  const index = (rows) => Object.fromEntries(TABLES.map(t =>
    [t.name, new Map(rows[t.name].map(row => [t.keys.map(k => row[k]).join('|'), JSON.stringify(row)]))]));

  let known = null;        // what the database has, as far as this browser knows
  let queue = Promise.resolve();
  let pending = 0;         // saves still being sent
  let version = 0;         // goes up on every save, so an older download is thrown away

  async function readAll(table) {
    const all = [];
    for (let from = 0; ; from += 1000) {                 // Supabase sends at most 1000 rows at a time
      let query = supa.from(table.name).select('*');
      for (const column of table.order) query = query.order(column);
      const { data, error } = await query.range(from, from + 999);
      if (error) throw error;
      all.push(...data);
      if (data.length < 1000) return all;
    }
  }

  // Returns the app object, or null if something was saved while downloading.
  async function load() {
    const started = version;
    const lists = await Promise.all(TABLES.map(readAll));
    if (started !== version) return null;
    const data = fromRows(Object.fromEntries(TABLES.map((t, i) => [t.name, lists[i]])));
    known = index(toRows(data));
    return data;
  }

  async function send(wanted) {
    const next = index(wanted);
    for (const table of [...TABLES].reverse()) {          // delete children first
      for (const [key, text] of known[table.name]) {
        if (next[table.name].has(key)) continue;
        const row = JSON.parse(text);
        const match = Object.fromEntries(table.keys.map(k => [k, row[k]]));
        const { error } = await supa.from(table.name).delete().match(match);
        if (error) throw error;
        known[table.name].delete(key);
      }
    }
    for (const table of TABLES) {                         // then add and change, parents first
      const changed = [...next[table.name]].filter(([key, text]) => known[table.name].get(key) !== text);
      if (!changed.length) continue;
      const { error } = await supa.from(table.name)
        .upsert(changed.map(([, text]) => JSON.parse(text)), { onConflict: table.keys.join(',') });
      if (error) throw error;
      changed.forEach(([key, text]) => known[table.name].set(key, text));
    }
  }

  // Saves are sent one after another, in the order they happened.
  function save(db, onError) {
    if (!known) return;                                   // nothing was loaded, so nothing may be written
    const wanted = structuredClone(toRows(db));
    version++;
    pending++;
    queue = queue.then(() => send(wanted)).catch(onError).finally(() => pending--);
  }

  return { load, save, busy: () => pending > 0, forget: () => { known = null; } };
})();
