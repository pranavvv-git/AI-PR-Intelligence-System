import { Request, Response } from 'express';
import User from '../models/User.js';
import Repository from '../models/Repository.js';
import { getUserRepositories } from '../services/github.service.js';
import { decryptToken } from '../services/tokenEncryption.service.js';

export const syncRepositories = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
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

    const githubRepos = await getUserRepositories(accessToken);

    if (githubRepos.length > 0) {
      await Repository.bulkWrite(
        githubRepos.map((repo: any) => ({
          updateOne: {
            filter: {
              userId: user._id,
              githubRepoId: repo.id,
            },
            update: {
              $set: {
                name: repo.name,
                fullName: repo.full_name,
                description: repo.description ?? undefined,
                htmlUrl: repo.html_url,
                defaultBranch: repo.default_branch,
                isPrivate: repo.private,

                githubCreatedAt: repo.created_at
                  ? new Date(repo.created_at)
                  : undefined,
                githubPushedAt: repo.pushed_at
                  ? new Date(repo.pushed_at)
                  : undefined,
                openIssuesCount: repo.open_issues_count ?? 0,
                archived: repo.archived ?? false,
                disabled: repo.disabled ?? false,
                size: repo.size ?? 0,
                stargazersCount: repo.stargazers_count ?? 0,
                forksCount: repo.forks_count ?? 0,
              },
            },
            upsert: true,
          },
        }))
      );
    }

    const repositories = await Repository.find({
      userId: user._id,
    }).select(
      'name fullName description htmlUrl defaultBranch isPrivate githubCreatedAt githubPushedAt openIssuesCount archived disabled size stargazersCount forksCount'
    );

    res.status(200).json({
      success: true,
      message: 'Repositories synced successfully',
      count: repositories.length,
      repositories,
    });
  } catch (error) {
    console.error('Repository sync failed:', error);

    res.status(500).json({
      success: false,
      message: 'Could not sync GitHub repositories',
    });
  }
};

export const getRepositories = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const repositories = await Repository.find({
      userId: req.session.userId,
    }).select(
      'name fullName description htmlUrl defaultBranch isPrivate githubCreatedAt githubPushedAt openIssuesCount archived disabled size stargazersCount forksCount'
    );

    res.status(200).json({
      success: true,
      count: repositories.length,
      repositories,
    });
  } catch (error) {
    console.error('Repository fetch failed:', error);

    res.status(500).json({
      success: false,
      message: 'Could not fetch repositories',
    });
  }
};
