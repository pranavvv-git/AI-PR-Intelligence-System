import test from 'node:test';
import assert from 'node:assert/strict';

import { calculatePRRisk } from './prRisk.service.js';

const cleanAIReview = {
  riskLevel: 'low' as const,
  qualityScore: 95,
  findings: [],
};

const cleanSecurityReview = {
  riskLevel: 'low' as const,
  findings: [],
};

test('returns insufficient data when no reviews exist', () => {
  const result = calculatePRRisk({});
  assert.equal(result.riskLevel, 'insufficient_data');
  assert.equal(result.recommendation, 'Needs Review');
});

test('recommends safe merge when both reviews are clean', () => {
  const result = calculatePRRisk({
    aiReview: cleanAIReview,
    securityReview: cleanSecurityReview,
  });

  assert.equal(result.riskScore, 0);
  assert.equal(result.riskLevel, 'low');
  assert.equal(result.recommendation, 'Safe to Merge');
});

test('increases score for medium severity findings', () => {
  const result = calculatePRRisk({
    aiReview: {
      ...cleanAIReview,
      findings: [{
        severity: 'medium' as const,
        title: 'Performance issue',
        category: 'performance',
        file: 'src/app.ts',
        description: 'Review this operation.',
      }],
    },
    securityReview: cleanSecurityReview,
  });

  assert.equal(result.riskScore, 8);
  assert.equal(result.recommendation, 'Needs Review');
});

test('classifies critical security findings as high risk', () => {
  const result = calculatePRRisk({
    aiReview: cleanAIReview,
    securityReview: {
      riskLevel: 'critical',
      findings: [{
        severity: 'critical' as const,
        title: 'Critical security issue',
        category: 'authentication',
        file: 'src/auth.ts',
        description: 'Requires resolution.',
        confidence: 0.99,
      }],
    },
  });

  assert.equal(result.riskScore, 85);
  assert.equal(result.riskLevel, 'critical');
  assert.equal(result.recommendation, 'High Risk');
});

test('does not recommend safe merge when security review is missing', () => {
  const result = calculatePRRisk({
    aiReview: cleanAIReview,
  });

  assert.equal(result.recommendation, 'Needs Review');
});

test('caps the risk score at 100', () => {
  const result = calculatePRRisk({
    aiReview: {
      ...cleanAIReview,
      findings: Array(5).fill({
        severity: 'critical' as const,
        title: 'Critical issue',
        category: 'bug',
        file: 'src/app.ts',
        description: 'Critical issue detected.',
      }),
    },
    securityReview: cleanSecurityReview,
  });

  assert.equal(result.riskScore, 100);
});
