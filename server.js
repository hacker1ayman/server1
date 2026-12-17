// Simple, reliable TCP proxy: Railway public endpoint -> pool.supportxmr.com:3333
// Fix vs. the earlier version: the client socket is paused until the outbound
// connection to the real pool is established, so the client's first bytes
// (xmrig's login handshake) can never be dropped before piping starts.

const net = require('net');

const TARGET_HOST = process.env.TARGET_HOST || 'pool.supportxmr.com';
const TARGET_PORT = parseInt(process.env.TARGET_PORT || '3333', 10);
// Must match the INTERNAL port you pointed the Railway TCP Proxy at (3333).
const LISTEN_PORT = parseInt(process.env.LISTEN_PORT || '3333', 10);

function log(msg) {
  console.log(`[${new Date().toISOString()}] ${msg}`);
}

const server = net.createServer((client) => {
  const clientAddr = `${client.remoteAddress}:${client.remotePort}`;
  log(`client connected: ${clientAddr}`);

  client.pause(); // hold incoming bytes until the real pool connection is ready

  const target = net.connect({ host: TARGET_HOST, port: TARGET_PORT });

  target.on('connect', () => {
    log(`connected to ${TARGET_HOST}:${TARGET_PORT} for ${clientAddr}`);
    client.pipe(target);
    target.pipe(client);
    client.resume();
  });

  const closeBoth = (reason) => {
    if (reason) log(`closing ${clientAddr}: ${reason}`);
    client.destroy();
    target.destroy();
  };

  client.on('error', (err) => closeBoth(`client error: ${err.message}`));
  target.on('error', (err) => closeBoth(`target error: ${err.message}`));
  client.on('close', () => closeBoth());
  target.on('close', () => closeBoth());
});

server.on('error', (err) => {
  console.error(`listen error on :${LISTEN_PORT}: ${err.message}`);
});

server.listen(LISTEN_PORT, () => {
  log(`listening on :${LISTEN_PORT} -> ${TARGET_HOST}:${TARGET_PORT}`);
});