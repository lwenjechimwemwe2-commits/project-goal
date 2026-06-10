const request = require('supertest');
const app = require('..');

describe('Basic server', () => {
  test('GET / static returns 200', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
  });
});
