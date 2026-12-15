import assert from 'node:assert/strict'
import { test } from 'node:test'
import { JSDOM } from 'jsdom'
import { database } from './db.mjs'
import app from './dist/server/index.js'

test('directory, bilingual roles, version history, Excel export and access', async t => {
  const DB = database()
  t.after(() => DB.close())
  const call = (path, options = {}, user = 'editor') => app.fetch(
    new Request('https://demo.local' + path, {
      ...options, headers: { ...options.headers, 'oai-authenticated-user-id': user }
    }), { DB })
  const post = (action, list) => call('/api', {
    method: 'POST', headers: { 'x-directory': 'edit' },
    body: JSON.stringify({ action, list })
  })
  assert.equal((await call('/api', {}, '')).status, 401)
  const { people } = await (await call('/api')).json()
  assert.ok(people.length && people.every(p => p.email.endsWith('@example.org')))
  const dom = new JSDOM(await (await call('/')).text(), {
    url: 'https://demo.local', runScripts: 'dangerously',
    beforeParse(w) {
      w.fetch = call
      w.setImmediate = setImmediate
      w.scrollTo = w.HTMLDialogElement.prototype.close = () => {}
    }
  })
  const w = dom.window
  t.after(() => w.close())
  await new Promise(resolve => setImmediate(resolve))
  const el = s => w.document.querySelector(s)
  assert.ok(el('.unit'))
  el('#productions').click()
  el('#create').click()
  const select = el('[data-picker=role]')
  select.value = 'Stage Manager'
  select.dispatchEvent(new w.Event('change'))
  assert.equal(el('[data-key=zhRole]').value, '舞台監督')
  const input = { id: crypto.randomUUID(), name: 'Demo',
    members: [{ id: people[0].id, role: select.value, zhRole: el('[data-key=zhRole]').value }] }
  const draft = await (await post('saveDraft', input)).json()
  assert.equal(draft.revision, 0)
  const first = (await (await post('saveList', draft)).json()).lists[0]
  first.members[0].role = 'Stage Coordinator'
  const current = (await (await post('saveList', first)).json()).lists[0]
  assert.equal(current.revision, 2)
  assert.deepEqual(current.members[0].changes, ['role'])
  const history = '/api?history=' + input.id + '&revision=1'
  assert.equal((await (await call(history)).json()).members[0].role, 'Stage Manager')
  assert.equal((await call(history, {}, 'another-user')).status, 404)
  assert.equal((await post('saveList', first)).status, 409)
  const workbook = await w.excelSource(await w.makeXlsx(current))
  assert.ok((await workbook.read(0)).rows.flat().includes('Stage Coordinator'))
})
