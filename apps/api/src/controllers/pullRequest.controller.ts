import { Request, Response } from 'express';
import User from '../models/User.js';
import Repository from '../models/Repository.js';
import PullRequest from '../models/PullRequest.js';
import ReviewHistory from '../models/ReviewHistory.js';

import {
  getRepositoryPullRequests,
  getPullRequestDiff,
  getPullRequestFiles,
  getPullRequestReviews,
  getPullRequestChecks,
} from '../services/github.service.js';

import { decryptToken } from '../services/tokenEncryption.service.js';
import { reviewPullRequestDiff } from '../services/aiReview.service.js';
import { runSecurityAnalysis } from '../services/securityEngine.service.js';
import { calculatePRRisk } from '../services/prRisk.service.js';
import { calculateMergeReadiness } from '../services/mergeReadiness.service.js';

export const syncPullRequests = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { repositoryId } = req.params;

    const repository = await Repository.findOne({
      _id: repositoryId,
      userId: req.session.userId,
    });

    if (!repository) {
      res.status(404).json({
        success: false,
        message: 'Repository not found',
      });
      return;
    }

    const user = await User.findById(req.session.userId).select(
      '+githubAccessToken +githubAccessToken.encryptedData +githubAccessToken.iv +githubAccessToken.authTag'
    );

    if (!user || !user.githubAccessToken) {
      res.status(401).json({
        success: false,
        message: 'GitHub account not connected',
      });
      return;
    }

    const { encryptedData, iv, authTag } = user.githubAccessToken;
    const accessToken = decryptToken(encryptedData, iv, authTag);

    const [owner, repo] = repository.fullName.split('/');

    if (!owner || !repo) {
      res.status(400).json({
        success: false,
        message: 'Invalid repository name',
      });
      return;
    }

    const githubPullRequests = await getRepositoryPullRequests(
      owner,
      repo,
      accessToken
    );

    for (const pr of githubPullRequests) {
      const update: Record<string, any> = {
        number: pr.number,
        title: pr.title,
        body: pr.body ?? undefined,
        state: pr.state,
        merged: Boolean(pr.merged_at),
        author: {
          login: pr.user?.login ?? 'unknown',
          avatarUrl: pr.user?.avatar_url ?? '',
        },
        htmlUrl: pr.html_url,
        headBranch: pr.head.ref,
        baseBranch: pr.base.ref,
        githubCreatedAt: pr.created_at,
        githubUpdatedAt: pr.updated_at,
        githubClosedAt: pr.closed_at,
        githubMergedAt: pr.merged_at,
      };

      if (pr.head?.sha) {
        const [filesResult, reviewsResult, checksResult] =
          await Promise.allSettled([
            getPullRequestFiles(owner, repo, pr.number, accessToken),
            getPullRequestReviews(owner, repo, pr.number, accessToken),
            getPullRequestChecks(owner, repo, pr.head.sha, accessToken),
          ]);

        if (
          filesResult.status === 'fulfilled' &&
          reviewsResult.status === 'fulfilled' &&
          checksResult.status === 'fulfilled'
        ) {
          const files = filesResult.value;
          const reviews = reviewsResult.value;
          const checks = checksResult.value;

          // Keep the latest submitted review from each reviewer.
          const latestReviews = new Map<string, any>();

          for (const review of reviews) {
            const login = review.user?.login;

            if (!login) {
              continue;
            }

            const previous = latestReviews.get(login);

            const currentTime = new Date(
              review.submitted_at ?? 0
            ).getTime();

            const previousTime = previous
              ? new Date(previous.submitted_at ?? 0).getTime()
              : -1;

            if (!previous || currentTime >= previousTime) {
              latestReviews.set(login, review);
            }
          }

          const reviewStates = Array.from(latestReviews.values()).filter(
            (review) => review.state !== 'DISMISSED'
          );

          const approvedCount = reviewStates.filter(
            (review) => review.state === 'APPROVED'
          ).length;

          const changesRequestedCount = reviewStates.filter(
            (review) => review.state === 'CHANGES_REQUESTED'
          ).length;

          const pendingReviewCount = reviewStates.filter(
            (review) => review.state === 'PENDING'
          ).length;

          const commentCount = reviewStates.filter(
            (review) => review.state === 'COMMENTED'
          ).length;

          const checkRuns = checks.check_runs ?? [];

          const failedConclusions = [
            'failure',
            'timed_out',
            'cancelled',
            'action_required',
            'stale',
            'startup_failure',
          ];

          const failedCount = checkRuns.filter(
            (check: any) =>
              failedConclusions.includes(check.conclusion)
          ).length;

          const pendingChecks = checkRuns.filter(
            (check: any) => check.status !== 'completed'
          ).length;

          const passedCount = checkRuns.filter(
            (check: any) =>
              check.status === 'completed' &&
              ['success', 'neutral', 'skipped'].includes(
                check.conclusion
              )
          ).length;

          const knownChecks = passedCount + failedCount;

          let checksStatus:
            | 'success'
            | 'failure'
            | 'pending'
            | 'unknown' = 'unknown';

          if (failedCount > 0) {
            checksStatus = 'failure';
          } else if (pendingChecks > 0) {
            checksStatus = 'pending';
          } else if (
            checkRuns.length > 0 &&
            knownChecks === checkRuns.length &&
            passedCount === checkRuns.length
          ) {
            checksStatus = 'success';
          }

          let mergeability:
            | 'mergeable'
            | 'conflicting'
            | 'unknown' = 'unknown';

          if (
            pr.mergeable_state === 'dirty' ||
            pr.mergeable === false
          ) {
            mergeability = 'conflicting';
          } else if (pr.mergeable === true) {
            mergeability = 'mergeable';
          }

          update.githubContext = {
            changedFiles: files.map((file: any) => ({
              filename: file.filename,
              status: file.status,
              additions: file.additions,
              deletions: file.deletions,
              changes: file.changes,
            })),
            reviewStatus: {
              totalCount: reviewStates.length,
              approvedCount,
              changesRequestedCount,
              pendingCount: pendingReviewCount,
              commentCount,
            },
            checksStatus: {
              totalCount: checkRuns.length,
              passedCount,
              failedCount,
              pendingCount: pendingChecks,
              status: checksStatus,
            },
            mergeability: {
              state: mergeability,
              mergeStateStatus: pr.mergeable_state ?? 'unknown',
            },
            syncedAt: new Date(),
          };
        } else {
          console.warn(
            `GitHub context fetch was incomplete for PR #${pr.number}. ` +
              'Existing context will be preserved.'
          );
        }
      }

      // Do not unset githubContext when a refresh fails.
      // Existing context is preserved; new PRs remain without context.
      await PullRequest.updateOne(
        {
          repositoryId: repository._id,
          githubPrId: pr.id,
        },
        {
          $set: update,
        },
        { upsert: true }
      );
    }

    const pullRequests = await PullRequest.find({
      repositoryId: repository._id,
    }).sort({ githubUpdatedAt: -1 });

    res.status(200).json({
      success: true,
      message: 'Pull requests synced successfully',
      count: pullRequests.length,
      pullRequests,
    });
  } catch (error) {
    console.error('Pull request sync failed:', error);

    res.status(500).json({
      success: false,
      message: 'Could not sync pull requests',
    });
  }
};

