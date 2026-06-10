const request = require('supertest');
const app = require('..');

describe('Auth integration', () => {
  const rnd = Math.floor(Math.random()*100000);
  const email = `test${rnd}@example.com`;
  let token;

  test('registers a host', async () => {
    const res = await request(app).post('/auth/register').send({ name:'Tester', email, password:'password123', is_host:true });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    token = res.body.token;
  });

  test('logs in', async () => {
    const res = await request(app).post('/auth/login').send({ email, password:'password123' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });
});
