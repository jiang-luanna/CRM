// ─── Data ───────────────────────────────────────────────────────────────────

const COLORS = ['green','amber','coral','blue','pink','purple'];
const GROUP_COLORS = { Client:'green', Partner:'amber', Lead:'gray', Friend:'pink', Investor:'blue', Colleague:'purple' };

const SEED = [
  {id:1,name:'Li Wei',wechat:'liwei_biz',group:'Client',company:'Tencent',title:'Product Manager',phone:'+86 138 0000 1111',email:'liwei@example.com',lastMsg:'Sounds good, let\'s sync next week!',lastMsgTime:'2026-04-17T09:22:00',followUp:'2026-04-21',score:4,notes:[{text:'Interested in Q3 partnership proposal',time:'2026-04-15T14:00:00'}]},
  {id:2,name:'Zhang Min',wechat:'zhangmin88',group:'Partner',company:'ByteDance',title:'BD Director',phone:'+86 139 0000 2222',email:'zhangmin@example.com',lastMsg:'I\'ll share the deck by EOD',lastMsgTime:'2026-04-16T18:45:00',followUp:'2026-04-18',score:5,notes:[{text:'Follow up on the pilot contract terms',time:'2026-04-10T10:30:00'}]},
  {id:3,name:'Wang Fang',wechat:'wangfang_sz',group:'Lead',company:'Meituan',title:'VP Operations',phone:'+86 135 0000 3333',email:'wangfang@example.com',lastMsg:'Thanks for reaching out!',lastMsgTime:'2026-04-14T11:10:00',followUp:'2026-04-22',score:2,notes:[]},
  {id:4,name:'Chen Bo',wechat:'chenbo_sh',group:'Client',company:'Alibaba',title:'Tech Lead',phone:'+86 137 0000 4444',email:'chenbo@example.com',lastMsg:'The new features look great',lastMsgTime:'2026-04-17T15:30:00',followUp:null,score:5,notes:[{text:'Renewed contract for another year',time:'2026-04-01T09:00:00'}]},
  {id:5,name:'Xu Jing',wechat:'xujing2024',group:'Partner',company:'Pinduoduo',title:'Growth Manager',phone:'+86 136 0000 5555',email:'xujing@example.com',lastMsg:'Can we do Monday 3pm?',lastMsgTime:'2026-04-15T20:00:00',followUp:'2026-04-20',score:3,notes:[]},
];

let db = [];
let state = { view: 'dashboard', group: null, contactId: null, search: '' };

function loadDB() {
  try {
    const saved = localStorage.getItem('wechat_crm_v2');
    if (saved) { db = JSON.parse(saved); return; }
  } catch(e) {}
  db = JSON.parse(JSON.stringify(SEED));
  saveDB();
}

