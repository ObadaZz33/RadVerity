import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const marketReviewRateLimits = sqliteTable('market_review_rate_limits', {
  bucket: text('bucket').primaryKey(),
  requestCount: integer('request_count').notNull().default(0),
  expiresAt: integer('expires_at').notNull(),
});

export const reportJobs = sqliteTable('report_jobs', {
  id: text('id').primaryKey(),
  receiptHash: text('receipt_hash').notNull().unique(),
  ownerId: text('owner_id'),
  inputJson: text('input_json').notNull(),
  status: text('status').notNull(),
  reportJson: text('report_json'),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
  expiresAt: integer('expires_at').notNull(),
  leaseUntil: integer('lease_until'),
  leaseToken: text('lease_token'),
  claimedBy: text('claimed_by'),
  attempts: integer('attempts').notNull().default(0),
});
