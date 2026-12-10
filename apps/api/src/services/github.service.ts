import axios from 'axios';

const githubApi = axios.create({
  baseURL: 'https://api.github.com',
  headers: {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  },
});

const getAuthConfig = (accessToken: string) => ({
  headers: {
    Authorization: `Bearer ${accessToken}`,
  },
});

export const getUserRepositories = async (accessToken: string) => {
  const response = await githubApi.get(
    '/user/repos',
    {
      ...getAuthConfig(accessToken),
      params: {
        sort: 'updated',
        per_page: 100,
      },
    }
  );

  return response.data;
};

export const getRepositoryPullRequests = async (
  owner: string,
  repo: string,
  accessToken: string
) => {
  const response = await githubApi.get(
    `/repos/${owner}/${repo}/pulls`,
    {
      ...getAuthConfig(accessToken),
      params: {
        state: 'all',
        per_page: 100,
      },
    }
  );

  return response.data;
};

export const getPullRequestDiff = async (
  owner: string,
  repo: string,
  pullNumber: number,
  accessToken: string
): Promise<string> => {
  const response = await githubApi.get(
    `/repos/${owner}/${repo}/pulls/${pullNumber}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/vnd.github.diff',
      },
      responseType: 'text',
    }
  );

  return response.data;
};

// Fetch files changed in a pull request.
export const getPullRequestFiles = async (
  owner: string,
  repo: string,
  pullNumber: number,
  accessToken: string
) => {
  const response = await githubApi.get(
    `/repos/${owner}/${repo}/pulls/${pullNumber}/files`,
    {
      ...getAuthConfig(accessToken),
      params: {
        per_page: 100,
      },
    }
  );

  return response.data;
};

// Fetch submitted reviews and their states.
export const getPullRequestReviews = async (
  owner: string,
  repo: string,
  pullNumber: number,
  accessToken: string
) => {
  const response = await githubApi.get(
    `/repos/${owner}/${repo}/pulls/${pullNumber}/reviews`,
    {
      ...getAuthConfig(accessToken),
      params: {
        per_page: 100,
      },
    }
  );

  return response.data;
};

// Fetch CI check runs for the latest PR head commit.
export const getPullRequestChecks = async (
  owner: string,
  repo: string,
  headSha: string,
  accessToken: string
) => {
  const response = await githubApi.get(
    `/repos/${owner}/${repo}/commits/${headSha}/check-runs`,
    {
      ...getAuthConfig(accessToken),
      params: {
        per_page: 100,
      },
    }
  );

  return response.data;
};

interface GitHubTokenResponse {
  access_token: string;
  token_type: string;
  scope: string;
  refresh_token?: string;
  expires_in?: number;
  refresh_token_expires_in?: number;
}

export const exchangeGitHubCode = async (
  code: string
): Promise<GitHubTokenResponse> => {
  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error('GitHub OAuth credentials are missing');
  }

  const response = await axios.post<GitHubTokenResponse>(
    'https://github.com/login/oauth/access_token',
    {
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: 'http://127.0.0.1:5000/api/auth/github/callback',
    },
    {
      headers: {
        Accept: 'application/json',
      },
    }
  );

  if (!response.data.access_token) {
    throw new Error('GitHub token exchange failed');
  }

  return response.data;
};

export const getGitHubUserProfile = async (accessToken: string) => {
  const response = await githubApi.get(
    '/user',
    getAuthConfig(accessToken)
  );

  return response.data;
};
