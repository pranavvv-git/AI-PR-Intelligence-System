import { Request, Response } from 'express';
import mongoose from 'mongoose';

import Repository from '../models/Repository.js';
import PullRequest from '../models/PullRequest.js';

const SEVERITIES = ['critical', 'high', 'medium', 'low'] as const;
const RISK_LEVELS = ['critical', 'high', 'medium', 'low'] as const;

export const getAnalytics = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const repositories = await Repository.find({
      userId: req.session.userId,
    }).select('_id name fullName');

    const repositoryIds = repositories.map((repository) => repository._id);

    if (repositoryIds.length === 0) {
      res.status(200).json({
        success: true,
        overview: {
          totalPRs: 0,
          openPRs: 0,
          mergedPRs: 0,
          closedPRs: 0,
        },
        qualityTrends: [],
        securityFindings: SEVERITIES.map((severity) => ({
          severity,
          count: 0,
        })),
        riskDistribution: RISK_LEVELS.map((riskLevel) => ({
          riskLevel,
          count: 0,
        })),
        securityRiskDistribution: RISK_LEVELS.map((riskLevel) => ({
          riskLevel,
          count: 0,
        })),
        repositoryInsights: [],
      });
      return;
    }

    const repositoryFilter = {
      repositoryId: { $in: repositoryIds },
    };

    const [
      overviewResult,
      qualityTrends,
      securityFindingsResult,
      riskDistributionResult,
      securityRiskDistributionResult,
      repositoryInsights,
    ] = await Promise.all([
      PullRequest.aggregate([
        { $match: repositoryFilter },
        {
          $group: {
            _id: null,
            totalPRs: { $sum: 1 },
            openPRs: {
              $sum: {
                $cond: [{ $eq: ['$state', 'open'] }, 1, 0],
              },
            },
            mergedPRs: {
              $sum: {
                $cond: ['$merged', 1, 0],
              },
            },
            closedPRs: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ['$state', 'closed'] },
                      { $eq: ['$merged', false] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]),

      PullRequest.aggregate([
        {
          $match: {
            ...repositoryFilter,
            'aiReview.qualityScore': { $type: 'number' },
            'aiReview.reviewedAt': { $type: 'date' },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m',
                date: '$aiReview.reviewedAt',
              },
            },
            averageScore: {
              $avg: '$aiReview.qualityScore',
            },
            reviewCount: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        {
          $project: {
            _id: 0,
            month: '$_id',
            averageScore: { $round: ['$averageScore', 1] },
            reviewCount: 1,
          },
        },
      ]),

      PullRequest.aggregate([
        { $match: repositoryFilter },
        { $unwind: '$securityReview.findings' },
        {
          $group: {
            _id: '$securityReview.findings.severity',
            count: { $sum: 1 },
          },
        },
      ]),

      PullRequest.aggregate([
        {
          $match: {
            ...repositoryFilter,
            'aiReview.riskLevel': { $in: [...RISK_LEVELS] },
          },
        },
        {
          $group: {
            _id: '$aiReview.riskLevel',
            count: { $sum: 1 },
          },
        },
      ]),

      PullRequest.aggregate([
        {
          $match: {
            ...repositoryFilter,
            'securityReview.riskLevel': { $in: [...RISK_LEVELS] },
          },
        },
        {
          $group: {
            _id: '$securityReview.riskLevel',
            count: { $sum: 1 },
          },
        },
      ]),

      PullRequest.aggregate([
        { $match: repositoryFilter },
        {
          $group: {
            _id: '$repositoryId',
            totalPRs: { $sum: 1 },
            openPRs: {
              $sum: {
                $cond: [{ $eq: ['$state', 'open'] }, 1, 0],
              },
            },
            mergedPRs: {
              $sum: {
                $cond: ['$merged', 1, 0],
              },
            },
          },
        },
        {
          $lookup: {
            from: 'repositories',
            localField: '_id',
            foreignField: '_id',
            as: 'repository',
          },
        },
        { $unwind: '$repository' },
        {
          $project: {
            _id: 0,
            repositoryId: '$_id',
            repositoryName: '$repository.fullName',
            totalPRs: 1,
            openPRs: 1,
            mergedPRs: 1,
          },
        },
        { $sort: { totalPRs: -1 } },
      ]),
    ]);

    const overview = overviewResult[0] ?? {
      totalPRs: 0,
      openPRs: 0,
      mergedPRs: 0,
      closedPRs: 0,
    };

    const securityFindings = SEVERITIES.map((severity) => ({
      severity,
      count:
        securityFindingsResult.find((item) => item._id === severity)
          ?.count ?? 0,
    }));

    const riskDistribution = RISK_LEVELS.map((riskLevel) => ({
      riskLevel,
      count:
        riskDistributionResult.find((item) => item._id === riskLevel)
          ?.count ?? 0,
    }));

    const securityRiskDistribution = RISK_LEVELS.map((riskLevel) => ({
      riskLevel,
      count:
        securityRiskDistributionResult.find(
          (item) => item._id === riskLevel
        )?.count ?? 0,
    }));

    res.status(200).json({
      success: true,
      overview,
      qualityTrends,
      securityFindings,
      riskDistribution,
      securityRiskDistribution,
      repositoryInsights,
    });
  } catch (error) {
    console.error('Analytics fetch failed:', error);

    res.status(500).json({
      success: false,
      message: 'Could not fetch analytics',
    });
  }
};
