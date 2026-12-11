
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { calculateMergeReadiness } from './mergeReadiness.service.js';

const now = new Date('2026-12-11T00:00:00.000Z');

const validInput = {
  state: 'open' as const,
  merged: false,
  now,
  aiReview: {
    riskLevel: 'low' as const,
    findings: [],
  },
  securityReview: {
    riskLevel: 'low' as const,
    findings: [],
  },
  githubContext: {
    reviewStatus: {
      totalCount: 1,
      approvedCount: 1,
      changesRequestedCount: 0,
      pendingCount: 0,
      commentCount: 0,
    },
    checksStatus: {
      totalCount: 2,
      passedCount: 2,
      failedCount: 0,
      pendingCount: 0,
      status: 'success' as const,
    },
    mergeability: {
      state: 'mergeable' as const,
      mergeStateStatus: 'clean',
    },
    syncedAt: now,
  },
};

describe('calculateMergeReadiness', () => {
  it('returns ready when all evidence passes', () => {
    const result = calculateMergeReadiness(validInput);
    assert.equal(result.status, 'ready');
    assert.equal(result.canMergeBasedOnAvailableEvidence, true);
  });

  it('returns insufficient_data when AI review is missing', () => {
    const result = calculateMergeReadiness({
      ...validInput,
      aiReview: undefined,
    });
    assert.equal(result.status, 'insufficient_data');
  });

  it('returns blocked for critical security findings', () => {
    const result = calculateMergeReadiness({
      ...validInput,
      securityReview: {
        riskLevel: 'critical',
        findings: [{ severity: 'critical', title: 'Critical security issue' }],
      },
    });
    assert.equal(result.status, 'blocked');
  });

  it('returns blocked when changes are requested', () => {
    const result = calculateMergeReadiness({
      ...validInput,
      githubContext: {
        ...validInput.githubContext,
        reviewStatus: {
          ...validInput.githubContext.reviewStatus,
          changesRequestedCount: 1,
        },
      },
    });
    assert.equal(result.status, 'blocked');
  });

  it('returns blocked when CI checks fail', () => {
    const result = calculateMergeReadiness({
      ...validInput,
      githubContext: {
        ...validInput.githubContext,
        checksStatus: {
          ...validInput.githubContext.checksStatus,
          failedCount: 1,
          status: 'failure',
        },
      },
    });
    assert.equal(result.status, 'blocked');
  });

  it('returns blocked when merge conflicts exist', () => {
    const result = calculateMergeReadiness({
      ...validInput,
      githubContext: {
        ...validInput.githubContext,
        mergeability: {
          state: 'conflicting',
          mergeStateStatus: 'dirty',
        },
      },
    });
    assert.equal(result.status, 'blocked');
  });

  it('returns insufficient_data when GitHub context is stale', () => {
    const result = calculateMergeReadiness({
      ...validInput,
      githubContext: {
        ...validInput.githubContext,
        syncedAt: new Date('2026-12-01T00:00:00.000Z'),
      },
    });
    assert.equal(result.status, 'insufficient_data');
  });

  it('returns needs_attention when reviews are pending', () => {
    const result = calculateMergeReadiness({
      ...validInput,
      githubContext: {
        ...validInput.githubContext,
        reviewStatus: {
          ...validInput.githubContext.reviewStatus,
          pendingCount: 1,
        },
      },
    });
    assert.equal(result.status, 'needs_attention');
  });

  it('returns already_merged for an already merged PR', () => {
    const result = calculateMergeReadiness({
      ...validInput,
      merged: true,
    });

    assert.equal(result.status, 'already_merged');
    assert.equal(result.canMergeBasedOnAvailableEvidence, false);
    assert.equal(
      result.warnings.includes(
        'This pull request has already been merged.'
      ),
      true
    );
  });
});
