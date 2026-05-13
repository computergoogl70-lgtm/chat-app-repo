const http = require('http');

// Replace these with actual IDs from your database if possible, 
// or I'll just use dummy ones to see if I get a 401/403/500
const data = JSON.stringify({
  participantId: '69fbd76159079d26f7a8e052' // Using the ID from the successful registration earlier
});

const options = {
  hostname: 'localhost',
  port: 5000,
  path: '/api/chat/conversations',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length,
    'Authorization': 'Bearer REPLACE_WITH_VALID_TOKEN' 
  }
};

const req = http.request(options, (res) => {
  let body = '';
  res.on('data', (chunk) => body += chunk);
  res.on('end', () => {
    console.log('STATUS:', res.statusCode);
    console.log('BODY:', body);
    process.exit(res.statusCode === 201 || res.statusCode === 200 ? 0 : 1);
  });
});

req.on('error', (e) => {
  console.error(`problem with request: ${e.message}`);
  process.exit(1);
});

req.write(data);
req.end();
