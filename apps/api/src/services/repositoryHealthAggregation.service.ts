import mongoose from 'mongoose';
import Repository from '../models/Repository.js';
import PullRequest from '../models/PullRequest.js';
import {
  calculateRepositoryHealth,
  type RepositoryHealthInput,
} from './repositoryHealth.service.js';

const average = (values: number[]): number | null => {
  if (values.length === 0) return null;

  return Math.round(
    values.reduce((sum, value) => sum + value, 0) / values.length
  );
};

const clamp = (value: number): number =>
  Math.max(0, Math.min(100, value));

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

  const pullRequests = await PullRequest.find({
    repositoryId: repository._id,
  }).select(
    'state merged githubCreatedAt githubUpdatedAt aiReview securityReview githubContext'
  );

  const codeQualityScores = pullRequests
    .filter(
      (pr) =>
        pr.aiReview &&
        pr.aiReview.reviewCoverage?.isComplete === true &&
        Number.isFinite(pr.aiReview.qualityScore)
    )
    .map((pr) => pr.aiReview!.qualityScore);

  const codeQuality = average(codeQualityScores);

  const securityReviews = pullRequests
    .filter((pr) => pr.securityReview)
    .map((pr) => pr.securityReview!);

  const securityScores = securityReviews.map((review) => {
    const penalties = {
      critical: 40,
      high: 25,
      medium: 10,
      low: 3,
    };

    const totalPenalty = review.findings.reduce(
      (sum, finding) => sum + penalties[finding.severity],
      0
    );

    return clamp(100 - totalPenalty);
  });

  const security = average(securityScores);

  const recentDate = new Date();
  recentDate.setDate(recentDate.getDate() - 30);

  const recentPRs = pullRequests.filter(
    (pr) => new Date(pr.githubCreatedAt) >= recentDate
  );

  const prActivity =
    pullRequests.length > 0
      ? clamp(
          recentPRs.length * 15 +
            recentPRs.filter(
              (pr) => (pr.githubContext?.reviewStatus?.totalCount ?? 0) > 0
            ).length *
              5
        )
      : null;

  let maintenance: number | null = null;

  if (repository.githubPushedAt) {
    const daysSincePush = Math.max(
      0,
      (Date.now() - new Date(repository.githubPushedAt).getTime()) /
        (1000 * 60 * 60 * 24)
    );

    maintenance =
      daysSincePush <= 7
        ? 100
        : daysSincePush <= 30
          ? 85
          : daysSincePush <= 90
            ? 65
            : daysSincePush <= 180
              ? 40
              : 20;

    if (repository.archived || repository.disabled) {
      maintenance = Math.min(maintenance, 20);
    }
  }

  const input: RepositoryHealthInput = {
    codeQuality,
    prActivity,
    security,
    maintenance,
  };

  const health = calculateRepositoryHealth(input);

  return {
    repository: {
      id: repository._id,
      name: repository.name,
      fullName: repository.fullName,
      htmlUrl: repository.htmlUrl,
      defaultBranch: repository.defaultBranch,
      githubPushedAt: repository.githubPushedAt ?? null,
      openIssuesCount: repository.openIssuesCount ?? null,
      archived: repository.archived ?? false,
    },
    ...health,
    recommendations: [
      ...(codeQuality === null
        ? ['Run a complete AI code review to measure code quality.']
        : []),
      ...(security === null
        ? ['Run security reviews to measure repository security.']
        : []),
      ...(prActivity !== null && prActivity < 50
        ? ['Increase pull request and review activity.']
        : []),
      ...(maintenance !== null && maintenance < 50
        ? ['Recent repository activity is low. Review maintenance needs.']
        : []),
    ],
  };
};
