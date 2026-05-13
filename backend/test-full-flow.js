const http = require('http');

async function runTest() {
  const loginData = JSON.stringify({
    email: 'test@example.com',
    password: 'password123'
  });

  const loginOptions = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/login',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': loginData.length
    }
  };

  const loginRes = await new Promise((resolve) => {
    const req = http.request(loginOptions, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => resolve({ statusCode: res.statusCode, body: JSON.parse(body) }));
    });
    req.write(loginData);
    req.end();
  });

  if (loginRes.statusCode !== 200) {
    console.error('Login Failed:', loginRes.body);
    process.exit(1);
  }

  const token = loginRes.body.token;
  const selfId = loginRes.body.user.id;
  console.log('Login Success. Token acquired.');

  // Now search for users to find a participant
  const searchOptions = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/users?q=',
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}` }
  };

  const searchRes = await new Promise((resolve) => {
    const req = http.request(searchOptions, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => resolve({ statusCode: res.statusCode, body: JSON.parse(body) }));
    });
    req.end();
  });

  if (searchRes.statusCode !== 200 || searchRes.body.length === 0) {
    console.error('No other users found to chat with.');
    process.exit(1);
  }

  const participantId = searchRes.body[0]._id;
  console.log('Found participant:', participantId);

  // Now create conversation
  const convData = JSON.stringify({ participantId });
  const convOptions = {
    hostname: 'localhost',
    port: 5000,
    path: '/api/chat/conversations',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': convData.length,
      'Authorization': `Bearer ${token}`
    }
  };

  const convRes = await new Promise((resolve) => {
    const req = http.request(convOptions, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => resolve({ statusCode: res.statusCode, body: JSON.parse(body) }));
    });
    req.write(convData);
    req.end();
  });

  console.log('CONV STATUS:', convRes.statusCode);
  console.log('CONV BODY:', convRes.body);
  process.exit(convRes.statusCode === 201 || convRes.statusCode === 200 ? 0 : 1);
}

runTest().catch(console.error);