export const getPullRequests = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { repositoryId } = req.params;

    const repository = await Repository.findOne({
      _id: repositoryId,
      userId: req.session.userId,
    });

    if (!repository) {
      res.status(404).json({
        success: false,
        message: 'Repository not found',
      });
      return;
    }

    const pullRequests = await PullRequest.find({
      repositoryId: repository._id,
    }).sort({ githubUpdatedAt: -1 });

    res.status(200).json({
      success: true,
      count: pullRequests.length,
      pullRequests,
    });
  } catch (error) {
    console.error('Pull request fetch failed:', error);

    res.status(500).json({
      success: false,
      message: 'Could not fetch pull requests',
    });
  }
};

export const getPullRequestCodeDiff = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { repositoryId, pullNumber } = req.params;
    const parsedPullNumber = Number(pullNumber);

    if (!Number.isInteger(parsedPullNumber) || parsedPullNumber <= 0) {
      res.status(400).json({
        success: false,
        message: 'Invalid pull request number',
      });
      return;
    }

    const repository = await Repository.findOne({
      _id: repositoryId,
      userId: req.session.userId,
    });

    if (!repository) {
      res.status(404).json({
        success: false,
        message: 'Repository not found',
      });
      return;
    }

    const user = await User.findById(req.session.userId).select(
      '+githubAccessToken +githubAccessToken.encryptedData +githubAccessToken.iv +githubAccessToken.authTag'
    );

    if (!user || !user.githubAccessToken) {
      res.status(401).json({
        success: false,
        message: 'GitHub account not connected',
      });
      return;
    }

    const { encryptedData, iv, authTag } = user.githubAccessToken;
    const accessToken = decryptToken(encryptedData, iv, authTag);

    const [owner, repo] = repository.fullName.split('/');

    if (!owner || !repo) {
      res.status(400).json({
        success: false,
        message: 'Invalid repository name',
      });
      return;
    }

    const diff = await getPullRequestDiff(
      owner,
      repo,
      parsedPullNumber,
      accessToken
    );

    res.status(200).json({
      success: true,
      pullNumber: parsedPullNumber,
      diff,
    });
  } catch (error) {
    console.error('Pull request diff fetch failed:', error);

    res.status(500).json({
      success: false,
      message: 'Could not fetch pull request diff',
    });
  }
};

