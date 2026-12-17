import {
  analyzeDiffWithRules,
  type RuleFinding,
  type RuleSeverity,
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
  status: 'complete' | 'partial';
  riskLevel: RuleSeverity;
  findings: CombinedSecurityFinding[];
  analyzedAt: Date;
}

interface SecurityAnalysisEngines {
  rules: (diff: string) => RuleFinding[];
  ai: (diff: string) => Promise<{
    summary: string;
    findings: SecurityFinding[];
  }>;
}

const severityRank: Record<RuleSeverity, number> = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

const getErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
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
      finding.file.toLowerCase().trim(),
      finding.category,
      finding.title.toLowerCase().trim(),
    ].join(':');

    const existing = combined.get(key);

    if (!existing) {
      combined.set(key, finding);
      continue;
    }

    if (severityRank[finding.severity] > severityRank[existing.severity]) {
      combined.set(key, finding);
    }
  }

  return Array.from(combined.values());
};

export const runSecurityAnalysisWithEngines = async (
  diff: string,
  engines: SecurityAnalysisEngines
): Promise<CombinedSecurityReview> => {
  if (!diff?.trim()) {
    throw new Error('Pull request diff is empty');
  }

  console.log('[Security Engine] Starting analysis');

  const [rulesResult, aiResult] = await Promise.allSettled([
    Promise.resolve().then(() => engines.rules(diff)),
    Promise.resolve().then(() => engines.ai(diff)),
  ]);

  const ruleFindings: RuleFinding[] =
    rulesResult.status === 'fulfilled' ? rulesResult.value : [];

  const aiReview =
    aiResult.status === 'fulfilled' ? aiResult.value : null;

  if (
    rulesResult.status === 'rejected' &&
    aiResult.status === 'rejected'
  ) {
    console.error('[Security Engine] Both analysis engines failed:', {
      rulesError: getErrorMessage(rulesResult.reason),
      aiError: getErrorMessage(aiResult.reason),
    });

    throw new Error(
      'Security analysis could not be completed by either analysis engine'
    );
  }

  if (rulesResult.status === 'rejected') {
    console.error('[Security Engine] Rule-based analysis failed:', {
      message: getErrorMessage(rulesResult.reason),
    });
  }

  if (aiResult.status === 'rejected') {
    console.error('[Security Engine] AI analysis failed:', {
      message: getErrorMessage(aiResult.reason),
    });
  }

  const aiFindings: SecurityFinding[] = aiReview?.findings ?? [];

  const findings = mergeFindings(ruleFindings, aiFindings);
  const riskLevel = calculateRiskLevel(findings);

  const status: 'complete' | 'partial' =
    rulesResult.status === 'fulfilled' &&
    aiResult.status === 'fulfilled'
      ? 'complete'
      : 'partial';

  let summary: string;

  if (status === 'complete' && aiReview !== null) {
    summary = aiReview.summary;
  } else if (aiReview !== null) {
    summary =
      `${aiReview.summary} ` +
      'Rule-based security checks were unavailable. This analysis is partial.';
  } else {
    summary =
      'Rule-based security checks completed. ' +
      'AI-assisted analysis was unavailable. This analysis is partial.';
  }

  console.log('[Security Engine] Rule findings:', ruleFindings.length);
  console.log('[Security Engine] AI findings:', aiFindings.length);
  console.log('[Security Engine] Combined findings:', findings.length);
  console.log('[Security Engine] Analysis status:', status);
  console.log('[Security Engine] Final risk:', riskLevel);

  return {
    summary,
    status,
    riskLevel,
    findings,
    analyzedAt: new Date(),
  };
};

export const runSecurityAnalysis = async (
  diff: string
): Promise<CombinedSecurityReview> => {
  return runSecurityAnalysisWithEngines(diff, {
    rules: analyzeDiffWithRules,
    ai: analyzePullRequestSecurity,
  });
};
