// The match server on your own computer, for testing: node online/local.cjs
// It runs the function inside template.yaml as it is, with a table in memory and plain WebSockets in place of AWS.
// LAG and JITTER are ms each way, DROP is the share of messages lost: LAG=80 JITTER=40 DROP=0.01 node online/local.cjs
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), crypto = require('crypto');
const LAG = Number(process.env.LAG || 0), JITTER = Number(process.env.JITTER || 0), DROP = Number(process.env.DROP || 0), PORT = Number(process.env.PORT || 8124);

const table = new Map(), conns = new Map();
const no = name => Object.assign(new Error(name), { name });
const command = type => class { constructor(input) { Object.assign(this, { type, input }); } };
const aws = {
  '@aws-sdk/client-dynamodb': {
    GetItemCommand: command('get'), PutItemCommand: command('put'), DeleteItemCommand: command('delete'), UpdateItemCommand: command('update'),
    DynamoDBClient: class { async send({ type, input: q }) {
      const pk = (q.Key || q.Item).pk.S, old = table.get(pk);
      if (type === 'get') return { Item: old };
      if (type === 'put') { if (q.ConditionExpression && old) throw no('ConditionalCheckFailedException'); table.set(pk, q.Item); return {}; }
      if (type === 'update') { const v = q.ExpressionAttributeValues, n = { N: String(Number(old?.n.N ?? v[':from'].N) + Number(v[':one'].N)) }; table.set(pk, { ...q.Key, n }); return { Attributes: { n } }; } // the match number, the only one
      if (q.ConditionExpression && old?.conn?.S !== q.ExpressionAttributeValues[':c'].S) throw no('ConditionalCheckFailedException');
      table.delete(pk); return { Attributes: old };
    } },
  },
  '@aws-sdk/client-apigatewaymanagementapi': {
    PostToConnectionCommand: command('post'),
    ApiGatewayManagementApiClient: class { async send({ input: q }) { const c = conns.get(q.ConnectionId); if (!c) throw no('GoneException'); c.write(frame(q.Data)); } },
  },
};
const lines = fs.readFileSync(path.join(__dirname, 'template.yaml'), 'utf8').split(/\r?\n/), from = lines.findIndex(l => l.includes('ZipFile: |')) + 1;
let to = from; while (!lines[to].trim() || lines[to].startsWith('          ')) to++;
const mod = { exports: {} }; new Function('require', 'exports', 'process', lines.slice(from, to).map(l => l.slice(10)).join('\n'))(n => aws[n], mod.exports, { env: { TABLE: 'local' } });

function frame(s, op = 1) {
  const d = Buffer.from(s), n = d.length, h = n < 126 ? Buffer.from([0x80 | op, n]) : n < 65536 ? Buffer.from([0x80 | op, 126, n >> 8, n & 255]) : null;
  return Buffer.concat([h, d]);
}
const server = http.createServer((q, r) => r.end('Patang Pench match server'));
server.on('upgrade', (q, sock) => {
  const id = crypto.randomUUID(), call = (routeKey, body) => mod.exports.handler({ body, requestContext: { connectionId: id, routeKey, domainName: 'local', stage: 'live' } }).catch(e => console.error(e));
  sock.setNoDelay(true); sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(q.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n');
  conns.set(id, sock); let buf = Buffer.alloc(0);
  const bye = () => { if (conns.delete(id)) call('$disconnect'); sock.destroy(); };
  sock.on('data', d => {
    buf = Buffer.concat([buf, d]);
    while (buf.length >= 6) {
      const op = buf[0] & 15; let n = buf[1] & 127, at = 2; if (n === 126) { n = buf.readUInt16BE(2); at = 4; } else if (n === 127) return bye();
      if (buf.length < at + 4 + n) return;
      const mask = buf.subarray(at, at + 4), data = Buffer.from(buf.subarray(at + 4, at + 4 + n)); for (let i = 0; i < n; i++) data[i] ^= mask[i & 3]; buf = buf.subarray(at + 4 + n);
      if (op === 8) return bye(); if (op === 9) sock.write(frame(data, 10)); if (op !== 1) continue;
      const s = data.toString(), fight = s.startsWith('{"a":"m"'); if (fight && Math.random() < DROP) continue;
      setTimeout(() => call('$default', s), fight ? LAG + Math.random() * JITTER : 0); // each on its own, so they can overtake each other, as on AWS
    }
  });
  sock.on('close', bye); sock.on('error', bye);
});
server.listen(PORT, '127.0.0.1', () => console.log(`match server on ws://127.0.0.1:${PORT}, lag ${LAG} to ${LAG + JITTER} ms, drops ${DROP * 100}%`));
