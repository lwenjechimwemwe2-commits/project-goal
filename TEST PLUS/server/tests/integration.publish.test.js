const request = require('supertest');
const app = require('..');

describe('Publish and public flow', () => {
  const rnd = Math.floor(Math.random()*100000);
  const email = `host${rnd}@example.com`;
  let token, testId, slug;

  test('register host and create test', async () => {
    const r1 = await request(app).post('/auth/register').send({ name:'Host', email, password:'password123', is_host:true });
    expect(r1.status).toBe(200);
    token = r1.body.token;
    const r2 = await request(app).post('/tests/create').set('Authorization', `Bearer ${token}`).send({ title: 'Publish Test' });
    expect(r2.status).toBe(200);
    testId = r2.body.id;
  });

  test('add a question', async () => {
    const q = { test_id: testId, prompt: '2+2?', choices: ['3','4','5'], answer: '4' };
    const r = await request(app).post('/questions/create').set('Authorization', `Bearer ${token}`).send(q);
    expect(r.status).toBe(200);
  });

  test('publish test with expiry and fetch public', async () => {
    const r = await request(app).post(`/tests/${testId}/publish`).set('Authorization', `Bearer ${token}`).send({ expires_minutes: 10 });
    expect(r.status).toBe(200);
    expect(r.body.share_slug).toBeDefined();
    slug = r.body.share_slug;
    const pub = await request(app).get(`/tests/public/test/${slug}`);
    expect(pub.status).toBe(200);
    expect(pub.body.questions.length).toBeGreaterThan(0);
  });

  test('submit answer and get score', async () => {
    const pub = await request(app).get(`/tests/public/test/${slug}`);
    const testIdPub = pub.body.id;
    const q = pub.body.questions[0];
    const resp = await request(app).post(`/tests/${testIdPub}/submit`).send({ participant_name: 'Student', participant_contact: 'none', answers: [{ question_id: q.id, answer: '4' }] });
    expect(resp.status).toBe(200);
    expect(resp.body.score).toBe(1);
  });
});
