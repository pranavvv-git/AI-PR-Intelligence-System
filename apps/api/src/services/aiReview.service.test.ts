import { afterEach, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import axios from 'axios';

import { reviewPullRequestDiff } from './aiReview.service';

const originalApiKey = process.env.GEMINI_API_KEY;

const makeDiff = (
  file = 'src/example.ts',
  content = '+const result = 1;'
) => `diff --git a/${file} b/${file}
index 1234567..abcdef0 100644
--- a/${file}
+++ b/${file}
@@ -1,1 +1,2 @@
 const existing = true;
${content}`;

const validGeminiResponse = (overrides: Record<string, unknown> = {}) => ({
  summary: 'The changes look good.',
  qualityScore: 95,
  riskLevel: 'low',
  findings: [],
  ...overrides,
});

const mockGemini = (response: unknown) =>
  mock.method(axios, 'post', async () => ({
    data: {
      candidates: [
        {
          content: {
            parts: [
              {
                text: JSON.stringify(response),
              },
            ],
          },
        },
      ],
    },
  }) as any);

afterEach(() => {
  mock.restoreAll();

  if (originalApiKey === undefined) {
    delete process.env.GEMINI_API_KEY;
  } else {
    process.env.GEMINI_API_KEY = originalApiKey;
  }
});

describe('AI Pull Request Review Service', () => {
  it('returns a valid review with complete coverage', async () => {
    process.env.GEMINI_API_KEY = 'test-api-key';
    mockGemini(validGeminiResponse());

    const result = await reviewPullRequestDiff(makeDiff());

    assert.equal(result.summary, 'The changes look good.');
    assert.equal(result.qualityScore, 95);
    assert.equal(result.riskLevel, 'low');
    assert.deepEqual(result.findings, []);

    assert.equal(result.reviewCoverage.status, 'complete');
    assert.equal(result.reviewCoverage.isComplete, true);
    assert.equal(result.reviewCoverage.totalFiles, 1);
    assert.equal(result.reviewCoverage.reviewedFiles, 1);
    assert.equal(result.reviewCoverage.totalChunks, 1);
    assert.equal(result.reviewCoverage.reviewedChunks, 1);
    assert.deepEqual(result.reviewCoverage.skippedFiles, []);
  });

  it('rejects when the Gemini API key is missing', async () => {
    delete process.env.GEMINI_API_KEY;

    await assert.rejects(
      reviewPullRequestDiff(makeDiff()),
      /Gemini API key is missing/
    );
  });

  it('rejects an empty diff', async () => {
    process.env.GEMINI_API_KEY = 'test-api-key';

    await assert.rejects(
      reviewPullRequestDiff(''),
      /Pull request diff is empty/
    );
  });

  it('rejects a diff without valid Git file sections', async () => {
    process.env.GEMINI_API_KEY = 'test-api-key';

    await assert.rejects(
      reviewPullRequestDiff('some invalid diff content'),
      /Invalid Git diff/
    );
  });

  it('rejects invalid JSON returned by Gemini and marks coverage partial', async () => {
    process.env.GEMINI_API_KEY = 'test-api-key';

    mock.method(axios, 'post', async () => ({
      data: {
        candidates: [
          {
            content: {
              parts: [{ text: 'not valid JSON' }],
            },
          },
        ],
      },
    }) as any);

    const result = await reviewPullRequestDiff(makeDiff());

    assert.equal(result.reviewCoverage.status, 'partial');
    assert.equal(result.reviewCoverage.isComplete, false);
    assert.equal(result.reviewCoverage.reviewedChunks, 0);
    assert.equal(result.riskLevel, 'high');
    assert.deepEqual(
      result.reviewCoverage.skippedFiles,
      ['src/example.ts']
    );
  });

  it('rejects malformed finding data and marks coverage partial', async () => {
    process.env.GEMINI_API_KEY = 'test-api-key';

    mockGemini(
      validGeminiResponse({
        findings: [
          {
            severity: 'unknown',
            category: 'bug',
            title: 'Invalid finding',
            description: 'Invalid severity.',
            file: 'src/example.ts',
            suggestion: 'Fix it.',
          },
        ],
      })
    );

    const result = await reviewPullRequestDiff(makeDiff());

    assert.equal(result.reviewCoverage.status, 'partial');
    assert.equal(result.reviewCoverage.isComplete, false);
    assert.equal(result.riskLevel, 'high');
    assert.deepEqual(result.findings, []);
  });

  it('uses the actual diff filename instead of Gemini filename', async () => {
    process.env.GEMINI_API_KEY = 'test-api-key';

    mockGemini(
      validGeminiResponse({
        findings: [
          {
            severity: 'medium',
            category: 'bug',
            title: 'Possible logic issue',
            description: 'The changed condition may produce an incorrect result.',
            file: 'another-file.ts',
            suggestion: 'Verify the condition.',
          },
        ],
      })
    );

    const result = await reviewPullRequestDiff(makeDiff());

    assert.equal(result.reviewCoverage.status, 'complete');
    assert.equal(result.findings.length, 1);
    assert.equal(result.findings[0].file, 'src/example.ts');
  });

  it('deduplicates repeated findings and keeps the higher severity', async () => {
    process.env.GEMINI_API_KEY = 'test-api-key';

    const finding = {
      category: 'bug',
      title: 'Possible logic issue',
      description: 'A potential issue in the changed logic.',
      file: 'src/example.ts',
      suggestion: 'Verify the condition.',
    };

    mockGemini(
      validGeminiResponse({
        findings: [
          { ...finding, severity: 'low' },
          { ...finding, severity: 'high' },
        ],
      })
    );

    const result = await reviewPullRequestDiff(makeDiff());

    assert.equal(result.findings.length, 1);
    assert.equal(result.findings[0].severity, 'high');
  });

  it('does not make more than 20 Gemini requests', async () => {
    process.env.GEMINI_API_KEY = 'test-api-key';

    const postMock = mockGemini(validGeminiResponse());

    const diff = Array.from({ length: 21 }, (_, index) =>
      makeDiff(`src/file-${index}.ts`)
    ).join('\n');

    const result = await reviewPullRequestDiff(diff);

    assert.equal(postMock.mock.callCount(), 20);
    assert.equal(result.reviewCoverage.totalFiles, 21);
    assert.equal(result.reviewCoverage.totalChunks, 21);
    assert.equal(result.reviewCoverage.reviewedChunks, 20);
    assert.equal(result.reviewCoverage.status, 'partial');
    assert.equal(result.reviewCoverage.isComplete, false);
    assert.equal(result.riskLevel, 'high');
    assert.equal(
      result.reviewCoverage.skippedFiles.includes('src/file-20.ts'),
      true
    );
  });
});
