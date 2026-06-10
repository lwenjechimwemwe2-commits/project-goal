const API = 'http://localhost:4000';

function showToast(msg, type='info', timeout=3000){
  const el = document.getElementById('toast');
  if (!el) return;
  el.style.display = '';
  el.innerHTML = `<div style="min-width:200px;padding:10px 14px;border-radius:8px;color:#fff;background:${type==='error'? '#e53e3e': type==='success'? '#2f855a':'#2b6cb0'};box-shadow:0 6px 18px rgba(16,24,40,0.12)">${msg}</div>`;
  setTimeout(()=>{ el.style.display='none'; el.innerHTML=''; }, timeout);
}

document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(location.search);
  const slug = params.get('slug');
  if (slug) {
    // load public test by slug
    (async () => {
      try {
        const resp = await fetch(`${API}/tests/public/test/${encodeURIComponent(slug)}`);
        if (!resp.ok) { const b = await resp.json().catch(()=>({})); return document.querySelector('main').innerHTML = `<div class="card">Could not load test: ${b.error||resp.statusText}</div>`; }
        const jb = await resp.json();
        // set test id and render
        renderQuestions(jb.id, 'Guest', '', jb.questions);
        return;
      } catch (err) { console.error(err); document.querySelector('main').innerHTML = `<div class="card">Failed to load test</div>`; }
    })();
    return;
  }
  const joinForm = document.createElement('div');
  joinForm.className = 'card';
  joinForm.innerHTML = `
    <h3>Join Test</h3>
    <div class="form-row"><input id="join-test-id" placeholder="Test ID or paste share link" /><input id="join-password" placeholder="Password (if any)" /></div>
    <div class="form-row"><input id="join-name" placeholder="Your full name" /><input id="join-contact" placeholder="Contact (optional)" /></div>
    <div style="margin-top:10px"><button id="btn-join" class="btn">Join</button></div>
  `;
  document.querySelector('main').prepend(joinForm);

  document.getElementById('btn-join').addEventListener('click', async () => {
    const test_id = document.getElementById('join-test-id').value.trim();
    const password = document.getElementById('join-password').value.trim();
    const name = document.getElementById('join-name').value.trim();
    const contact = document.getElementById('join-contact').value.trim();
    if (!test_id || !name) return showToast('Enter test id and your name','error');
    try {
      const res = await fetch(`${API}/tests/${encodeURIComponent(test_id)}/questions?password=${encodeURIComponent(password)}`);
      if (!res.ok) {
        const b = await res.json().catch(()=>({}));
        return showToast('Could not join test: ' + (b.error || res.statusText),'error');
      }
      const qs = await res.json();
      renderQuestions(test_id, name, contact, qs);
    } catch (err) { console.error(err); showToast('Failed to join','error'); }
  });
});

function renderQuestions(test_id, name, contact, questions) {
  const main = document.querySelector('main');
  main.innerHTML = '';
  const container = document.createElement('div');
  container.className = 'card';
  const form = document.createElement('form');
  form.id = 'answersForm';
  questions.forEach(q => {
    const div = document.createElement('div');
    div.innerHTML = `<p><strong>${q.prompt}</strong></p>`;
    if (q.choices && q.choices.length) {
      q.choices.forEach((c,i)=>{
        const id = `opt-${q.id}-${i}`;
        const input = document.createElement('input'); input.type='radio'; input.name=q.id; input.value=c; input.id=id;
        const label = document.createElement('label'); label.htmlFor=id; label.textContent=c;
        div.appendChild(input); div.appendChild(label); div.appendChild(document.createElement('br'));
      });
    } else {
      const ta = document.createElement('input'); ta.type='text'; ta.name=q.id; div.appendChild(ta);
    }
    form.appendChild(div);
  });
  const submit = document.createElement('button'); submit.type='button'; submit.className='btn'; submit.textContent='Submit Answers';
  submit.addEventListener('click', async () => {
    const answers = [];
    for (const q of questions) {
      const els = form.elements[q.id];
      let ans = null;
      if (!els) ans = null;
      else if (els.length === undefined) ans = els.value;
      else {
        for (const el of els) if (el.checked) { ans = el.value; break; }
      }
      answers.push({ question_id: q.id, answer: ans });
    }
    try {
      const resp = await fetch(`${API}/tests/${encodeURIComponent(test_id)}/submit`, { method:'POST', headers:{ 'Content-Type':'application/json' }, body: JSON.stringify({ participant_name: name, participant_contact: contact, answers }) });
      const b = await resp.json();
      if (!resp.ok) return showToast('Submit failed: ' + (b.error || resp.statusText),'error');
      showToast('Submitted — score: ' + b.score,'success');
      setTimeout(()=>location.reload(),1200);
    } catch (err) { console.error(err); showToast('Submit error','error'); }
  });
  form.appendChild(submit);
  container.appendChild(form);
  main.appendChild(container);
}
