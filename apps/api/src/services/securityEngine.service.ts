import {
  analyzeDiffWithRules,
  type RuleFinding,
  type RuleSeverity
} from './securityRules.service.js';

import {
  analyzePullRequestSecurity,
  type SecurityFinding,
} from './securityReview.service.js';

export interface CombinedSecurityFinding {
  severity: RuleSeverity;
  category: SecurityFinding['category'];
  title: string;
  description: string;
  file: string;
  suggestion: string;
  confidence: number;
  source: 'ai' | 'rule-based';
}

export interface CombinedSecurityReview {
  summary: string;
  riskLevel: RuleSeverity;
  findings: CombinedSecurityFinding[];
  analyzedAt: Date;
}

const severityRank: Record<RuleSeverity, number> = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

const calculateRiskLevel = (
  findings: CombinedSecurityFinding[]
): RuleSeverity => {
  if (findings.length === 0) {
    return 'low';
  }

  return findings.reduce<RuleSeverity>(
    (highest, finding) =>
      severityRank[finding.severity] > severityRank[highest]
        ? finding.severity
        : highest,
    'low'
  );
};

const mergeFindings = (
  ruleFindings: RuleFinding[],
  aiFindings: SecurityFinding[]
): CombinedSecurityFinding[] => {
  const combined = new Map<string, CombinedSecurityFinding>();

  for (const finding of [...ruleFindings, ...aiFindings]) {
    const key = [
      finding.file.toLowerCase(),
      finding.category,
      finding.title.toLowerCase().trim(),
    ].join(':');

    const existing = combined.get(key);

    if (!existing) {
      combined.set(key, finding);
      continue;
    }

    if (
      severityRank[finding.severity] >
      severityRank[existing.severity]
    ) {
      combined.set(key, finding);
    }
  }

  return Array.from(combined.values());
};

export const runSecurityAnalysis = async (
  diff: string
): Promise<CombinedSecurityReview> => {
  if (!diff?.trim()) {
    throw new Error('Pull request diff is empty');
  }

  console.log('[Security Engine] Starting analysis');

  const ruleFindings = analyzeDiffWithRules(diff);

  const aiReview = await analyzePullRequestSecurity(diff);

  const findings = mergeFindings(
    ruleFindings,
    aiReview.findings
  );

  const riskLevel = calculateRiskLevel(findings);

  console.log('[Security Engine] Rule findings:', ruleFindings.length);
  console.log('[Security Engine] AI findings:', aiReview.findings.length);
  console.log('[Security Engine] Combined findings:', findings.length);
  console.log('[Security Engine] Final risk:', riskLevel);

  return {
    summary: aiReview.summary,
    riskLevel,
    findings,
    analyzedAt: new Date(),
  };
};
