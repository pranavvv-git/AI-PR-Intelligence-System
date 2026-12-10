import { useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Loader2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';

const API_URL = 'http://127.0.0.1:5000/api';

type Severity = 'critical' | 'high' | 'medium' | 'low';

type SecurityFinding = {
  severity: Severity;
  category: string;
  title: string;
  description: string;
  file: string;
  suggestion: string;
  confidence: number;
  source: 'ai' | 'rule-based';
};

type SecurityReview = {
  summary: string;
  riskLevel: Severity;
  findings: SecurityFinding[];
  analyzedAt: string;
};

type Props = {
  repositoryId: string;
  pullNumber: number;
  initialReview?: SecurityReview;
  onAnalysisComplete?: () => void;
};

function SecurityAnalysis({
  repositoryId,
  pullNumber,
  initialReview,
  onAnalysisComplete,
}: Props) {
  const [review, setReview] = useState<SecurityReview | undefined>(
    initialReview
  );
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');

  const runAnalysis = async () => {
    if (!repositoryId) return;

    setAnalyzing(true);
    setError('');

    try {
      const response = await fetch(
        `${API_URL}/pull-requests/${repositoryId}/${pullNumber}/security-analysis`,
        {
          method: 'POST',
          credentials: 'include',
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Security analysis failed');
      }

      if (
        !data.securityReview ||
        !Array.isArray(data.securityReview.findings) ||
        !data.securityReview.riskLevel
      ) {
        throw new Error('Invalid security analysis response');
      }

      setReview(data.securityReview);
      onAnalysisComplete?.();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not complete security analysis'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const severityStyles: Record<Severity, string> = {
    critical: 'border-white/30 bg-white/10 text-white',
    high: 'border-white/20 bg-white/[0.07] text-white',
    medium: 'border-white/15 bg-white/[0.04] text-neutral-300',
    low: 'border-white/10 bg-white/[0.03] text-neutral-400',
  };

  const riskStyle = review?.riskLevel
    ? severityStyles[review.riskLevel]
    : severityStyles.low;

  return (
    <section className="space-y-5 rounded-2xl border border-white/[0.08] bg-[#0d0d0d] p-5 sm:p-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]">
              <ShieldCheck size={19} className="text-white" />
            </div>

            <div>
              <h4 className="text-base font-semibold tracking-tight text-white">
                Security Analysis
              </h4>

              <p className="mt-1 text-xs text-neutral-500">
                AI-powered and rule-based security checks
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={runAnalysis}
          disabled={analyzing}
          className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {analyzing ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Sparkles size={15} />
          )}

          {analyzing
            ? 'Analyzing security...'
            : review
              ? 'Run Analysis Again'
              : 'Run Security Analysis'}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/[0.04] p-4 text-sm text-neutral-300">
          <AlertCircle size={17} className="shrink-0 text-white" />
          {error}
        </div>
      )}

      {/* Analysis Results */}
      {review && (
        <div className="space-y-5">
          {/* Overall Risk */}
          <div className="rounded-xl border border-white/[0.08] bg-[#111111] p-5">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-neutral-500">
              <ShieldAlert size={15} />
              Overall Security Risk
            </div>

            <div className="mt-4">
              <span
                className={`inline-flex rounded-full border px-3 py-1.5 text-xs font-semibold uppercase tracking-wider ${riskStyle}`}
              >
                {review.riskLevel}
              </span>
            </div>

            <p className="mt-4 text-sm leading-7 text-neutral-300">
              {review.summary}
            </p>
          </div>

          {/* Findings */}
          <div>
            <div className="mb-4 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Security Findings
              </p>

              <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs text-neutral-400">
                {review.findings.length} findings
              </span>
            </div>

            {review.findings.length === 0 ? (
              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-5">
                <ShieldCheck size={19} className="shrink-0 text-neutral-300" />

                <p className="text-sm leading-relaxed text-neutral-300">
                  No security issues were identified by this analysis.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {review.findings.map((finding, index) => (
                  <article
                    key={`${finding.file}-${finding.title}-${index}`}
                    className="rounded-xl border border-white/[0.08] bg-[#111111] p-5 transition hover:border-white/15"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider ${severityStyles[finding.severity]}`}
                      >
                        {finding.severity}
                      </span>

                      <span className="text-xs text-neutral-500">
                        {finding.category.replace(/_/g, ' ')}
                      </span>

                      <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] text-neutral-400">
                        {finding.source === 'ai' ? 'AI' : 'Rule-based'}
                      </span>
                    </div>

                    <h5 className="mt-4 text-sm font-semibold text-white">
                      {finding.title}
                    </h5>

                    <p className="mt-2 text-sm leading-7 text-neutral-400">
                      {finding.description}
                    </p>

                    <div className="mt-4 rounded-lg border border-white/[0.07] bg-black/30 p-3">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                        Affected file
                      </p>

                      <p className="mt-1 break-all text-xs text-neutral-300">
                        {finding.file}
                      </p>
                    </div>

                    <div className="mt-3 rounded-lg border border-white/[0.07] bg-white/[0.025] p-3">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                        Suggested fix
                      </p>

                      <p className="mt-2 text-sm leading-6 text-neutral-300">
                        {finding.suggestion}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-white/[0.07] pt-3">
                      <span className="text-xs text-neutral-500">
                        Confidence
                      </span>

                      <span className="text-xs font-semibold text-neutral-300">
                        {Math.round(finding.confidence * 100)}%
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* Timestamp */}
          {review.analyzedAt && (
            <p className="border-t border-white/[0.07] pt-4 text-[11px] text-neutral-600">
              Analyzed on{' '}
              {new Date(review.analyzedAt).toLocaleString()}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

export default SecurityAnalysis;
