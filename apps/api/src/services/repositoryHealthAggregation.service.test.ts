import test from 'node:test';
import assert from 'node:assert/strict';

import type { IPullRequest } from '../models/PullRequest.js';

import {
  calculatePRActivity,
  calculateMaintenance,
} from './repositoryHealthAggregation.service.js';

const now = new Date('2026-12-18T00:00:00.000Z');

const createPR = (
  reviewCount?: number,
  syncedAt?: Date
): IPullRequest =>
  ({
    githubCreatedAt: new Date('2026-12-15T00:00:00.000Z'),
    ...(reviewCount !== undefined && syncedAt
      ? {
          githubContext: {
            reviewStatus: {
              totalCount: reviewCount,
            },
            syncedAt,
          },
        }
      : {}),
  }) as unknown as IPullRequest;

test('returns null when repository has no pull requests', () => {
  assert.equal(calculatePRActivity([], now), null);
});

test('does not award review credit when review metadata is missing', () => {
  const prs = Array.from({ length: 4 }, () => createPR());

  assert.equal(calculatePRActivity(prs, now), 35);
});

test('awards review credit for recent reviewed pull requests', () => {
  const prs = Array.from({ length: 4 }, () =>
    createPR(2, new Date('2026-12-17T00:00:00.000Z'))
  );

  assert.equal(calculatePRActivity(prs, now), 65);
});

test('does not award review credit for stale review metadata', () => {
  const prs = Array.from({ length: 4 }, () =>
    createPR(2, new Date('2026-01-01T00:00:00.000Z'))
  );

  assert.equal(calculatePRActivity(prs, now), 35);
});

test('returns zero activity score when no PRs were created in the activity window', () => {
  const prs = [
    ({
      githubCreatedAt: new Date('2026-10-01T00:00:00.000Z'),
    }) as unknown as IPullRequest,
  ];

  assert.equal(calculatePRActivity(prs, now), 0);
});

test('returns null maintenance score for a future push date', () => {
  assert.equal(
    calculateMaintenance(
      new Date('2026-12-19T00:00:00.000Z'),
      false,
      false,
      now
    ),
    null
  );
});

test('returns 100 maintenance score for a recent valid push', () => {
  assert.equal(
    calculateMaintenance(
      new Date('2026-12-15T00:00:00.000Z'),
      false,
      false,
      now
    ),
    100
  );
});

test('does not score archived or disabled repositories', () => {
  const pushedAt = new Date('2026-12-15T00:00:00.000Z');

  assert.equal(
    calculateMaintenance(pushedAt, true, false, now),
    null
  );

  assert.equal(
    calculateMaintenance(pushedAt, false, true, now),
    null
  );
});
