import { Request, Response } from 'express';
import User from '../models/User.js';
import Repository from '../models/Repository.js';
import PullRequest from '../models/PullRequest.js';
import ReviewHistory from '../models/ReviewHistory.js';

import {
  getRepositoryPullRequests,
  getPullRequestDiff,
} from '../services/github.service.js';

import { decryptToken } from '../services/tokenEncryption.service.js';
import { reviewPullRequestDiff } from '../services/aiReview.service.js';
import { runSecurityAnalysis } from '../services/securityEngine.service.js';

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

    if (githubPullRequests.length > 0) {
      await PullRequest.bulkWrite(
        githubPullRequests.map((pr: any) => ({
          updateOne: {
            filter: {
              repositoryId: repository._id,
              githubPrId: pr.id,
            },
            update: {
              $set: {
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
              },
            },
            upsert: true,
          },
        }))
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
