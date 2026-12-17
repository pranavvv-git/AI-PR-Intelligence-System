import mongoose from 'mongoose';
import Repository from '../models/Repository.js';
import PullRequest, {
  type IPullRequest,
} from '../models/PullRequest.js';

import {
  calculateRepositoryHealth,
  type RepositoryHealthInput,
} from './repositoryHealth.service.js';

const HEALTH_REVIEW_MAX_AGE_DAYS = 90;
const ACTIVITY_WINDOW_DAYS = 30;
const TARGET_MONTHLY_PRS = 8;

type SecuritySeverity = 'critical' | 'high' | 'medium' | 'low';

const SECURITY_PENALTIES: Record<SecuritySeverity, number> = {
  critical: 40,
  high: 25,
  medium: 10,
  low: 3,
};

const clamp = (value: number): number =>
  Math.max(0, Math.min(100, value));

const average = (values: number[]): number | null => {
  if (values.length === 0) {
    return null;
  }

  return Math.round(
    values.reduce((sum, value) => sum + value, 0) /
      values.length
  );
};

const getValidDate = (value: unknown): Date | null => {
  if (!value) {
    return null;
  }

  const date = new Date(value as string | number | Date);

  return Number.isFinite(date.getTime()) ? date : null;
};

const isWithinDays = (
  date: Date | null,
  days: number,
  now: Date
): boolean => {
  if (!date) {
    return false;
  }

  const age = now.getTime() - date.getTime();
  const maxAge = days * 24 * 60 * 60 * 1000;

  return age >= 0 && age <= maxAge;
};

const calculateSecurityScore = (
  findings: { severity: string }[]
): number => {
  const totalPenalty = findings.reduce((sum, finding) => {
    if (
      !Object.prototype.hasOwnProperty.call(
        SECURITY_PENALTIES,
        finding.severity
      )
    ) {
      return sum;
    }

    const severity =
      finding.severity as SecuritySeverity;

    return sum + SECURITY_PENALTIES[severity];
  }, 0);

  return clamp(100 - totalPenalty);
};

export const calculatePRActivity = (
  pullRequests: IPullRequest[],
  now: Date
): number | null => {
  if (pullRequests.length === 0) {
    return null;
  }

  const recentPRs = pullRequests.filter((pr) =>
    isWithinDays(
      getValidDate(pr.githubCreatedAt),
      ACTIVITY_WINDOW_DAYS,
      now
    )
  );

  if (recentPRs.length === 0) {
    return 0;
  }

  const volumeScore = clamp(
    (recentPRs.length / TARGET_MONTHLY_PRS) * 70
  );

  const prsWithReviewData = recentPRs.filter((pr) => {
    const reviewCount =
      pr.githubContext?.reviewStatus?.totalCount;

    const syncedAt = getValidDate(
      pr.githubContext?.syncedAt
    );

    return (
      typeof reviewCount === 'number' &&
      Number.isFinite(reviewCount) &&
      reviewCount >= 0 &&
      isWithinDays(
        syncedAt,
        HEALTH_REVIEW_MAX_AGE_DAYS,
        now
      )
    );
  });

  const reviewedPRs = prsWithReviewData.filter((pr) =>
    (pr.githubContext?.reviewStatus?.totalCount ?? 0) > 0
  );

  const reviewRate = reviewedPRs.length / recentPRs.length;

  return clamp(volumeScore + reviewRate * 30);
};

export const calculateMaintenance = (
  pushedAt: unknown,
  archived: boolean,
  disabled: boolean,
  now: Date
): number | null => {
  if (archived || disabled) {
    return null;
  }

  const lastPush = getValidDate(pushedAt);

  if (!lastPush || lastPush.getTime() > now.getTime()) {
    return null;
  }

  const daysSincePush =
    (now.getTime() - lastPush.getTime()) /
    (1000 * 60 * 60 * 24);

  if (daysSincePush <= 7) return 100;
  if (daysSincePush <= 30) return 85;
  if (daysSincePush <= 90) return 65;
  if (daysSincePush <= 180) return 40;

  return 20;
};

