import http from 'http';

const data = JSON.stringify({
  text: "Hello this is a test"
});

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/speak',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(data)
  }
};

const req = http.request(options, (res) => {
  console.log(`Status: ${res.statusCode}`);
  console.log(`Headers: ${JSON.stringify(res.headers)}`);
  
  if (res.statusCode === 501) {
    console.log('TTS not configured - this is expected behavior');
  } else if (res.statusCode === 200) {
    console.log('TTS endpoint working - streaming audio');
  } else {
    console.log('Unexpected response');
  }
  
  res.on('data', (chunk) => {
    console.log(`Received ${chunk.length} bytes of audio data`);
  });
});

req.on('error', (e) => {
  console.error(`Request error: ${e.message}`);
});

req.write(data);
req.end();

console.log('Testing TTS endpoint...');
