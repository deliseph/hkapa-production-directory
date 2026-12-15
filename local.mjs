import { createServer } from 'node:http'
import { database } from './db.mjs'
import app from './dist/server/index.js'

const port = Number(process.env.PORT || 3000)
const host = '127.0.0.1'
const origin = 'http://' + host + ':' + port
const DB = database('demo.sqlite')
createServer(async (req, res) => {
  if (req.headers.host !== host + ':' + port ||
      (req.headers.origin && req.headers.origin !== origin)) {
    res.writeHead(403).end()
    return
  }
  try {
    const headers = new Headers(req.headers)
    headers.set('oai-authenticated-user-id', 'local-demo')
    const init = { method: req.method, headers }
    if (req.method === 'POST') Object.assign(init, { body: req, duplex: 'half' })
    const response = await app.fetch(new Request(origin + req.url, init), { DB })
    res.writeHead(response.status, Object.fromEntries(response.headers))
    res.end(Buffer.from(await response.arrayBuffer()))
  } catch (error) {
    console.error(error.message)
    res.writeHead(500).end('Request failed')
  }
}).listen(port, host, () => console.log('Local demo at ' + origin))
