const API = 'http://localhost:4000';

function parseJwt(token) {
  try {
    const p = token.split('.')[1];
    return JSON.parse(atob(p));
  } catch (e) { return {}; }
}

function authHeaders() {
  const t = localStorage.getItem('token');
  return t ? { Authorization: `Bearer ${t}` } : {};
}

function showToast(msg, type='info', timeout=3000){
  const el = document.getElementById('toast');
  el.style.display = '';
  el.innerHTML = `<div style="min-width:200px;padding:10px 14px;border-radius:8px;color:#fff;background:${type==='error'? '#e53e3e': type==='success'? '#2f855a':'#2b6cb0'};box-shadow:0 6px 18px rgba(16,24,40,0.12)">${msg}</div>`;
  setTimeout(()=>{ el.style.display='none'; el.innerHTML=''; }, timeout);
}

// Register
document.getElementById('btn-register').addEventListener('click', async () => {
  const name = document.getElementById('reg-name').value;
  const email = document.getElementById('reg-email').value;
  const password = document.getElementById('reg-password').value;
  const res = await fetch(`${API}/auth/register`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, email, password, is_host: true }) });
  const body = await res.json();
  if (body.token) { localStorage.setItem('token', body.token); showToast('Registered and logged in','success'); showLoggedIn(); }
  else showToast('Register failed: ' + (body.error || body.detail || JSON.stringify(body)),'error');
});

