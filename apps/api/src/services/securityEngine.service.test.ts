import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  runSecurityAnalysisWithEngines,
} from './securityEngine.service.js';

import {
  analyzeDiffWithRules,
} from './securityRules.service.js';

import type {
  SecurityFinding,
} from './securityReview.service.js';

const diff = [
  '+++ b/src/app.ts',
  '+const result = eval(userInput);',
].join('\n');

const aiFinding: SecurityFinding = {
  severity: 'high',
  category: 'injection',
  title: 'Potential injection issue',
  description: 'Untrusted input reaches a sensitive operation.',
  file: 'src/app.ts',
  suggestion: 'Validate and safely handle the input.',
  confidence: 0.95,
  source: 'ai',
};

describe('Security Engine', () => {
  it('returns complete when both engines succeed', async () => {
    const result = await runSecurityAnalysisWithEngines(diff, {
      rules: analyzeDiffWithRules,
      ai: async () => ({
        summary: 'AI security analysis completed.',
        findings: [],
      }),
    });

    assert.equal(result.status, 'complete');
    assert.ok(result.findings.length > 0);
    assert.equal(result.riskLevel, 'high');
  });

  it('preserves rule findings when AI fails', async () => {
    const expected = analyzeDiffWithRules(diff);

    const result = await runSecurityAnalysisWithEngines(diff, {
      rules: analyzeDiffWithRules,
      ai: async () => {
        throw new Error('AI provider unavailable');
      },
    });

    assert.equal(result.status, 'partial');
    assert.deepEqual(result.findings, expected);
    assert.ok(result.findings.length > 0);
    assert.match(result.summary, /AI-assisted analysis was unavailable/);
  });

  it('preserves AI findings when rules fail', async () => {
    const result = await runSecurityAnalysisWithEngines(diff, {
      rules: () => {
        throw new Error('Rule engine unavailable');
      },
      ai: async () => ({
        summary: 'AI analysis completed.',
        findings: [aiFinding],
      }),
    });

    assert.equal(result.status, 'partial');
    assert.equal(result.findings.length, 1);
    assert.equal(result.findings[0].source, 'ai');
    assert.equal(result.riskLevel, 'high');
    assert.match(
      result.summary,
      /Rule-based security checks were unavailable/
    );
  });

  it('throws when both engines fail', async () => {
    await assert.rejects(
      runSecurityAnalysisWithEngines(diff, {
        rules: () => {
          throw new Error('Rule engine unavailable');
        },
        ai: async () => {
          throw new Error('AI provider unavailable');
        },
      }),
      {
        message:
          'Security analysis could not be completed by either analysis engine',
      }
    );
  });

  it('rejects an empty diff', async () => {
    let enginesCalled = false;

    await assert.rejects(
      runSecurityAnalysisWithEngines('   ', {
        rules: () => {
          enginesCalled = true;
          return [];
        },
        ai: async () => {
          enginesCalled = true;
          return {
            summary: 'Analysis completed.',
            findings: [],
          };
        },
      }),
      {
        message: 'Pull request diff is empty',
      }
    );

    assert.equal(enginesCalled, false);
  });
});
