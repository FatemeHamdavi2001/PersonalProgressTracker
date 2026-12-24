import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';
import expressApp from '../../server';

test('chat API rejects requests without a Firebase bearer token', async () => {
  const server = createServer(expressApp);
  await new Promise<void>(resolve => server.listen(0, resolve));

  try {
    const address = server.address();
    assert.ok(address && typeof address === 'object');
    const response = await fetch(`http://127.0.0.1:${address.port}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [{ role: 'user', text: 'hello' }] })
    });

    assert.equal(response.status, 401);
    const body = await response.json() as { error?: string };
    assert.match(body.error || '', /وارد حساب کاربری/);
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});