// Login
document.getElementById('btn-login').addEventListener('click', async () => {
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  const res = await fetch(`${API}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
  const body = await res.json();
  if (body.token) { localStorage.setItem('token', body.token); showToast('Logged in','success'); showLoggedIn(); }
  else showToast('Login failed: ' + (body.error || body.detail || JSON.stringify(body)),'error');
});

async function showLoggedIn() {
  const token = localStorage.getItem('token');
  if (!token) return;
  const payload = parseJwt(token);
  const userId = payload.id;
  document.getElementById('account').style.display = '';
  document.getElementById('tests').style.display = '';
  document.getElementById('questions').style.display = '';
  document.getElementById('btn-logout').style.display = '';
  // load tests
  await loadTests(userId);
}

document.getElementById('btn-logout').addEventListener('click', () => { localStorage.removeItem('token'); location.reload(); });

// Account create
document.getElementById('btn-account-create').addEventListener('click', async () => {
  const token = localStorage.getItem('token');
  const payload = parseJwt(token);
  const user_id = payload.id;
  const organization_name = document.getElementById('acct-org').value;
  const phone = document.getElementById('acct-phone').value;
  const res = await fetch(`${API}/accounts/create`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaders() }, body: JSON.stringify({ user_id, organization_name, phone }) });
  const b = await res.json();
  showToast('Account saved','success');
});

// Create test
document.getElementById('btn-create-test').addEventListener('click', async () => {
  const token = localStorage.getItem('token');
  const payload = parseJwt(token);
  const host_id = payload.id;
  const title = document.getElementById('test-title').value;
  const password = document.getElementById('test-password').value;
  const res = await fetch(`${API}/tests/create`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaders() }, body: JSON.stringify({ host_id, title, password }) });
  const b = await res.json();
  showToast('Test created' + (b.is_paid ? ' (requires payment)' : ''),'success');
  await loadTests(host_id);
});

async function loadTests(host_id) {
  const res = await fetch(`${API}/tests/by-host/${host_id}`);
  const tests = await res.json();
  const ul = document.getElementById('tests-list'); ul.innerHTML = '';
  const select = document.getElementById('q-test-select'); select.innerHTML = '';
  tests.forEach(t => {
    const li = document.createElement('li');
    li.className = 'row';
    const left = document.createElement('div'); left.style.flex='1';
    left.innerHTML = `<strong>${escapeHtml(t.title)}</strong> <span class="muted-small">${t.is_paid ? '(paid)' : '(free)'} ${t.is_live ? '<em>(live)</em>' : ''}</span>`;
    li.appendChild(left);
    const actions = document.createElement('div');
    // publish/unpublish
    const pub = document.createElement('button'); pub.className='btn ghost'; pub.textContent = t.is_live ? 'Unpublish' : 'Publish';
    pub.addEventListener('click', async () => {
      if (t.is_live) {
        await fetch(`${API}/tests/${t.id}/unpublish`, { method:'POST', headers: { ...authHeaders() } });
        showToast('Unpublished','info');
      } else {
        const mins = prompt('Share expiry in minutes (leave blank for no expiry):');
        const body = mins ? JSON.stringify({ expires_minutes: Number(mins) }) : JSON.stringify({});
        const resp = await fetch(`${API}/tests/${t.id}/publish`, { method:'POST', headers: { 'Content-Type':'application/json', ...authHeaders() }, body });
        const jb = await resp.json();
        if (resp.ok && jb.share_slug) {
          const link = `${location.origin}/test-hosting.html?slug=${jb.share_slug}`;
          await navigator.clipboard.writeText(link).catch(()=>{});
          showToast('Published — link copied','success');
        } else showToast('Publish failed: ' + (jb.error||resp.statusText),'error');
      }
      await loadTests(host_id);
    });
    actions.appendChild(pub);
    // show link if available
    if (t.share_slug) {
      const linkBtn = document.createElement('button'); linkBtn.className='btn secondary'; linkBtn.textContent='Copy Link';
      linkBtn.addEventListener('click', async ()=>{
        const link = `${location.origin}/test-hosting.html?slug=${t.share_slug}`;
        await navigator.clipboard.writeText(link).catch(()=>{});
        showToast('Link copied','success');
      });
      actions.appendChild(linkBtn);
    }
    li.appendChild(actions);
    // view submissions
    const view = document.createElement('button'); view.textContent = 'View Submissions';
    view.addEventListener('click', async () => {
      const resp = await fetch(`${API}/tests/${t.id}/submissions`, { headers: { ...authHeaders() } });
      if (!resp.ok) { const b = await resp.json().catch(()=>({})); return alert('Failed: '+(b.error||resp.statusText)); }
      const data = await resp.json();
      if (!data || data.length === 0) return alert('No submissions yet');
      // render modal table
      const modal = document.getElementById('submissions-modal');
      const container = document.getElementById('submissions-container');
      modal.style.display = '';
      window._currentSubmissions = data; // for export
      let html = '<table style="width:100%;border-collapse:collapse">';
      html += '<thead><tr><th style="border:1px solid #ddd;padding:6px">Participant</th><th style="border:1px solid #ddd;padding:6px">Contact</th><th style="border:1px solid #ddd;padding:6px">Score</th><th style="border:1px solid #ddd;padding:6px">Submitted At</th><th style="border:1px solid #ddd;padding:6px">Answers</th></tr></thead>';
      html += '<tbody>';
      data.forEach(s => {
        html += `<tr><td style="border:1px solid #ddd;padding:6px">${escapeHtml(s.participant_name)}</td><td style="border:1px solid #ddd;padding:6px">${escapeHtml(s.participant_contact||'')}</td><td style="border:1px solid #ddd;padding:6px">${s.score}</td><td style="border:1px solid #ddd;padding:6px">${new Date(s.created_at).toLocaleString()}</td><td style="border:1px solid #ddd;padding:6px">${escapeHtml(JSON.stringify(s.answers))}</td></tr>`;
      });
      html += '</tbody></table>';
      container.innerHTML = html;
    });
    li.appendChild(view);
    ul.appendChild(li);
    const opt = document.createElement('option'); opt.value = t.id; opt.textContent = t.title; select.appendChild(opt);
  });
  // refresh questions for first test
  if (select.options.length > 0) loadQuestions(select.options[0].value);
}

// Create question
document.getElementById('btn-create-question').addEventListener('click', async () => {
  const test_id = document.getElementById('q-test-select').value;
  const prompt = document.getElementById('q-prompt').value;
  const choices = document.getElementById('q-choices').value.split(',').map(s=>s.trim()).filter(Boolean);
  const answer = document.getElementById('q-answer').value;
  const res = await fetch(`${API}/questions/create`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaders() }, body: JSON.stringify({ test_id, prompt, choices, answer }) });
  const b = await res.json();
  showToast('Question added','success');
  loadQuestions(test_id);
});

async function loadQuestions(test_id) {
  const res = await fetch(`${API}/questions/by-test/${test_id}`);
  const qs = await res.json();
  const ul = document.getElementById('questions-list'); ul.innerHTML = '';
  qs.forEach(q => {
    const li = document.createElement('li');
    li.innerHTML = `<strong>${q.prompt}</strong> - choices: ${q.choices.join(', ')} - answer: ${q.answer || ''}`;
    const del = document.createElement('button'); del.textContent = 'Delete';
    del.addEventListener('click', async () => { await fetch(`${API}/questions/${q.id}`, { method:'DELETE' }); loadQuestions(test_id); });
    li.appendChild(del);
    ul.appendChild(li);
  });
}

// when test selection changes, reload questions
document.getElementById('q-test-select').addEventListener('change', (e) => loadQuestions(e.target.value));

// attempt to show logged in if token exists
showLoggedIn();

// helpers for modal and CSV export
function escapeHtml(str){ return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

document.getElementById('close-submissions').addEventListener('click', () => {
  document.getElementById('submissions-modal').style.display = 'none';
});

document.getElementById('export-csv').addEventListener('click', () => {
  const rows = window._currentSubmissions || [];
  if (!rows.length) return alert('No data');
  const header = ['participant_name','participant_contact','score','created_at','answers'];
  const csv = [header.join(',')];
  rows.forEach(r => {
    const line = [r.participant_name, r.participant_contact||'', r.score, r.created_at, JSON.stringify(r.answers).replace(/"/g,'""')];
    const quoted = line.map(v => '"' + String(v).replace(/"/g,'""') + '"').join(',');
    csv.push(quoted);
  });
  const blob = new Blob([csv.join('\n')], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'submissions.csv'; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
});
