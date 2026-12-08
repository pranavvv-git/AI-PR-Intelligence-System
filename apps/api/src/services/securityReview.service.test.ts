import {
  describe,
  it,
  beforeEach,
  afterEach,
  mock,
} from 'node:test';

import assert from 'node:assert/strict';
import axios from 'axios';

import { analyzePullRequestSecurity } from './securityReview.service.js';

const originalApiKey = process.env.GEMINI_API_KEY;

const validResponse = {
  summary: 'Security analysis completed.',
  riskLevel: 'low',
  findings: [],
};

const mockGeminiResponse = (result: unknown) => {
  mock.method(
    axios,
    'post',
    (async () => ({
      data: {
        candidates: [
          {
            content: {
              parts: [
                { text: JSON.stringify(result) },
              ],
            },
          },
        ],
      },
    })) as typeof axios.post
  );
};

describe('AI Security Review Service', () => {
  beforeEach(() => {
    process.env.GEMINI_API_KEY = 'test-api-key';
  });

  afterEach(() => {
    mock.restoreAll();

    if (originalApiKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalApiKey;
    }
  });

  it('returns a valid AI security analysis', async () => {
    mockGeminiResponse(validResponse);

    const result = await analyzePullRequestSecurity(
      '+++ b/src/app.ts\n+const value = 10;'
    );

    assert.equal(result.summary, validResponse.summary);
    assert.equal(result.riskLevel, 'low');
    assert.equal(result.findings.length, 0);
  });

  it('rejects when Gemini API key is missing', async () => {
    delete process.env.GEMINI_API_KEY;

    await assert.rejects(
      analyzePullRequestSecurity('some diff'),
      /Gemini API key is missing/
    );
  });

  it('rejects an empty pull request diff', async () => {
    await assert.rejects(
      analyzePullRequestSecurity('   '),
      /Pull request diff is empty/
    );
  });

  it('rejects invalid JSON from Gemini', async () => {
    mock.method(
      axios,
      'post',
      (async () => ({
        data: {
          candidates: [
            {
              content: {
                parts: [{ text: 'not valid json' }],
              },
            },
          ],
        },
      })) as typeof axios.post
    );

    await assert.rejects(
      analyzePullRequestSecurity('test diff'),
      /Gemini returned invalid JSON/
    );
  });

  it('rejects an invalid response structure', async () => {
    mockGeminiResponse({
      summary: 'Invalid response',
      riskLevel: 'unknown',
      findings: [],
    });

    await assert.rejects(
      analyzePullRequestSecurity('test diff'),
      /Invalid security analysis response/
    );
  });

  it('rejects an invalid confidence value', async () => {
    mockGeminiResponse({
      summary: 'Test analysis',
      riskLevel: 'high',
      findings: [
        {
          severity: 'high',
          category: 'injection',
          title: 'Test finding',
          description: 'Test description',
          file: 'src/app.ts',
          suggestion: 'Review the code',
          confidence: 1.5,
        },
      ],
    });

    await assert.rejects(
      analyzePullRequestSecurity('test diff'),
      /Invalid security finding structure/
    );
  });

  it('propagates Gemini API failures', async () => {
    mock.method(
      axios,
      'post',
      (async () => {
        throw new Error('Gemini service unavailable');
      }) as typeof axios.post
    );

    await assert.rejects(
      analyzePullRequestSecurity('test diff'),
      /Gemini service unavailable/
    );
  });
});