export const runPullRequestReview = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { repositoryId, pullNumber } = req.params;
    const parsedPullNumber = Number(pullNumber);

    if (!Number.isInteger(parsedPullNumber) || parsedPullNumber <= 0) {
      res.status(400).json({
        success: false,
        message: 'Invalid pull request number',
      });
      return;
    }

    const repository = await Repository.findOne({
      _id: repositoryId,
      userId: req.session.userId,
    });

    if (!repository) {
      res.status(404).json({
        success: false,
        message: 'Repository not found',
      });
      return;
    }

    const pullRequest = await PullRequest.findOne({
      repositoryId: repository._id,
      number: parsedPullNumber,
    });

    if (!pullRequest) {
      res.status(404).json({
        success: false,
        message: 'Pull request not found. Sync pull requests first.',
      });
      return;
    }

    const user = await User.findById(req.session.userId).select(
      '+githubAccessToken +githubAccessToken.encryptedData +githubAccessToken.iv +githubAccessToken.authTag'
    );

    if (!user || !user.githubAccessToken) {
      res.status(401).json({
        success: false,
        message: 'GitHub account not connected',
      });
      return;
    }

    const { encryptedData, iv, authTag } = user.githubAccessToken;
    const accessToken = decryptToken(encryptedData, iv, authTag);

    const [owner, repo] = repository.fullName.split('/');

    if (!owner || !repo) {
      res.status(400).json({
        success: false,
        message: 'Invalid repository name',
      });
      return;
    }

    const diff = await getPullRequestDiff(
      owner,
      repo,
      parsedPullNumber,
      accessToken
    );

    const review = await reviewPullRequestDiff(diff);
    const reviewedAt = new Date();

    pullRequest.aiReview = {
      ...review,
      reviewedAt,
    };

    await pullRequest.save();

    await ReviewHistory.create({
      pullRequestId: pullRequest._id,
      reviewType: 'ai',
      summary: review.summary,
      qualityScore: review.qualityScore,
      riskLevel: review.riskLevel,
      reviewCoverage: review.reviewCoverage,
      findings: review.findings,
      reviewedAt,
    });

    res.status(200).json({
      success: true,
      pullNumber: parsedPullNumber,
      review: pullRequest.aiReview,
    });
  } catch (error: any) {
    console.error('AI pull request review failed:', {
      message: error.message,
      status: error.response?.status,
      data: error.response?.data,
    });

    res.status(500).json({
      success: false,
      message: 'Could not complete AI code review',
    });
  }
};