export const getRepositoryHealth = async (
  repositoryId: string,
  userId: string
) => {
  if (!mongoose.isValidObjectId(repositoryId)) {
    return null;
  }

  const repository = await Repository.findOne({
    _id: repositoryId,
    userId,
  });

  if (!repository) {
    return null;
  }

  const now = new Date();

  const pullRequests: IPullRequest[] = await PullRequest.find({
    repositoryId: repository._id,
  }).select(
    'githubCreatedAt aiReview securityReview githubContext'
  );

  const codeQualityScores = pullRequests
    .filter((pr) => {
      const review = pr.aiReview;

      if (!review) {
        return false;
      }

      return (
        review.reviewCoverage?.isComplete === true &&
        review.reviewCoverage?.status === 'complete' &&
        typeof review.qualityScore === 'number' &&
        Number.isFinite(review.qualityScore) &&
        review.qualityScore >= 0 &&
        review.qualityScore <= 100 &&
        isWithinDays(
          getValidDate(review.reviewedAt),
          HEALTH_REVIEW_MAX_AGE_DAYS,
          now
        )
      );
    })
    .map((pr) => pr.aiReview!.qualityScore);

  const codeQuality = average(codeQualityScores);

  const securityScores = pullRequests
    .filter((pr) => {
      const review = pr.securityReview;

      return (
        review?.status === 'complete' &&
        isWithinDays(
          getValidDate(review.analyzedAt),
          HEALTH_REVIEW_MAX_AGE_DAYS,
          now
        )
      );
    })
    .map((pr) =>
      calculateSecurityScore(
        pr.securityReview!.findings ?? []
      )
    );

  const security = average(securityScores);

  const prActivity = calculatePRActivity(
    pullRequests,
    now
  );

  const archived = repository.archived ?? false;
  const disabled = repository.disabled ?? false;

  const maintenance = calculateMaintenance(
    repository.githubPushedAt,
    archived,
    disabled,
    now
  );

  const notApplicable: RepositoryHealthInput['notApplicable'] =
    archived || disabled ? ['maintenance'] : [];

  const input: RepositoryHealthInput = {
    codeQuality,
    prActivity,
    security,
    maintenance,
    notApplicable,
  };

  const health = calculateRepositoryHealth(input);

  const recommendations: string[] = [];

  if (codeQuality === null) {
    recommendations.push(
      'Run a recent complete AI code review to measure code quality.'
    );
  } else if (codeQuality < 60) {
    recommendations.push(
      'Review code quality findings and address recurring issues.'
    );
  }

  if (security === null) {
    recommendations.push(
      'Run a recent complete security analysis to measure repository security.'
    );
  } else if (security < 70) {
    recommendations.push(
      'Review security findings and prioritize critical and high-severity issues.'
    );
  }

  if (prActivity !== null && prActivity < 50) {
    recommendations.push(
      'Review recent pull request activity and encourage meaningful code reviews.'
    );
  }

  if (archived || disabled) {
    recommendations.push(
      'This repository is archived or disabled; maintenance activity is not scored.'
    );
  } else if (maintenance === null) {
    recommendations.push(
      'Refresh repository metadata to obtain a valid last-push date.'
    );
  } else if (maintenance < 50) {
    recommendations.push(
      'Recent repository activity is low. Review maintenance needs.'
    );
  }

  return {
    repository: {
      id: repository._id,
      name: repository.name,
      fullName: repository.fullName,
      htmlUrl: repository.htmlUrl,
      defaultBranch: repository.defaultBranch,
      githubPushedAt: repository.githubPushedAt ?? null,
      openIssuesCount: repository.openIssuesCount ?? null,
      archived,
    },
    ...health,
    recommendations,
  };
};