function saveDB() {
  try { localStorage.setItem('wechat_crm_v2', JSON.stringify(db)); } catch(e) {}
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function initials(name) {
  return name.split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase();
}

function colorOf(c) {
  return COLORS[c.id % COLORS.length];
}

function badgeClass(group) {
  return 'badge-' + (GROUP_COLORS[group] || 'gray');
}

function timeAgo(iso) {
  if (!iso) return '—';
  const diff = Math.floor((Date.now() - new Date(iso)) / 60000);
  if (diff < 1) return 'just now';
  if (diff < 60) return diff + 'm ago';
  if (diff < 1440) return Math.floor(diff/60) + 'h ago';
  return Math.floor(diff/1440) + 'd ago';
}

function isOverdue(followUp) {
  if (!followUp) return false;
  return followUp <= new Date().toISOString().slice(0,10);
}

function stars(score, id) {
  return [1,2,3,4,5].map(i =>
    `<span class="star ${i <= score ? 'lit' : ''}" onclick="setScore(${id},${i})">${i <= score ? '★' : '☆'}</span>`
  ).join('');
}

function fmt(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-GB', {day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
}

// ─── Nav ────────────────────────────────────────────────────────────────────

document.querySelectorAll('.nav-item').forEach(el => {
  el.addEventListener('click', () => {
    const view = el.dataset.view;
    const group = el.dataset.group;
    if (view) { state.view = view; state.group = null; state.contactId = null; state.search = ''; }
    if (group) { state.view = 'contacts'; state.group = group; state.contactId = null; state.search = ''; }
    document.querySelectorAll('.nav-item').forEach(e => e.classList.remove('active'));
    el.classList.add('active');
    render();
  });
});

function setNavActive(view, group) {
  document.querySelectorAll('.nav-item').forEach(el => {
    el.classList.remove('active');
    if (el.dataset.view === view && !group) el.classList.add('active');
    if (el.dataset.group === group) el.classList.add('active');
  });
}

// ─── Render ─────────────────────────────────────────────────────────────────

function render() {
  const today = new Date().toISOString().slice(0,10);
  const due = db.filter(c => c.followUp && c.followUp <= today);
  const badge = document.getElementById('followup-count');
  badge.textContent = due.length;
  badge.classList.toggle('show', due.length > 0);

  const main = document.getElementById('main');
  if (state.view === 'dashboard') main.innerHTML = renderDashboard();
  else if (state.view === 'contacts' || state.view === 'followup') main.innerHTML = renderContacts();
  else if (state.view === 'detail') main.innerHTML = renderDetail();
}

// ─── Dashboard ──────────────────────────────────────────────────────────────

function renderDashboard() {
  const today = new Date().toISOString().slice(0,10);
  const due = db.filter(c => c.followUp && c.followUp <= today).length;
  const recent = db.slice().sort((a,b) => (b.lastMsgTime||'').localeCompare(a.lastMsgTime||'')).slice(0,6);

  return `
  <div class="topbar">
    <div class="topbar-title">Good ${greeting()}</div>
    <div class="topbar-sub">${new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})}</div>
  </div>
  <div class="content">
    <div class="sync-bar">
      <div class="sync-bar-dot"></div>
      <span>WeChat sync ready — open WeChat Web in Chrome, log a conversation, then update it here.</span>
    </div>
    <div class="metrics-grid">
      <div class="metric-card"><div class="metric-label">Total contacts</div><div class="metric-value">${db.length}</div></div>
      <div class="metric-card"><div class="metric-label">Clients</div><div class="metric-value green">${db.filter(c=>c.group==='Client').length}</div></div>
      <div class="metric-card"><div class="metric-label">Follow-ups due</div><div class="metric-value amber">${due}</div></div>
      <div class="metric-card"><div class="metric-label">Active leads</div><div class="metric-value coral">${db.filter(c=>c.group==='Lead').length}</div></div>
    </div>
    <div class="section-head">
      <div class="section-title">Recent conversations</div>
      <button class="btn btn-sm" onclick="addContactFlow()">+ Add contact</button>
    </div>
    <div class="activity-list">
      ${recent.map(c => `
        <div class="activity-item" onclick="openContact(${c.id})">
          <div class="avatar av-${colorOf(c)}">${initials(c.name)}</div>
          <div class="activity-body">
            <div style="display:flex;align-items:center;gap:8px">
              <span class="activity-name">${c.name}</span>
              <span class="badge ${badgeClass(c.group)}">${c.group}</span>
              ${isOverdue(c.followUp) ? '<span class="badge badge-due">Follow-up due</span>' : ''}
            </div>
            <div class="activity-msg">${c.lastMsg || 'No messages yet'}</div>
            <div class="activity-meta">${timeAgo(c.lastMsgTime)} · ${c.company}</div>
          </div>
          <div class="activity-right">
            <div class="score-stars">${'★'.repeat(c.score)}</div>
          </div>
        </div>`).join('')}
    </div>
  </div>`;
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 18) return 'afternoon';
  return 'evening';
}

