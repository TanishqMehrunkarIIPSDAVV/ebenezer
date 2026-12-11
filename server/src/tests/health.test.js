import { describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { createApp } from '../app.js';

describe('health route', () => {
  it('reports service and database state', async () => {
    const response = await request(createApp()).get('/health');
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.database).toBe(
      mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
    );
  });
});
