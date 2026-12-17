type Severity = 'critical' | 'high' | 'medium' | 'low';
type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

interface ReviewFinding {
  severity: Severity;
  title: string;
  category: string;
  file: string;
  description: string;
}

interface ReviewCoverageInput {
  status: 'complete' | 'partial';
  isComplete: boolean;
  totalFiles: number;
  reviewedFiles: number;
  skippedFiles: string[];
  totalChunks: number;
  reviewedChunks: number;
}

interface AIReviewInput {
  riskLevel: RiskLevel;
  findings: ReviewFinding[];
  qualityScore: number;
  reviewCoverage?: ReviewCoverageInput;
}

interface SecurityReviewInput {
  status?: 'complete' | 'partial';
  riskLevel: RiskLevel;
  findings: (ReviewFinding & {
    confidence: number;
  })[];
}

interface RiskInput {
  aiReview?: AIReviewInput;
  securityReview?: SecurityReviewInput;
  merged?: boolean;
}

export interface PRRiskResult {
  riskScore: number;
  riskLevel: RiskLevel | 'insufficient_data';
  recommendation: 'Safe to Merge' | 'Needs Review' | 'High Risk' | 'Already Merged';
  reviewsAvailable: {
    ai: boolean;
    security: boolean;
  };
  findingCounts: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  reasons: string[];
}

const severityWeights: Record<Severity, number> = {
  critical: 40,
  high: 20,
  medium: 8,
  low: 3,
};

const riskLevelFromScore = (score: number): RiskLevel => {
  if (score >= 75) return 'critical';
  if (score >= 50) return 'high';
  if (score >= 25) return 'medium';
  return 'low';
};

export const calculatePRRisk = ({
  aiReview,
  securityReview,
  merged,
}: RiskInput): PRRiskResult => {
  const reviewsAvailable = {
    ai: Boolean(aiReview),
    security: Boolean(securityReview),
  };

  const isAIReviewComplete =
    Boolean(aiReview?.reviewCoverage?.isComplete) &&
    aiReview?.reviewCoverage?.status === 'complete';

  // Missing status in legacy records is treated as incomplete.
  const isSecurityReviewComplete =
    securityReview?.status === 'complete';

  const reasons: string[] = [];

  const findings = [
    ...(aiReview?.findings ?? []),
    ...(securityReview?.findings ?? []),
  ];

  const findingCounts = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
  };

  let score = 0;

  for (const finding of findings) {
    findingCounts[finding.severity] += 1;
    score += severityWeights[finding.severity];
  }

  const criticalSecurityFinding =
    securityReview?.findings.some(
      (finding) => finding.severity === 'critical'
    ) ?? false;

  const highSecurityFinding =
    securityReview?.findings.some(
      (finding) => finding.severity === 'high'
    ) ?? false;

  if (criticalSecurityFinding) {
    score = Math.max(score, 85);
    reasons.push('Critical security finding requires resolution.');
  }

  if (highSecurityFinding) {
    score = Math.max(score, 60);
    reasons.push('High-severity security finding requires review.');
  }

  score = Math.min(score, 100);

  if (findingCounts.critical > 0) {
    reasons.push(`${findingCounts.critical} critical finding(s) detected.`);
  }

  if (findingCounts.high > 0) {
    reasons.push(`${findingCounts.high} high-severity finding(s) detected.`);
  }

  if (findingCounts.medium > 0) {
    reasons.push(`${findingCounts.medium} medium-severity finding(s) detected.`);
  }

  if (findingCounts.low > 0) {
    reasons.push(`${findingCounts.low} low-severity finding(s) detected.`);
  }

  if (!aiReview || !securityReview) {
    reasons.push(
      'Both AI and security reviews are required for merge confidence.'
    );
  }

  if (aiReview && !isAIReviewComplete) {
    reasons.push(
      'AI review is incomplete. Full review coverage is required for merge confidence.'
    );
  }

  if (securityReview && !isSecurityReviewComplete) {
    reasons.push(
      'Security analysis is incomplete or has an unknown status. Complete security analysis is required for merge confidence.'
    );
  }

  if (merged) {
    reasons.push('Pull request has already been merged.');
  }

  if (!aiReview && !securityReview) {
    return {
      riskScore: 0,
      riskLevel: 'insufficient_data',
      recommendation: merged ? 'Already Merged' : 'Needs Review',
      reviewsAvailable,
      findingCounts,
      reasons: merged
        ? ['No AI or security review is available.', 'Pull request has already been merged.']
        : ['No AI or security review is available.'],
    };
  }

  const riskLevel = riskLevelFromScore(score);

  const hasCriticalFinding = findingCounts.critical > 0;
  const hasAnyFinding = findings.length > 0;

  const recommendation =
    merged
      ? 'Already Merged'
      : criticalSecurityFinding ||
    hasCriticalFinding ||
    highSecurityFinding
      ? 'High Risk'
      : !aiReview ||
          !isAIReviewComplete ||
          !securityReview ||
          !isSecurityReviewComplete ||
          hasAnyFinding
        ? 'Needs Review'
        : 'Safe to Merge';

  if (reasons.length === 0) {
    reasons.push(
      'No significant findings detected in the available reviews.'
    );
  }

  return {
    riskScore: score,
    riskLevel,
    recommendation,
    reviewsAvailable,
    findingCounts,
    reasons,
  };
};


