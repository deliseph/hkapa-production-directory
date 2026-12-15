import {sqliteTable,text,integer} from 'drizzle-orm/sqlite-core'
export const records=sqliteTable('records',{id:text('id').primaryKey(),data:text('data').notNull()})
export const productions=sqliteTable('productions',{id:text('id').primaryKey(),owner:text('owner').notNull(),share:text('share').unique(),data:text('data').notNull()})
export const revisions=sqliteTable('revisions',{id:text('id').primaryKey(),production:text('production').notNull(),owner:text('owner').notNull(),revision:integer('revision').notNull(),data:text('data').notNull()})
export const drafts=sqliteTable('drafts',{id:text('id').primaryKey(),owner:text('owner').notNull(),stamp:text('stamp').notNull(),data:text('data').notNull()})
