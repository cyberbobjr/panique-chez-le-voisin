import assert from 'node:assert/strict'
import { test } from 'node:test'
import { renderDashboard } from '../scripts/dashboard.mjs'

// Fake identifiers only: they exercise the real build path without private values.
const configs = {
  account: { accountId: 'fake-account-0000' },
  production: {
    d1_databases: [
      { database_name: 'fake-production-db', database_id: 'fake-production-id-0000' },
    ],
  },
  staging: {
    d1_databases: [
      { database_name: 'fake-staging-db', database_id: 'fake-staging-id-0000' },
    ],
  },
}
const identifiers = [
  'fake-account-0000',
  'fake-production-id-0000',
  'fake-staging-id-0000',
]

test('deployable dashboard keeps Cloudflare identifiers out even when configs exist', async () => {
  const html = await renderDashboard({ local: false, configs })
  for (const id of identifiers) assert.equal(html.includes(id), false)
})

test('local dashboard embeds the configured Cloudflare identifiers', async () => {
  const html = await renderDashboard({ local: true, configs })
  for (const id of identifiers) assert.equal(html.includes(id), true)
})
