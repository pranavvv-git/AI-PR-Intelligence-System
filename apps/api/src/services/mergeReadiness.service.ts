export type ReadinessStatus =
  | 'ready'
  | 'needs_attention'
  | 'blocked'
  | 'insufficient_data'
  | 'already_merged';

type Severity = 'critical' | 'high' | 'medium' | 'low';
type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

interface ReviewFinding {
  severity: Severity;
  title: string;
}

interface ReviewCoverageInput {
  status: 'complete' | 'partial';
  isComplete: boolean;
  totalFiles: number;
  reviewedFiles: number;
  skippedFiles: string[];
  totalChunks: number;
  reviewedChunks: number;
}

interface AIReviewInput {
  riskLevel: RiskLevel;
  findings: ReviewFinding[];
  reviewCoverage?: ReviewCoverageInput;
}

interface SecurityReviewInput {
  status?: 'complete' | 'partial';
  riskLevel: RiskLevel;
  findings: ReviewFinding[];
}

interface GitHubContextInput {
  reviewStatus: {
    totalCount: number;
    approvedCount: number;
    changesRequestedCount: number;
    pendingCount: number;
    commentCount: number;
  };
  checksStatus: {
    totalCount: number;
    passedCount: number;
    failedCount: number;
    pendingCount: number;
    status: 'success' | 'failure' | 'pending' | 'unknown';
  };
  mergeability: {
    state: 'mergeable' | 'conflicting' | 'unknown';
    mergeStateStatus: string;
  };
  syncedAt: Date;
}

export interface MergeReadinessInput {
  state: 'open' | 'closed';
  merged: boolean;
  aiReview?: AIReviewInput;
  securityReview?: SecurityReviewInput;
  githubContext?: GitHubContextInput;
  now?: Date;
  maxContextAgeHours?: number;
}

export interface ReadinessCheck {
  id: string;
  label: string;
  status: 'passed' | 'failed' | 'pending' | 'unknown';
  detail: string;
}

export interface MergeReadinessResult {
  status: ReadinessStatus;
  canMergeBasedOnAvailableEvidence: boolean;
  confidence: 'high' | 'medium' | 'low';
  checks: ReadinessCheck[];
  blockers: string[];
  warnings: string[];
  missingEvidence: string[];
  evaluatedAt: Date;
}

const DEFAULT_MAX_CONTEXT_AGE_HOURS = 24;

const VALID_CI_STATUSES = [
  'success',
  'failure',
  'pending',
  'unknown',
] as const;

const isValidCount = (value: number): boolean =>
  Number.isInteger(value) && value >= 0;

const hasValidReviewCounts = (
  context: GitHubContextInput
): boolean => {
  const reviews = context.reviewStatus;

  const counts = [
    reviews.totalCount,
    reviews.approvedCount,
    reviews.changesRequestedCount,
    reviews.pendingCount,
    reviews.commentCount,
  ];

  return (
    counts.every(isValidCount) &&
    reviews.approvedCount + reviews.changesRequestedCount <=
      reviews.totalCount
  );
};

const hasValidCICounts = (
  context: GitHubContextInput
): boolean => {
  const checks = context.checksStatus;

  const counts = [
    checks.totalCount,
    checks.passedCount,
    checks.failedCount,
    checks.pendingCount,
  ];

  if (
    !VALID_CI_STATUSES.includes(checks.status) ||
    !counts.every(isValidCount) ||
    checks.passedCount +
      checks.failedCount +
      checks.pendingCount >
      checks.totalCount
  ) {
    return false;
  }

  if (
    checks.status === 'success' &&
    (checks.totalCount === 0 ||
      checks.failedCount > 0 ||
      checks.pendingCount > 0)
  ) {
    return false;
  }

  if (
    checks.status === 'failure' &&
    checks.failedCount === 0
  ) {
    return false;
  }

  if (
    checks.status === 'pending' &&
    checks.pendingCount === 0
  ) {
    return false;
  }

  return true;
};

const hasValidMergeability = (
  context: GitHubContextInput
): boolean =>
  ['mergeable', 'conflicting', 'unknown'].includes(
    context.mergeability.state
  );

