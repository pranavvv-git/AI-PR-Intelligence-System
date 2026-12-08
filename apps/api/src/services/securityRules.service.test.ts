import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { analyzeDiffWithRules } from './securityRules.service.js';

describe('Security Rules Engine', () => {
  it('detects a potential API key', () => {
    const diff = [
      '+++ b/src/config.ts',
      '+const api_key = "EXAMPLE_NOT_REAL_KEY_123456789";',
    ].join('\n');

    const findings = analyzeDiffWithRules(diff);

    assert.ok(findings.some(
      (finding) => finding.title === 'Potential API key'
    ));
  });

  it('detects dynamic code execution', () => {
    const diff = [
      '+++ b/src/app.ts',
      '+const result = eval(userInput);',
    ].join('\n');

    const findings = analyzeDiffWithRules(diff);

    assert.ok(findings.some(
      (finding) => finding.title === 'Dynamic code execution detected'
    ));
  });

  it('detects disabled TLS verification', () => {
    const diff = [
      '+++ b/src/client.ts',
      '+const options = { rejectUnauthorized: false };',
    ].join('\n');

    const findings = analyzeDiffWithRules(diff);

    assert.ok(findings.some(
      (finding) => finding.title === 'TLS certificate verification disabled'
    ));
  });

  it('ignores removed lines', () => {
    const diff = [
      '+++ b/src/config.ts',
      '-const api_key = "EXAMPLE_NOT_REAL_KEY_123456789";',
      '+const apiKey = process.env.API_KEY;',
    ].join('\n');

    const findings = analyzeDiffWithRules(diff);

    assert.equal(findings.length, 0);
  });

  it('returns no findings for safe code', () => {
    const diff = [
      '+++ b/src/app.ts',
      '+const greeting = "Hello World";',
      '+const total = 10 + 20;',
    ].join('\n');

    const findings = analyzeDiffWithRules(diff);

    assert.equal(findings.length, 0);
  });

  it('removes duplicate findings from the same file', () => {
    const diff = [
      '+++ b/src/app.ts',
      '+const first = eval(inputOne);',
      '+const second = eval(inputTwo);',
    ].join('\n');

    const findings = analyzeDiffWithRules(diff);

    const dynamicFindings = findings.filter(
      (finding) => finding.title === 'Dynamic code execution detected'
    );

    assert.equal(dynamicFindings.length, 1);
  });
});
