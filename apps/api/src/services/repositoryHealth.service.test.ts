import test from 'node:test';
import assert from 'node:assert/strict';

import { calculateRepositoryHealth } from './repositoryHealth.service.js';

test('calculates weighted repository health score', () => {
  const result = calculateRepositoryHealth({
    codeQuality: 90,
    prActivity: 80,
    security: 100,
    maintenance: 70,
  });

  assert.equal(result.overallScore, 86);
  assert.equal(result.status, 'complete');
});

test('returns insufficient data when no dimensions are available', () => {
  const result = calculateRepositoryHealth({
    codeQuality: null,
    prActivity: null,
    security: null,
    maintenance: null,
  });

  assert.equal(result.overallScore, null);
  assert.equal(result.status, 'insufficient_data');
});

test('does not calculate overall score when data is partial', () => {
  const result = calculateRepositoryHealth({
    codeQuality: 90,
    prActivity: 80,
    security: null,
    maintenance: 70,
  });

  assert.equal(result.overallScore, null);
  assert.equal(result.status, 'partial');
  assert.equal(result.availableDimensions, 3);
});

test('rejects scores outside the 0-100 range', () => {
  const result = calculateRepositoryHealth({
    codeQuality: 120,
    prActivity: 80,
    security: 90,
    maintenance: 70,
  });

  assert.equal(result.dimensions.codeQuality, null);
  assert.equal(result.status, 'partial');
});

test('rejects non-finite scores', () => {
  const result = calculateRepositoryHealth({
    codeQuality: NaN,
    prActivity: 80,
    security: 90,
    maintenance: 70,
  });

  assert.equal(result.dimensions.codeQuality, null);
  assert.equal(result.status, 'partial');
});