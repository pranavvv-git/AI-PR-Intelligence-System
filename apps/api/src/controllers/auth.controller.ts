import { Request, Response } from 'express';
import crypto from 'crypto';
import User from '../models/User.js';
import {
  exchangeGitHubCode,
  getGitHubUserProfile,
} from '../services/github.service.js';
import { encryptToken } from '../services/tokenEncryption.service.js';

export const startGitHubAuth = (
  req: Request,
  res: Response
): void => {
  const clientId = process.env.GITHUB_CLIENT_ID;
  const callbackUrl = process.env.GITHUB_CALLBACK_URL;

  if (!clientId || !callbackUrl) {
    res.status(500).json({
      success: false,
      message: 'GitHub OAuth configuration is missing',
    });
    return;
  }

  const state = crypto.randomBytes(32).toString('hex');

  req.session.oauthState = state;

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: callbackUrl,
    scope: 'read:user user:email public_repo',
    state,
  });

  res.redirect(
    `https://github.com/login/oauth/authorize?${params.toString()}`
  );
};

export const githubCallback = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { code, state, error } = req.query;

  if (error) {
    delete req.session.oauthState;

    res.status(400).json({
      success: false,
      message: 'GitHub authorization was cancelled or denied',
    });
    return;
  }

  if (
    !code ||
    typeof code !== 'string' ||
    !state ||
    typeof state !== 'string' ||
    !req.session.oauthState ||
    state !== req.session.oauthState
  ) {
    res.status(400).json({
      success: false,
      message: 'Invalid OAuth state or authorization code',
    });
    return;
  }

  delete req.session.oauthState;

  try {
    const tokens = await exchangeGitHubCode(code);

    if (!tokens.access_token) {
      throw new Error('GitHub did not return an access token');
    }

    const profile = await getGitHubUserProfile(tokens.access_token);

    const user = await User.findOneAndUpdate(
      { githubId: String(profile.id) },
      {
        $set: {
          username: profile.login,
          email: profile.email || undefined,
          avatarUrl: profile.avatar_url,
          githubAccessToken: encryptToken(tokens.access_token),
          githubRefreshToken: tokens.refresh_token
            ? encryptToken(tokens.refresh_token)
            : undefined,
          accessTokenExpiresAt: tokens.expires_in
            ? new Date(Date.now() + tokens.expires_in * 1000)
            : undefined,
          refreshTokenExpiresAt: tokens.refresh_token_expires_in
            ? new Date(
                Date.now() + tokens.refresh_token_expires_in * 1000
              )
            : undefined,
        },
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
      }
    );
    req.session.regenerate((regenerateError) => {
      if (regenerateError) {
        console.error('Session regeneration failed');

        res.status(500).json({
          success: false,
          message: 'Could not create login session',
        });
        return;
      }

      req.session.userId = user._id.toString();

      req.session.save((sessionError) => {
        if (sessionError) {
          console.error('Session save failed');

          res.status(500).json({
            success: false,
            message: 'Could not create login session',
          });
          return;
        }

        res.redirect(
          process.env.CLIENT_URL || 'http://127.0.0.1:5173'
        );
      });
    });
  } catch (error) {
    console.error('GitHub OAuth callback failed:', error);

    res.status(500).json({
      success: false,
      message: 'GitHub authentication failed',
    });
  }
};

export const getCurrentUser = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const user = await User.findById(req.session.userId).select(
      'username email avatarUrl githubId'
    );

    if (!user) {
      res.status(404).json({
        success: false,
        message: 'User not found',
      });
      return;
    }

    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error('Get current user failed:', error);

    res.status(500).json({
      success: false,
      message: 'Could not fetch user profile',
    });
  }
};