export const calculateMergeReadiness = (
  input: MergeReadinessInput
): MergeReadinessResult => {
  const evaluatedAt = input.now ?? new Date();

  const maxAgeHours =
    input.maxContextAgeHours ?? DEFAULT_MAX_CONTEXT_AGE_HOURS;

  const checks: ReadinessCheck[] = [];
  const blockers: string[] = [];
  const warnings: string[] = [];
  const missingEvidence: string[] = [];

  const addCheck = (
    id: string,
    label: string,
    status: ReadinessCheck['status'],
    detail: string
  ) => {
    checks.push({ id, label, status, detail });
  };

  const addBlocker = (message: string) => {
    if (!blockers.includes(message)) {
      blockers.push(message);
    }
  };

  const addMissingEvidence = (message: string) => {
    if (!missingEvidence.includes(message)) {
      missingEvidence.push(message);
    }
  };

  if (input.merged) {
    addCheck(
      'pr_state',
      'Pull request state',
      'passed',
      'Pull request has already been merged.'
    );

    return {
      status: 'already_merged',
      canMergeBasedOnAvailableEvidence: false,
      confidence: 'high',
      checks,
      blockers,
      warnings: ['This pull request has already been merged.'],
      missingEvidence,
      evaluatedAt,
    };
  }

  if (input.state !== 'open') {
    addBlocker('Pull request is not open.');

    addCheck(
      'pr_state',
      'Pull request state',
      'failed',
      'Pull request is closed.'
    );
  } else {
    addCheck(
      'pr_state',
      'Pull request state',
      'passed',
      'Pull request is open.'
    );
  }

  const isAIReviewComplete =
    Boolean(input.aiReview?.reviewCoverage?.isComplete) &&
    input.aiReview?.reviewCoverage?.status === 'complete';

  const isSecurityReviewComplete =
    input.securityReview?.status === 'complete';

  if (!input.aiReview) {
    addMissingEvidence('AI code review is unavailable.');
  } else if (!isAIReviewComplete) {
    addMissingEvidence(
      'AI code review is incomplete. Complete review coverage is required.'
    );

    warnings.push(
      'AI review coverage is incomplete. Merge readiness cannot be confirmed.'
    );
  }

  if (!input.securityReview) {
    addMissingEvidence('Security analysis is unavailable.');
  } else if (!isSecurityReviewComplete) {
    addMissingEvidence(
      'Security analysis is incomplete or has an unknown status. Complete security analysis is required.'
    );

    warnings.push(
      'Security analysis is incomplete. Merge readiness cannot be confirmed.'
    );
  }

  if (isAIReviewComplete && isSecurityReviewComplete) {
    addCheck(
      'analysis',
      'Code and security analysis',
      'passed',
      'Both analyses are available and complete.'
    );
  } else {
    addCheck(
      'analysis',
      'Code and security analysis',
      'unknown',
      'Both AI review coverage and security analysis must be complete.'
    );
  }

  const reviews = [
    {
      name: 'AI review',
      review: input.aiReview,
      isComplete: isAIReviewComplete,
    },
    {
      name: 'Security review',
      review: input.securityReview,
      isComplete: isSecurityReviewComplete,
    },
  ];

  for (const { name, review, isComplete } of reviews) {
    if (!review) continue;

    if (
      isComplete &&
      (review.riskLevel === 'critical' ||
        review.riskLevel === 'high')
    ) {
      addBlocker(
        `${name} reports ${review.riskLevel.toUpperCase()} risk.`
      );
    }

    for (const finding of review.findings) {
      if (
        finding.severity === 'critical' ||
        finding.severity === 'high'
      ) {
        addBlocker(
          `${finding.severity.toUpperCase()} finding: ${finding.title}`
        );
      }
    }
  }

  const context = input.githubContext;

  if (!context) {
    addMissingEvidence(
      'GitHub review, CI, and mergeability context is unavailable.'
    );

    addCheck(
      'github_context',
      'GitHub context',
      'unknown',
      'Synchronize the pull request to retrieve GitHub context.'
    );
  } else {
    const syncedAt = new Date(context.syncedAt);

    const ageHours =
      (evaluatedAt.getTime() - syncedAt.getTime()) /
      (1000 * 60 * 60);

    const validMaxAge =
      Number.isFinite(maxAgeHours) && maxAgeHours >= 0;

    const isStale =
      !Number.isFinite(ageHours) ||
      ageHours < 0 ||
      !validMaxAge ||
      ageHours > maxAgeHours;

    if (isStale) {
      addMissingEvidence(
        'GitHub context is stale or has an invalid sync timestamp.'
      );

      addCheck(
        'github_context',
        'GitHub context freshness',
        'unknown',
        'Synchronize the pull request again before using GitHub review, CI, or mergeability results.'
      );
    } else {
      addCheck(
        'github_context',
        'GitHub context freshness',
        'passed',
        `Context synced ${ageHours.toFixed(1)} hours ago.`
      );

      if (!hasValidReviewCounts(context)) {
        addMissingEvidence(
          'GitHub review counts are inconsistent or invalid.'
        );

        addCheck(
          'reviews',
          'GitHub reviews',
          'unknown',
          'GitHub review counts are inconsistent.'
        );
      } else if (context.reviewStatus.changesRequestedCount > 0) {
        addBlocker(
          `${context.reviewStatus.changesRequestedCount} reviewer(s) requested changes.`
        );

        addCheck(
          'reviews',
          'GitHub reviews',
          'failed',
          'Changes have been requested.'
        );
      } else if (context.reviewStatus.pendingCount > 0) {
        warnings.push('One or more GitHub reviews are pending.');

        addCheck(
          'reviews',
          'GitHub reviews',
          'pending',
          'Reviews are still pending.'
        );
      } else if (context.reviewStatus.approvedCount > 0) {
        addCheck(
          'reviews',
          'GitHub reviews',
          'passed',
          `${context.reviewStatus.approvedCount} approval(s) recorded. Required approval count is not known.`
        );

        warnings.push(
          'Repository approval requirements have not been verified.'
        );
      } else {
        addMissingEvidence('No GitHub approval is recorded.');

        addCheck(
          'reviews',
          'GitHub reviews',
          'unknown',
          'No approval is recorded.'
        );
      }

      if (!hasValidCICounts(context)) {
        addMissingEvidence(
          'GitHub CI counts or status are inconsistent or invalid.'
        );

        addCheck(
          'ci',
          'CI checks',
          'unknown',
          'GitHub CI counts and status are inconsistent.'
        );
      } else if (
        context.checksStatus.failedCount > 0 ||
        context.checksStatus.status === 'failure'
      ) {
        addBlocker(
          `${context.checksStatus.failedCount} CI check(s) failed.`
        );

        addCheck(
          'ci',
          'CI checks',
          'failed',
          'One or more checks failed.'
        );
      } else if (
        context.checksStatus.pendingCount > 0 ||
        context.checksStatus.status === 'pending'
      ) {
        warnings.push('CI checks are still running.');

        addCheck(
          'ci',
          'CI checks',
          'pending',
          'Waiting for checks to complete.'
        );
      } else if (
        context.checksStatus.totalCount > 0 &&
        context.checksStatus.status === 'success'
      ) {
        addCheck(
          'ci',
          'CI checks',
          'passed',
          'All observed check runs passed.'
        );

        warnings.push(
          'Required branch-protection checks have not been independently verified.'
        );
      } else {
        addMissingEvidence(
          'CI check results are unavailable or inconclusive.'
        );

        addCheck(
          'ci',
          'CI checks',
          'unknown',
          'No conclusive CI result is available.'
        );
      }

      if (!hasValidMergeability(context)) {
        addMissingEvidence(
          'GitHub mergeability data is invalid.'
        );

        addCheck(
          'mergeability',
          'Mergeability',
          'unknown',
          'GitHub mergeability data is invalid.'
        );
      } else if (context.mergeability.state === 'conflicting') {
        addBlocker('GitHub reports merge conflicts.');

        addCheck(
          'mergeability',
          'Mergeability',
          'failed',
          'Merge conflicts detected.'
        );
      } else if (context.mergeability.state === 'mergeable') {
        addCheck(
          'mergeability',
          'Mergeability',
          'passed',
          'GitHub reports the pull request is mergeable.'
        );
      } else {
        addMissingEvidence('GitHub mergeability is unknown.');

        addCheck(
          'mergeability',
          'Mergeability',
          'unknown',
          'GitHub has not confirmed mergeability.'
        );
      }
    }
  }

  const hasPendingChecks = checks.some(
    (check) => check.status === 'pending'
  );

  const status: ReadinessStatus =
    blockers.length > 0
      ? 'blocked'
      : missingEvidence.length > 0
        ? 'insufficient_data'
        : hasPendingChecks
          ? 'needs_attention'
          : 'ready';

  const confidence =
    missingEvidence.length > 0
      ? 'low'
      : warnings.length > 0
        ? 'medium'
        : 'high';

  return {
    status,
    canMergeBasedOnAvailableEvidence: status === 'ready',
    confidence,
    checks,
    blockers,
    warnings,
    missingEvidence,
    evaluatedAt,
  };
};
