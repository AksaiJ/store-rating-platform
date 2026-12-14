import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app';
import { initializeDatabase } from '../src/db/init';
import { closePool } from '../src/db/pool';

let server: http.Server;
let baseUrl: string;

async function jsonFetch(
  path: string,
  options: { method?: string; token?: string; body?: unknown } = {}
): Promise<{ status: number; body: any }> {
  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const body = await res.json();
  return { status: res.status, body };
}

before(async () => {
  await initializeDatabase();
  const app = createApp();
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (addr && typeof addr === 'object') {
        baseUrl = `http://127.0.0.1:${addr.port}/api`;
      }
      resolve();
    });
  });
});

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await closePool();
});

describe('Store Rating Platform API', () => {
  it('enforces signup validation rules (name 20-60, email, address <= 400, password rules)', async () => {
    const shortName = await jsonFetch('/auth/signup', {
      method: 'POST',
      body: {
        name: 'Too Short Name',
        email: 'short@test.com',
        address: '123 Main St',
        password: 'Password@1',
      },
    });
    assert.equal(shortName.status, 400);

    const weakPwd = await jsonFetch('/auth/signup', {
      method: 'POST',
      body: {
        name: 'Valid Twenty Character Name',
        email: 'weak@test.com',
        address: '123 Main St',
        password: 'password123',
      },
    });
    assert.equal(weakPwd.status, 400);

    const longAddr = await jsonFetch('/auth/signup', {
      method: 'POST',
      body: {
        name: 'Valid Twenty Character Name',
        email: 'longaddr@test.com',
        address: 'A'.repeat(401),
        password: 'Password@1',
      },
    });
    assert.equal(longAddr.status, 400);
  });

  it('registers a normal user, logs in, searches stores, submits & modifies ratings, and updates password', async () => {
    const signup = await jsonFetch('/auth/signup', {
      method: 'POST',
      body: {
        name: 'Jonathan Livingston Seagull',
        email: 'jonathan@example.com',
        address: '742 Evergreen Terrace, Springfield',
        password: 'Secret@123',
      },
    });
    assert.equal(signup.status, 201);
    assert.equal(signup.body.data.user.role, 'NORMAL_USER');
    const token = signup.body.data.token as string;

    // Forbidden from admin routes
    const adminCheck = await jsonFetch('/admin/dashboard', { token });
    assert.equal(adminCheck.status, 403);

    // List and search stores
    const storesList = await jsonFetch('/stores?name=Greenfield&sortBy=name&sortOrder=asc', {
      token,
    });
    assert.equal(storesList.status, 200);
    assert.equal(storesList.body.data.stores.length, 1);
    const storeId = storesList.body.data.stores[0].id;
    assert.equal(storesList.body.data.stores[0].userRating, null);

    // Invalid rating out of 1-5 range
    const badRating = await jsonFetch(`/stores/${storeId}/rating`, {
      method: 'PUT',
      token,
      body: { rating: 6 },
    });
    assert.equal(badRating.status, 400);

    // Submit rating
    const submitRating = await jsonFetch(`/stores/${storeId}/rating`, {
      method: 'PUT',
      token,
      body: { rating: 4 },
    });
    assert.equal(submitRating.status, 200);
    assert.equal(submitRating.body.data.userRating, 4);

    // Modify rating
    const modifyRating = await jsonFetch(`/stores/${storeId}/rating`, {
      method: 'PUT',
      token,
      body: { rating: 2 },
    });
    assert.equal(modifyRating.status, 200);
    assert.equal(modifyRating.body.data.userRating, 2);

    // Update password and log back in with new password
    const pwdUpdate = await jsonFetch('/auth/password', {
      method: 'PATCH',
      token,
      body: { currentPassword: 'Secret@123', newPassword: 'NewSecret@9' },
    });
    assert.equal(pwdUpdate.status, 200);

    const relogin = await jsonFetch('/auth/login', {
      method: 'POST',
      body: { email: 'jonathan@example.com', password: 'NewSecret@9' },
    });
    assert.equal(relogin.status, 200);
  });

  it('allows system administrator to view stats, add users/stores, filter, sort, and view store owner details', async () => {
    const login = await jsonFetch('/auth/login', {
      method: 'POST',
      body: { email: 'admin@roxiler.com', password: 'Admin@123' },
    });
    assert.equal(login.status, 200);
    const adminToken = login.body.data.token as string;

    const stats = await jsonFetch('/admin/dashboard', { token: adminToken });
    assert.equal(stats.status, 200);
    assert.ok(stats.body.data.totalUsers >= 5);
    assert.ok(stats.body.data.totalStores >= 4);
    assert.ok(stats.body.data.totalRatings >= 5);

    // Add a new store owner and store
    const newStore = await jsonFetch('/admin/stores', {
      method: 'POST',
      token: adminToken,
      body: {
        name: 'Riverdale Artisanal Bakery Co',
        email: 'bakery@riverdale.com',
        address: '890 River Road, Suite 12, Chicago, IL 60601',
        createOwnerAccount: true,
        ownerPassword: 'Bakery@123',
      },
    });
    assert.equal(newStore.status, 201);
    const createdOwnerId = newStore.body.data.store.ownerId;
    assert.ok(createdOwnerId);

    // Filter users by role and email
    const ownerFilter = await jsonFetch(
      '/admin/users?role=STORE_OWNER&email=owner1&sortBy=name&sortOrder=desc',
      { token: adminToken }
    );
    assert.equal(ownerFilter.status, 200);
    assert.equal(ownerFilter.body.data.users.length, 1);

    // View store owner detail including rating
    const ownerDetail = await jsonFetch(`/admin/users/${ownerFilter.body.data.users[0].id}`, {
      token: adminToken,
    });
    assert.equal(ownerDetail.status, 200);
    assert.equal(ownerDetail.body.data.user.role, 'STORE_OWNER');
    assert.ok(ownerDetail.body.data.user.rating !== null);
    assert.ok(ownerDetail.body.data.user.stores.length >= 1);

    // Filter stores by name
    const storeFilter = await jsonFetch('/admin/stores?name=Riverdale&sortBy=rating&sortOrder=desc', {
      token: adminToken,
    });
    assert.equal(storeFilter.status, 200);
    assert.equal(storeFilter.body.data.stores.length, 1);
  });

  it('allows store owner to view average rating and list of raters', async () => {
    const login = await jsonFetch('/auth/login', {
      method: 'POST',
      body: { email: 'owner1@roxiler.com', password: 'Owner@123' },
    });
    assert.equal(login.status, 200);
    const ownerToken = login.body.data.token as string;

    const dash = await jsonFetch('/owner/dashboard?sortBy=rating&sortOrder=asc', {
      token: ownerToken,
    });
    assert.equal(dash.status, 200);
    assert.ok(dash.body.data.averageRating !== null);
    assert.ok(dash.body.data.raters.length >= 2);
  });
});
