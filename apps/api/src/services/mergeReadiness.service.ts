export type ReadinessStatus =
  | 'ready'
  | 'needs_attention'
  | 'blocked'
  | 'insufficient_data'
  | 'already_merged';

type Severity = 'critical' | 'high' | 'medium' | 'low';

interface ReviewCoverageInput {
  status: 'complete' | 'partial';
  isComplete: boolean;
  totalFiles: number;
  reviewedFiles: number;
  skippedFiles: string[];
  totalChunks: number;
  reviewedChunks: number;
}

interface ReviewInput {
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  findings: {
    severity: Severity;
    title: string;
  }[];
  reviewCoverage?: ReviewCoverageInput;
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
  aiReview?: ReviewInput;
  securityReview?: ReviewInput;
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
  ) => checks.push({ id, label, status, detail });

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
    blockers.push('Pull request is not open.');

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

  const reviews = [input.aiReview, input.securityReview];

  if (!input.aiReview) {
    missingEvidence.push('AI code review is unavailable.');
  }

  if (!input.securityReview) {
    missingEvidence.push('Security analysis is unavailable.');
  }

  const isAIReviewComplete =
    Boolean(input.aiReview?.reviewCoverage?.isComplete) &&
    input.aiReview?.reviewCoverage?.status === 'complete';

  if (input.aiReview && !isAIReviewComplete) {
    missingEvidence.push(
      'AI code review is incomplete. Complete review coverage is required.'
    );

    warnings.push(
      'AI review coverage is incomplete. Merge readiness cannot be confirmed.'
    );
  }

  if (
    input.aiReview &&
    input.securityReview &&
    isAIReviewComplete
  ) {
    addCheck(
      'analysis',
      'Code and security analysis',
      'passed',
      'Both analyses are available and AI review coverage is complete.'
    );
  } else {
    addCheck(
      'analysis',
      'Code and security analysis',
      'unknown',
      !input.aiReview || !input.securityReview
        ? 'One or more analyses are missing.'
        : 'AI review coverage is incomplete.'
    );
  }

  for (const review of reviews) {
    if (!review) continue;

    for (const finding of review.findings) {
      if (
        finding.severity === 'critical' ||
        finding.severity === 'high'
      ) {
        const message =
          `${finding.severity.toUpperCase()} finding: ${finding.title}`;

        if (!blockers.includes(message)) {
          blockers.push(message);
        }
      }
    }
  }

  const context = input.githubContext;

  if (!context) {
    missingEvidence.push(
      'GitHub review, CI, and mergeability context is unavailable.'
    );

    addCheck(
      'github_context',
      'GitHub context',
      'unknown',
      'Synchronize the pull request to retrieve GitHub context.'
    );
  } else {
    const ageHours =
      (evaluatedAt.getTime() - new Date(context.syncedAt).getTime()) /
      (1000 * 60 * 60);

    if (
      !Number.isFinite(ageHours) ||
      ageHours < 0 ||
      ageHours > maxAgeHours
    ) {
      missingEvidence.push(
        'GitHub context is stale or has an invalid sync timestamp.'
      );

      addCheck(
        'github_context',
        'GitHub context freshness',
        'unknown',
        'Synchronize the pull request again.'
      );
    } else {
      addCheck(
        'github_context',
        'GitHub context freshness',
        'passed',
        `Context synced ${ageHours.toFixed(1)} hours ago.`
      );
    }

    if (context.reviewStatus.changesRequestedCount > 0) {
      blockers.push(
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
      missingEvidence.push('No GitHub approval is recorded.');

      addCheck(
        'reviews',
        'GitHub reviews',
        'unknown',
        'No approval is recorded.'
      );
    }

    if (
      context.checksStatus.failedCount > 0 ||
      context.checksStatus.status === 'failure'
    ) {
      blockers.push(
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
      missingEvidence.push(
        'CI check results are unavailable or inconclusive.'
      );

      addCheck(
        'ci',
        'CI checks',
        'unknown',
        'No conclusive CI result is available.'
      );
    }

    if (context.mergeability.state === 'conflicting') {
      blockers.push('GitHub reports merge conflicts.');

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
      missingEvidence.push('GitHub mergeability is unknown.');

      addCheck(
        'mergeability',
        'Mergeability',
        'unknown',
        'GitHub has not confirmed mergeability.'
      );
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