export const runPullRequestSecurityAnalysis = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { repositoryId, pullNumber } = req.params;
    const parsedPullNumber = Number(pullNumber);

    if (!Number.isInteger(parsedPullNumber) || parsedPullNumber <= 0) {
      res.status(400).json({
        success: false,
        message: 'Invalid pull request number',
      });
      return;
    }

    const repository = await Repository.findOne({
      _id: repositoryId,
      userId: req.session.userId,
    });

    if (!repository) {
      res.status(404).json({
        success: false,
        message: 'Repository not found',
      });
      return;
    }

    const pullRequest = await PullRequest.findOne({
      repositoryId: repository._id,
      number: parsedPullNumber,
    });

    if (!pullRequest) {
      res.status(404).json({
        success: false,
        message: 'Pull request not found. Sync pull requests first.',
      });
      return;
    }

    const user = await User.findById(req.session.userId).select(
      '+githubAccessToken +githubAccessToken.encryptedData +githubAccessToken.iv +githubAccessToken.authTag'
    );

    if (!user || !user.githubAccessToken) {
      res.status(401).json({
        success: false,
        message: 'GitHub account not connected',
      });
      return;
    }

    const { encryptedData, iv, authTag } = user.githubAccessToken;
    const accessToken = decryptToken(encryptedData, iv, authTag);

    const [owner, repo] = repository.fullName.split('/');

    if (!owner || !repo) {
      res.status(400).json({
        success: false,
        message: 'Invalid repository name',
      });
      return;
    }

    const diff = await getPullRequestDiff(
      owner,
      repo,
      parsedPullNumber,
      accessToken
    );

    const securityReview = await runSecurityAnalysis(diff);

    pullRequest.securityReview = securityReview;

    await pullRequest.save();

    await ReviewHistory.create({
      pullRequestId: pullRequest._id,
      reviewType: 'security',
      summary: securityReview.summary,
      riskLevel: securityReview.riskLevel,
      securityStatus: securityReview.status,
      findings: securityReview.findings,
      reviewedAt: securityReview.analyzedAt,
    });

    res.status(200).json({
      success: true,
      pullNumber: parsedPullNumber,
      securityReview: pullRequest.securityReview,
    });
  } catch (error: any) {
    console.error('Pull request security analysis failed:', {
      message: error.message,
      status: error.response?.status,
      data: error.response?.data,
    });

    res.status(500).json({
      success: false,
      message: 'Could not complete security analysis',
    });
  }
};

export const getPullRequestReviewHistory = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { repositoryId, pullNumber } = req.params;
    const parsedPullNumber = Number(pullNumber);

    if (!Number.isInteger(parsedPullNumber) || parsedPullNumber <= 0) {
      res.status(400).json({
        success: false,
        message: 'Invalid pull request number',
      });
      return;
    }

    const repository = await Repository.findOne({
      _id: repositoryId,
      userId: req.session.userId,
    });

    if (!repository) {
      res.status(404).json({
        success: false,
        message: 'Repository not found',
      });
      return;
    }

    const pullRequest = await PullRequest.findOne({
      repositoryId: repository._id,
      number: parsedPullNumber,
    });

    if (!pullRequest) {
      res.status(404).json({
        success: false,
        message: 'Pull request not found',
      });
      return;
    }

    const history = await ReviewHistory.find({
      pullRequestId: pullRequest._id,
    }).sort({ reviewedAt: -1 });

    res.status(200).json({
      success: true,
      pullNumber: parsedPullNumber,
      count: history.length,
      history,
    });
  } catch (error) {
    console.error('Review history fetch failed:', error);

    res.status(500).json({
      success: false,
      message: 'Could not fetch review history',
    });
  }
};

