import { DatabaseSync } from 'node:sqlite'
import { readFileSync, readdirSync } from 'node:fs'

// Minimal local adapter for the worker's D1 queries.
export function database(file = ':memory:') {
  const sqlite = new DatabaseSync(file)
  function transaction(fn) {
    sqlite.exec('BEGIN IMMEDIATE')
    try {
      const result = fn()
      sqlite.exec('COMMIT')
      return result
    } catch (error) {
      sqlite.exec('ROLLBACK')
      throw error
    }
  }
  sqlite.exec('CREATE TABLE IF NOT EXISTS applied_migrations (file TEXT PRIMARY KEY)')
  transaction(() => {
    for (const name of readdirSync('drizzle').filter(n => n.endsWith('.sql')).sort()) {
      if (sqlite.prepare('SELECT file FROM applied_migrations WHERE file=?').get(name)) continue
      sqlite.exec(readFileSync('drizzle/' + name, 'utf8'))
      sqlite.prepare('INSERT INTO applied_migrations VALUES (?)').run(name)
    }
  })
  return {
    prepare(sql) {
      const statement = sqlite.prepare(sql)
      const bind = (...args) => ({
        bind,
        first: () => statement.get(...args) ?? null,
        all: () => ({ results: statement.all(...args) }),
        run: () => ({ meta: statement.run(...args) })
      })
      return bind()
    },
    batch: queries => transaction(() => queries.map(q => q.run())),
    close: () => sqlite.close()
  }
}
