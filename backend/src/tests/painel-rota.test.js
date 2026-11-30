import request from 'supertest';
import { describe, it, expect } from 'vitest';
import app from '../app.js';

describe('painel: exige login', () => {
  it('GET /api/painel sem token devolve 401', async () => {
    const r = await request(app).get('/api/painel');
    expect(r.status).toBe(401);
  });
});