export const getPullRequestRisk = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { repositoryId, pullNumber } = req.params;
    const parsedPullNumber = Number(pullNumber);

    if (!Number.isInteger(parsedPullNumber) || parsedPullNumber <= 0) {
      res.status(400).json({
        success: false,
        message: 'Invalid pull request number',
      });
      return;
    }

    const repository = await Repository.findOne({
      _id: repositoryId,
      userId: req.session.userId,
    });

    if (!repository) {
      res.status(404).json({
        success: false,
        message: 'Repository not found',
      });
      return;
    }

    const pullRequest = await PullRequest.findOne({
      repositoryId: repository._id,
      number: parsedPullNumber,
    });

    if (!pullRequest) {
      res.status(404).json({
        success: false,
        message: 'Pull request not found',
      });
      return;
    }

    const risk = calculatePRRisk({
      merged: pullRequest.merged,
      aiReview: pullRequest.aiReview
        ? {
            riskLevel: pullRequest.aiReview.riskLevel,
            qualityScore: pullRequest.aiReview.qualityScore,
            findings: pullRequest.aiReview.findings.map((finding) => ({
              severity: finding.severity,
              title: finding.title,
              category: finding.category,
              file: finding.file ?? 'Unknown file',
              description: finding.description,
            })),
            reviewCoverage: pullRequest.aiReview.reviewCoverage
              ? {
                  status: pullRequest.aiReview.reviewCoverage.status,
                  isComplete: pullRequest.aiReview.reviewCoverage.isComplete,
                  totalFiles: pullRequest.aiReview.reviewCoverage.totalFiles,
                  reviewedFiles: pullRequest.aiReview.reviewCoverage.reviewedFiles,
                  skippedFiles: pullRequest.aiReview.reviewCoverage.skippedFiles,
                  totalChunks: pullRequest.aiReview.reviewCoverage.totalChunks,
                  reviewedChunks: pullRequest.aiReview.reviewCoverage.reviewedChunks,
                }
              : undefined,
          }
        : undefined,

      securityReview: pullRequest.securityReview
        ? {
            status: pullRequest.securityReview.status,
            riskLevel: pullRequest.securityReview.riskLevel,
            findings: pullRequest.securityReview.findings.map((finding) => ({
              severity: finding.severity,
              title: finding.title,
              category: finding.category,
              file: finding.file ?? 'Unknown file',
              description: finding.description,
              confidence: finding.confidence,
            })),
          }
        : undefined,
    });

    res.status(200).json({
      success: true,
      pullNumber: parsedPullNumber,
      risk,
    });
  } catch (error) {
    console.error('PR risk calculation failed:', error);

    res.status(500).json({
      success: false,
      message: 'Could not calculate pull request risk',
    });
  }
};

export const getPullRequestReadiness = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { repositoryId, pullNumber } = req.params;
    const parsedPullNumber = Number(pullNumber);

    if (!Number.isInteger(parsedPullNumber) || parsedPullNumber <= 0) {
      res.status(400).json({
        success: false,
        message: 'Invalid pull request number',
      });
      return;
    }

    const repository = await Repository.findOne({
      _id: repositoryId,
      userId: req.session.userId,
    });

    if (!repository) {
      res.status(404).json({
        success: false,
        message: 'Repository not found',
      });
      return;
    }

    const pullRequest = await PullRequest.findOne({
      repositoryId: repository._id,
      number: parsedPullNumber,
    });

    if (!pullRequest) {
      res.status(404).json({
        success: false,
        message: 'Pull request not found',
      });
      return;
    }

    const readiness = calculateMergeReadiness({
      state: pullRequest.state,
      merged: pullRequest.merged,

      aiReview: pullRequest.aiReview
        ? {
            riskLevel: pullRequest.aiReview.riskLevel,
            findings: pullRequest.aiReview.findings.map((finding) => ({
              severity: finding.severity,
              title: finding.title,
            })),
            reviewCoverage: pullRequest.aiReview.reviewCoverage
              ? {
                  status: pullRequest.aiReview.reviewCoverage.status,
                  isComplete: pullRequest.aiReview.reviewCoverage.isComplete,
                  totalFiles: pullRequest.aiReview.reviewCoverage.totalFiles,
                  reviewedFiles: pullRequest.aiReview.reviewCoverage.reviewedFiles,
                  skippedFiles: pullRequest.aiReview.reviewCoverage.skippedFiles,
                  totalChunks: pullRequest.aiReview.reviewCoverage.totalChunks,
                  reviewedChunks: pullRequest.aiReview.reviewCoverage.reviewedChunks,
                }
              : undefined,
          }
        : undefined,

      securityReview: pullRequest.securityReview
        ? {
            status: pullRequest.securityReview.status,
            riskLevel: pullRequest.securityReview.riskLevel,
            findings: pullRequest.securityReview.findings.map((finding) => ({
              severity: finding.severity,
              title: finding.title,
            })),
          }
        : undefined,

      githubContext: pullRequest.githubContext
        ? {
            reviewStatus: pullRequest.githubContext.reviewStatus,
            checksStatus: pullRequest.githubContext.checksStatus,
            mergeability: pullRequest.githubContext.mergeability,
            syncedAt: pullRequest.githubContext.syncedAt,
          }
        : undefined,
    });

    res.status(200).json({
      success: true,
      pullNumber: parsedPullNumber,
      readiness,
    });
  } catch (error) {
    console.error('PR merge readiness calculation failed:', error);

    res.status(500).json({
      success: false,
      message: 'Could not calculate pull request merge readiness',
    });
  }
};

