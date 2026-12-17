import test from 'node:test';
import assert from 'node:assert/strict';

import { calculateRepositoryHealth } from './repositoryHealth.service.js';

test('returns complete health when all dimensions are available', () => {
  const result = calculateRepositoryHealth({
    codeQuality: 90,
    prActivity: 80,
    security: 100,
    maintenance: 70,
  });

  assert.equal(result.status, 'complete');
  assert.equal(result.availableDimensions, 4);
  assert.equal(result.totalDimensions, 4);
  assert.equal(result.overallScore, 86);
  assert.deepEqual(result.notApplicableDimensions, []);
});

test('returns partial when some applicable dimensions are missing', () => {
  const result = calculateRepositoryHealth({
    codeQuality: 90,
    prActivity: null,
    security: 80,
    maintenance: 70,
  });

  assert.equal(result.status, 'partial');
  assert.equal(result.overallScore, null);
  assert.equal(result.availableDimensions, 3);
  assert.equal(result.totalDimensions, 4);
});

test('returns insufficient_data when no dimensions are available', () => {
  const result = calculateRepositoryHealth({
    codeQuality: null,
    prActivity: null,
    security: null,
    maintenance: null,
  });

  assert.equal(result.status, 'insufficient_data');
  assert.equal(result.overallScore, null);
  assert.equal(result.availableDimensions, 0);
});

test('excludes not-applicable dimensions and recalculates weights', () => {
  const result = calculateRepositoryHealth({
    codeQuality: 80,
    prActivity: 60,
    security: 100,
    maintenance: null,
    notApplicable: ['maintenance'],
  });

  assert.equal(result.status, 'complete');
  assert.equal(result.availableDimensions, 3);
  assert.equal(result.totalDimensions, 3);
  assert.equal(result.overallScore, 80);
  assert.deepEqual(result.notApplicableDimensions, ['maintenance']);
});

test('returns insufficient_data when all dimensions are not applicable', () => {
  const result = calculateRepositoryHealth({
    codeQuality: null,
    prActivity: null,
    security: null,
    maintenance: null,
    notApplicable: [
      'codeQuality',
      'prActivity',
      'security',
      'maintenance',
    ],
  });

  assert.equal(result.status, 'insufficient_data');
  assert.equal(result.overallScore, null);
  assert.equal(result.totalDimensions, 0);
  assert.equal(result.availableDimensions, 0);
  assert.equal(result.notApplicableDimensions.length, 4);
});

test('ignores scores outside the valid 0–100 range', () => {
  const result = calculateRepositoryHealth({
    codeQuality: 120,
    prActivity: -10,
    security: 80,
    maintenance: 70,
  });

  assert.equal(result.status, 'partial');
  assert.equal(result.overallScore, null);
  assert.equal(result.availableDimensions, 2);
});

test('accepts zero as a valid score', () => {
  const result = calculateRepositoryHealth({
    codeQuality: 0,
    prActivity: 0,
    security: 0,
    maintenance: 0,
  });

  assert.equal(result.status, 'complete');
  assert.equal(result.overallScore, 0);
});

test('ignores non-finite scores', () => {
  const result = calculateRepositoryHealth({
    codeQuality: Number.NaN,
    prActivity: Number.POSITIVE_INFINITY,
    security: 80,
    maintenance: 70,
  });

  assert.equal(result.status, 'partial');
  assert.equal(result.availableDimensions, 2);
});
