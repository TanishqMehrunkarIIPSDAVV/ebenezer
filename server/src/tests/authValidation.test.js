import { describe, expect, it } from 'vitest';
import { loginSchema } from '../validators/auth.js';

describe('login validation', () => {
  it('accepts a non-empty existing password without imposing registration length rules', () => {
    const result = loginSchema.safeParse({
      employeeId: 'DIRECTOR',
      password: '1234567'
    });

    expect(result.success).toBe(true);
  });

  it('rejects an empty password', () => {
    const result = loginSchema.safeParse({
      employeeId: 'DIRECTOR',
      password: ''
    });

    expect(result.success).toBe(false);
  });
});
