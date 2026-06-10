document.addEventListener('DOMContentLoaded', () => {
	const form = document.getElementById('testForm');
	if (!form) return;

	ensureTestsContainer();
	renderTests();

	form.addEventListener('submit', handleSubmit);
});

function handleSubmit(e) {
	e.preventDefault();
	const nameEl = document.getElementById('testName');
	const dateEl = document.getElementById('testDate');
	const numEl = document.getElementById('numQuestions');
	const questionsEl = document.getElementById('questions');

	const name = nameEl ? nameEl.value.trim() : '';
	const date = dateEl ? dateEl.value : '';
	const numQuestions = numEl ? parseInt(numEl.value, 10) : 0;
	const questions = questionsEl ? questionsEl.value.trim() : '';

	if (!name) return showMessage('Please enter a test name.', true);
	if (!date) return showMessage('Please select a test date.', true);
	if (!numQuestions || numQuestions <= 0) return showMessage('Enter a valid number of questions.', true);

	const test = {
		id: Date.now(),
		name,
		date,
		numQuestions,
		questions,
	};

	const tests = getStoredTests();
	tests.push(test);
	localStorage.setItem('tests', JSON.stringify(tests));

	e.target.reset();
	renderTests();
	showMessage('Test created successfully.');
}

function getStoredTests() {
	try {
		return JSON.parse(localStorage.getItem('tests') || '[]');
	} catch (err) {
		console.warn('Could not parse stored tests:', err);
		return [];
	}
}

function renderTests() {
	const container = document.getElementById('testsList');
	if (!container) return;
	const tests = getStoredTests();
	if (tests.length === 0) {
		container.innerHTML = '<p>No tests created yet.</p>';
		return;
	}

	container.innerHTML = '';
	const ul = document.createElement('ul');
	tests.forEach(t => {
		const li = document.createElement('li');
		li.innerHTML = `<strong>${escapeHtml(t.name)}</strong> — ${t.date} — ${t.numQuestions} question(s)`;
		const viewBtn = document.createElement('button');
		viewBtn.textContent = 'View';
		viewBtn.addEventListener('click', () => alert(renderTestDetails(t)));
		const delBtn = document.createElement('button');
		delBtn.textContent = 'Delete';
		delBtn.addEventListener('click', () => deleteTest(t.id));
		li.appendChild(document.createTextNode(' '));
		li.appendChild(viewBtn);
		li.appendChild(document.createTextNode(' '));
		li.appendChild(delBtn);
		ul.appendChild(li);
	});

	container.appendChild(ul);
}

function renderTestDetails(t) {
	return `Name: ${t.name}\nDate: ${t.date}\nQuestions: ${t.numQuestions}\n\n${t.questions || '(no questions)'}`;
}

function deleteTest(id) {
	const tests = getStoredTests().filter(t => t.id !== id);
	localStorage.setItem('tests', JSON.stringify(tests));
	renderTests();
	showMessage('Test deleted.');
}

function ensureTestsContainer() {
	if (document.getElementById('testsList')) return;
	const section = document.createElement('section');
	section.id = 'testsContainer';
	const heading = document.createElement('h2');
	heading.textContent = 'Saved Tests';
	const container = document.createElement('div');
	container.id = 'testsList';
	section.appendChild(heading);
	section.appendChild(container);
	const form = document.getElementById('testForm');
	form.parentNode.insertBefore(section, form.nextSibling);
}

function showMessage(msg, isError) {
	let msgEl = document.getElementById('testMsg');
	if (!msgEl) {
		msgEl = document.createElement('div');
		msgEl.id = 'testMsg';
		const form = document.getElementById('testForm');
		form.parentNode.insertBefore(msgEl, form);
	}
	msgEl.textContent = msg;
	msgEl.style.color = isError ? 'crimson' : 'green';
	setTimeout(() => { if (msgEl) msgEl.textContent = ''; }, 3000);
}

function escapeHtml(str) {
	if (!str) return '';
	return str.replace(/[&<>\"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'})[s]);
}