// ─── Contacts ───────────────────────────────────────────────────────────────

function renderContacts() {
  const today = new Date().toISOString().slice(0,10);
  let list = db.slice();
  if (state.group) list = list.filter(c => c.group === state.group);
  if (state.view === 'followup') list = list.filter(c => c.followUp && c.followUp <= today);
  if (state.search) {
    const q = state.search.toLowerCase();
    list = list.filter(c => c.name.toLowerCase().includes(q) || c.company.toLowerCase().includes(q) || (c.wechat||'').toLowerCase().includes(q));
  }
  list.sort((a,b) => (b.lastMsgTime||'').localeCompare(a.lastMsgTime||''));

  const title = state.group ? state.group + 's' : state.view === 'followup' ? 'Follow-ups due' : 'All contacts';

  return `
  <div class="topbar">
    <div class="topbar-title">${title}</div>
    <div class="topbar-sub" style="font-family:var(--font-mono)">${list.length} contacts</div>
    <div class="search-wrap">
      <svg width="13" height="13" viewBox="0 0 13 13" fill="none"><circle cx="5.5" cy="5.5" r="4" stroke="#A8A59E" stroke-width="1.2"/><path d="M9 9l2.5 2.5" stroke="#A8A59E" stroke-width="1.2" stroke-linecap="round"/></svg>
      <input placeholder="Search..." value="${state.search}" oninput="state.search=this.value;renderContactsInPlace()">
    </div>
    <button class="btn btn-primary btn-sm" onclick="addContactFlow()">+ Add</button>
  </div>
  <div class="content no-pad">
    <div class="table-wrap" style="margin:16px;border-radius:var(--radius)">
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>WeChat ID</th>
            <th>Group</th>
            <th>Last message</th>
            <th>Follow-up</th>
            <th>Score</th>
          </tr>
        </thead>
        <tbody>
          ${list.length === 0 ? `<tr><td colspan="6"><div class="empty"><div class="empty-icon">◎</div><p>No contacts found</p></div></td></tr>` : ''}
          ${list.map(c => `
          <tr onclick="openContact(${c.id})">
            <td>
              <div style="display:flex;align-items:center;gap:10px">
                <div class="avatar av-${colorOf(c)}" style="width:30px;height:30px;font-size:10px">${initials(c.name)}</div>
                <div>
                  <div class="cell-name">${c.name}</div>
                  <div class="cell-sub">${c.title} · ${c.company}</div>
                </div>
              </div>
            </td>
            <td><span style="font-family:var(--font-mono);font-size:12px;color:var(--text-secondary)">${c.wechat || '—'}</span></td>
            <td><span class="badge ${badgeClass(c.group)}">${c.group}</span></td>
            <td>
              <div class="cell-msg">${c.lastMsg || '—'}</div>
              <div class="cell-time">${timeAgo(c.lastMsgTime)}</div>
            </td>
            <td>
              ${c.followUp ? `<span class="${isOverdue(c.followUp) ? 'due-pill' : 'cell-time'}">${c.followUp}</span>` : '<span class="cell-time">—</span>'}
            </td>
            <td><span class="score-stars">${'★'.repeat(c.score)}</span></td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>
  </div>`;
}

function renderContactsInPlace() {
  const main = document.getElementById('main');
  main.innerHTML = renderContacts();
  const input = main.querySelector('.search-wrap input');
  if (input) { input.focus(); input.setSelectionRange(999,999); }
}

// ─── Detail ─────────────────────────────────────────────────────────────────

function renderDetail() {
  const c = db.find(x => x.id === state.contactId);
  if (!c) { state.view = 'contacts'; return renderContacts(); }
  const today = new Date().toISOString().slice(0,10);
  const col = colorOf(c);

  return `
  <div class="topbar">
    <button class="btn btn-ghost btn-sm" onclick="backToContacts()">← Back</button>
    <div class="topbar-title" style="font-size:16px">${c.name}</div>
    <button class="btn btn-sm" style="color:var(--accent-coral);border-color:var(--accent-coral)" onclick="deleteContact(${c.id})">Delete</button>
  </div>
  <div class="content">
    <div class="detail-grid">
      <div style="display:flex;flex-direction:column;gap:14px">
        <!-- Profile card -->
        <div class="card">
          <div class="card-header">
            <div class="avatar-lg av-${col}">${initials(c.name)}</div>
            <div style="flex:1">
              <div class="card-name">${c.name}</div>
              <div class="card-meta">${c.title} · ${c.company}</div>
              <div style="margin-top:6px"><span class="badge ${badgeClass(c.group)}">${c.group}</span></div>
            </div>
            <div>
              <div style="font-size:11px;color:var(--text-tertiary);margin-bottom:6px;text-transform:uppercase;letter-spacing:.06em;font-weight:600">Score</div>
              <div class="stars-row">${stars(c.score, c.id)}</div>
            </div>
          </div>
          <div class="card-body">
            <div class="field-row"><div class="field-label">WeChat ID</div><div class="field-val" style="font-family:var(--font-mono)">${c.wechat || '—'}</div></div>
            <div class="field-row"><div class="field-label">Phone</div><div class="field-val">${c.phone || '—'}</div></div>
            <div class="field-row"><div class="field-label">Email</div><div class="field-val">${c.email || '—'}</div></div>
            <div class="field-row">
              <div class="field-label">Group</div>
              <div class="field-val">
                <select onchange="updateField(${c.id},'group',this.value)">
                  ${['Client','Partner','Lead','Friend','Investor','Colleague'].map(g=>`<option${c.group===g?' selected':''}>${g}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="field-row">
              <div class="field-label">Follow-up</div>
              <div class="field-val">
                <input type="date" value="${c.followUp||''}" onchange="updateField(${c.id},'followUp',this.value)" style="${isOverdue(c.followUp)?'color:var(--accent-amber);font-weight:500':''}">
              </div>
            </div>
          </div>
        </div>

        <!-- Notes -->
        <div class="card">
          <div class="notes-section">
            <div class="notes-title">Notes & timeline</div>
            <div class="timeline">
              ${c.notes.length === 0 ? '<p style="font-size:13px;color:var(--text-tertiary)">No notes yet. Add one below.</p>' : ''}
              ${c.notes.slice().reverse().map((n, i, arr) => `
                <div class="tl-item">
                  <div class="tl-line">
                    <div class="tl-dot"></div>
                    ${i < arr.length-1 ? '<div class="tl-stem"></div>' : ''}
                  </div>
                  <div class="tl-content">
                    <div class="tl-text">${n.text}</div>
                    <div class="tl-time">${fmt(n.time)}</div>
                  </div>
                </div>`).join('')}
            </div>
            <div class="note-add">
              <input id="note-${c.id}" placeholder="Add a note… (press Enter)" onkeydown="if(event.key==='Enter')addNote(${c.id})">
              <button class="btn btn-sm" onclick="addNote(${c.id})">Add</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Right sidebar -->
      <div style="display:flex;flex-direction:column;gap:12px">
        <div class="side-card">
          <div class="side-card-title">WeChat activity</div>
          <div class="side-card-body">
            <div class="side-field">
              <div class="side-field-label">Last message</div>
              <div class="wechat-msg-box">"${c.lastMsg || 'No messages yet'}"</div>
            </div>
            <div class="side-field">
              <div class="side-field-label">When</div>
              <div class="side-field-val" style="font-family:var(--font-mono);font-size:12px">${timeAgo(c.lastMsgTime)}</div>
            </div>
            <div class="side-field">
              <div class="side-field-label">Update last message</div>
              <div class="note-add" style="margin-top:4px">
                <input id="msg-${c.id}" placeholder="Paste from WeChat…" style="flex:1">
                <button class="btn btn-sm" onclick="updateMsg(${c.id})">Save</button>
              </div>
            </div>
            <button class="btn" style="width:100%;justify-content:center;font-size:12px" onclick="openWechat()">Open WeChat Web ↗</button>
          </div>
        </div>

        <div class="side-card">
          <div class="side-card-title">Quick info</div>
          <div class="side-card-body">
            <div class="side-field"><div class="side-field-label">Company</div><div class="side-field-val">${c.company}</div></div>
            <div class="side-field"><div class="side-field-label">Notes logged</div><div class="side-field-val" style="font-family:var(--font-mono)">${c.notes.length}</div></div>
            <div class="side-field"><div class="side-field-label">Relationship</div><div class="side-field-val">${['','Cold','Cool','Warm','Hot','Close'][c.score] || '—'}</div></div>
          </div>
        </div>
      </div>
    </div>
  </div>`;
}

// ─── Actions ────────────────────────────────────────────────────────────────

function openContact(id) {
  state.view = 'detail';
  state.contactId = id;
  render();
}

function backToContacts() {
  state.view = 'contacts';
  state.contactId = null;
  setNavActive('contacts', state.group);
  render();
}

function setScore(id, score) {
  const c = db.find(x => x.id === id);
  if (!c) return;
  c.score = score;
  saveDB();
  render();
}

function updateField(id, field, val) {
  const c = db.find(x => x.id === id);
  if (!c) return;
  c[field] = val;
  saveDB();
  render();
}

function addNote(id) {
  const input = document.getElementById('note-' + id);
  if (!input || !input.value.trim()) return;
  const c = db.find(x => x.id === id);
  if (!c) return;
  c.notes.push({ text: input.value.trim(), time: new Date().toISOString() });
  saveDB();
  render();
}

function updateMsg(id) {
  const input = document.getElementById('msg-' + id);
  if (!input || !input.value.trim()) return;
  const c = db.find(x => x.id === id);
  if (!c) return;
  c.lastMsg = input.value.trim();
  c.lastMsgTime = new Date().toISOString();
  saveDB();
  render();
}

function deleteContact(id) {
  if (!confirm('Delete this contact? This cannot be undone.')) return;
  db = db.filter(c => c.id !== id);
  saveDB();
  state.view = 'contacts';
  state.contactId = null;
  render();
}

function openWechat() {
  window.open('https://web.wechat.com', '_blank');
}

// ─── Add Contact Modal ───────────────────────────────────────────────────────

function addContactFlow() {
  document.getElementById('modal-overlay').classList.add('open');
  setTimeout(() => document.getElementById('m-name').focus(), 50);
}

function hideModal() {
  document.getElementById('modal-overlay').classList.remove('open');
  ['m-name','m-wechat','m-company','m-title','m-phone','m-email','m-note'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
}

function closeModal(e) {
  if (e.target === document.getElementById('modal-overlay')) hideModal();
}

function saveNewContact() {
  const name = document.getElementById('m-name').value.trim();
  if (!name) { document.getElementById('m-name').focus(); return; }
  const note = document.getElementById('m-note').value.trim();
  const newC = {
    id: Date.now(),
    name,
    wechat: document.getElementById('m-wechat').value.trim(),
    company: document.getElementById('m-company').value.trim(),
    title: document.getElementById('m-title').value.trim(),
    group: document.getElementById('m-group').value,
    phone: document.getElementById('m-phone').value.trim(),
    email: document.getElementById('m-email').value.trim(),
    lastMsg: '', lastMsgTime: null, followUp: null, score: 3,
    notes: note ? [{ text: note, time: new Date().toISOString() }] : []
  };
  db.push(newC);
  saveDB();
  hideModal();
  state.view = 'detail';
  state.contactId = newC.id;
  render();
}

// Keyboard shortcuts
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') hideModal();
  if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); addContactFlow(); }
});

// ─── Init ────────────────────────────────────────────────────────────────────
loadDB();
render();
