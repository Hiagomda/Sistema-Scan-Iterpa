const fetch = require('node-fetch');

const getCredentials = () => {
  const username = process.env.TEST_ADMIN_USERNAME;
  const password = process.env.TEST_ADMIN_PASSWORD;

  if (!username || !password) {
    throw new Error(
      'Defina TEST_ADMIN_USERNAME e TEST_ADMIN_PASSWORD antes de executar este script.'
    );
  }

  return { username, password };
};

const run = async () => {
  try {
    const creds = getCredentials();
    const backend = (process.env.BACKEND_URL || 'http://localhost:3000').trim();
    const res = await fetch(`${backend}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: creds.username, password: creds.password })
    });
    const data = await res.json();
    console.log('Status:', res.status);
    console.log('Body:', data);
  } catch (err) {
    console.error('Erro test login:', err);
  }
};

run();
