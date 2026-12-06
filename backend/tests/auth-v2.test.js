import { describe, it, expect } from 'vitest';
import { api, signupUser } from './helpers.js';

describe('auth v2', () => {
  it('signs up with a phone number and logs in with identifier', async () => {
    const phone = `+9198${Date.now().toString().slice(-8)}`;
    const signup = await api().post('/api/auth/signup').send({
      name: 'Phone User',
      gender: 'male',
      phone,
      password: 'password123'
    });
    expect(signup.status).toBe(201);
    expect(signup.body.data.user.phone).toBe(phone);

    const login = await api().post('/api/auth/login').send({ identifier: phone, password: 'password123' });
    expect(login.status).toBe(200);
    expect(login.headers['set-cookie'][0]).toContain('token=');
  });

  it('requires email or phone and returns completion nudges', async () => {
    const missing = await api().post('/api/auth/signup').send({
      name: 'No Contact',
      gender: 'male',
      password: 'password123'
    });
    expect(missing.status).toBe(400);

    const { cookie } = await signupUser();
    const completion = await api().get('/api/profile/completion').set('Cookie', cookie);
    expect(completion.status).toBe(200);
    expect(completion.body.data.missing.length).toBeGreaterThan(0);
    expect(completion.body.data.missing[0].field).toBeTruthy();
  });
});
