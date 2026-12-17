
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { calculateMergeReadiness } from './mergeReadiness.service.js';

const now = new Date('2026-12-11T00:00:00.000Z');

const completeCoverage = {
  status: 'complete' as const,
  isComplete: true,
  totalFiles: 13,
  reviewedFiles: 13,
  skippedFiles: [] as string[],
  totalChunks: 20,
  reviewedChunks: 20,
};

const partialCoverage = {
  ...completeCoverage,
  status: 'partial' as const,
  isComplete: false,
  reviewedFiles: 8,
  skippedFiles: ['src/large-file.ts'],
};

const validInput = {
  state: 'open' as const,
  merged: false,
  now,
  aiReview: {
    riskLevel: 'low' as const,
    findings: [],
    reviewCoverage: completeCoverage,
  },
  securityReview: {
    status: 'complete' as const,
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
  it('returns ready when all evidence passes and both reviews are complete', () => {
    const result = calculateMergeReadiness(validInput);

    assert.equal(result.status, 'ready');
    assert.equal(result.canMergeBasedOnAvailableEvidence, true);
    assert.equal(result.confidence, 'medium');
  });

  it('returns insufficient_data when AI review is missing', () => {
    const result = calculateMergeReadiness({
      ...validInput,
      aiReview: undefined,
    });

    assert.equal(result.status, 'insufficient_data');
    assert.equal(result.canMergeBasedOnAvailableEvidence, false);
  });

  it('returns insufficient_data when AI review coverage is partial', () => {
    const result = calculateMergeReadiness({
      ...validInput,
      aiReview: {
        ...validInput.aiReview,
        reviewCoverage: partialCoverage,
      },
    });

    assert.equal(result.status, 'insufficient_data');
    assert.equal(result.canMergeBasedOnAvailableEvidence, false);

    assert.equal(
      result.missingEvidence.some((item) =>
        item.includes('AI code review is incomplete')
      ),
      true
    );
  });

  it('returns insufficient_data when AI review coverage is missing', () => {
    const { reviewCoverage, ...legacyAIReview } = validInput.aiReview;

    const result = calculateMergeReadiness({
      ...validInput,
      aiReview: legacyAIReview,
    });

    assert.equal(result.status, 'insufficient_data');
    assert.equal(result.canMergeBasedOnAvailableEvidence, false);
  });

  it('returns insufficient_data when partial AI coverage has high aggregate risk but no serious findings', () => {
    const result = calculateMergeReadiness({
      ...validInput,
      aiReview: {
        ...validInput.aiReview,
        riskLevel: 'high',
        findings: [],
        reviewCoverage: partialCoverage,
      },
    });

    assert.equal(result.status, 'insufficient_data');
    assert.equal(result.canMergeBasedOnAvailableEvidence, false);

    assert.equal(
      result.blockers.some((item) =>
        item.includes('AI review reports HIGH risk')
      ),
      false
    );

    assert.ok(
      result.missingEvidence.some((item) =>
        item.includes('AI code review is incomplete')
      )
    );
  });

  it('returns blocked when partial AI coverage contains an actual high severity finding', () => {
    const result = calculateMergeReadiness({
      ...validInput,
      aiReview: {
        ...validInput.aiReview,
        riskLevel: 'high',
        findings: [
          {
            severity: 'high',
            title: 'High severity issue in reviewed code',
          },
        ],
        reviewCoverage: partialCoverage,
      },
    });

    assert.equal(result.status, 'blocked');
    assert.equal(result.canMergeBasedOnAvailableEvidence, false);

    assert.ok(
      result.blockers.includes(
        'HIGH finding: High severity issue in reviewed code'
      )
    );
  });

  it('returns blocked for critical security findings', () => {
    const result = calculateMergeReadiness({
      ...validInput,
      securityReview: {
        ...validInput.securityReview,
        riskLevel: 'critical',
        findings: [
          {
            severity: 'critical',
            title: 'Critical security issue',
          },
        ],
      },
    });

    assert.equal(result.status, 'blocked');
  });

  it('returns blocked when AI review risk level is high even without findings', () => {
    const result = calculateMergeReadiness({
      ...validInput,
      aiReview: {
        ...validInput.aiReview,
        riskLevel: 'high',
        findings: [],
      },
    });

    assert.equal(result.status, 'blocked');
    assert.equal(result.canMergeBasedOnAvailableEvidence, false);
  });

  it('returns blocked when complete security review risk level is critical even without findings', () => {
    const result = calculateMergeReadiness({
      ...validInput,
      securityReview: {
        ...validInput.securityReview,
        riskLevel: 'critical',
        findings: [],
      },
    });

    assert.equal(result.status, 'blocked');
    assert.equal(result.canMergeBasedOnAvailableEvidence, false);
  });

  it('returns blocked when changes are requested', () => {
    const result = calculateMergeReadiness({
      ...validInput,
      githubContext: {
        ...validInput.githubContext,
        reviewStatus: {
          ...validInput.githubContext.reviewStatus,
          totalCount: 2,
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
          passedCount: 1,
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

  it('preserves CI failure when GitHub review counts are invalid', () => {
    const result = calculateMergeReadiness({
      ...validInput,
      githubContext: {
        ...validInput.githubContext,
        reviewStatus: {
          ...validInput.githubContext.reviewStatus,
          totalCount: 0,
        },
        checksStatus: {
          ...validInput.githubContext.checksStatus,
          passedCount: 1,
          failedCount: 1,
          status: 'failure',
        },
      },
    });

    assert.equal(result.status, 'blocked');

    assert.equal(
      result.checks.find((check) => check.id === 'reviews')?.status,
      'unknown'
    );

    assert.equal(
      result.checks.find((check) => check.id === 'ci')?.status,
      'failed'
    );

    assert.ok(
      result.blockers.some((item) => item.includes('CI check(s) failed'))
    );
  });

  it('preserves merge conflict when CI counts are invalid', () => {
    const result = calculateMergeReadiness({
      ...validInput,
      githubContext: {
        ...validInput.githubContext,
        checksStatus: {
          ...validInput.githubContext.checksStatus,
          totalCount: 1,
          passedCount: 2,
          failedCount: 0,
          pendingCount: 0,
          status: 'success',
        },
        mergeability: {
          state: 'conflicting',
          mergeStateStatus: 'dirty',
        },
      },
    });

    assert.equal(result.status, 'blocked');

    assert.equal(
      result.checks.find((check) => check.id === 'ci')?.status,
      'unknown'
    );

    assert.equal(
      result.checks.find((check) => check.id === 'reviews')?.status,
      'passed'
    );

    assert.equal(
      result.checks.find((check) => check.id === 'mergeability')?.status,
      'failed'
    );

    assert.ok(
      result.blockers.includes('GitHub reports merge conflicts.')
    );
  });

  it('preserves valid CI and mergeability when review counts are invalid', () => {
    const result = calculateMergeReadiness({
      ...validInput,
      githubContext: {
        ...validInput.githubContext,
        reviewStatus: {
          ...validInput.githubContext.reviewStatus,
          totalCount: 0,
        },
      },
    });

    assert.equal(result.status, 'insufficient_data');

    assert.equal(
      result.checks.find((check) => check.id === 'reviews')?.status,
      'unknown'
    );

    assert.equal(
      result.checks.find((check) => check.id === 'ci')?.status,
      'passed'
    );

    assert.equal(
      result.checks.find((check) => check.id === 'mergeability')?.status,
      'passed'
    );
  });

  it('returns insufficient_data when CI status is invalid', () => {
    const result = calculateMergeReadiness({
      ...validInput,
      githubContext: {
        ...validInput.githubContext,
        checksStatus: {
          ...validInput.githubContext.checksStatus,
          status: 'unexpected' as 'success',
        },
      },
    });

    assert.equal(result.status, 'insufficient_data');
    assert.equal(result.canMergeBasedOnAvailableEvidence, false);

    assert.equal(
      result.checks.find((check) => check.id === 'ci')?.status,
      'unknown'
    );

    assert.ok(
      result.missingEvidence.some((item) =>
        item.toLowerCase().includes('ci')
      )
    );
  });

  it('returns insufficient_data when security review is partial', () => {
    const result = calculateMergeReadiness({
      ...validInput,
      securityReview: {
        ...validInput.securityReview,
        status: 'partial',
      },
    });

    assert.equal(result.status, 'insufficient_data');
    assert.equal(result.canMergeBasedOnAvailableEvidence, false);

    assert.ok(
      result.missingEvidence.some((item) =>
        item.includes('Security analysis is incomplete')
      )
    );
  });

  it('returns insufficient_data when legacy security review status is missing', () => {
    const { status, ...legacySecurityReview } =
      validInput.securityReview;

    const result = calculateMergeReadiness({
      ...validInput,
      securityReview: legacySecurityReview,
    });

    assert.equal(result.status, 'insufficient_data');
    assert.equal(result.canMergeBasedOnAvailableEvidence, false);
  });

  it('returns blocked when partial security review contains a critical finding', () => {
    const result = calculateMergeReadiness({
      ...validInput,
      securityReview: {
        status: 'partial',
        riskLevel: 'critical',
        findings: [
          {
            severity: 'critical',
            title: 'Critical issue in partial security analysis',
          },
        ],
      },
    });

    assert.equal(result.status, 'blocked');
    assert.equal(result.canMergeBasedOnAvailableEvidence, false);

    assert.ok(
      result.blockers.includes(
        'CRITICAL finding: Critical issue in partial security analysis'
      )
    );
  });
});
