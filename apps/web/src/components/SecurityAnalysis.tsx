import { useEffect, useState } from 'react';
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
};

function SecurityAnalysis({
  repositoryId,
  pullNumber,
  initialReview,
}: Props) {
  const [review, setReview] = useState<SecurityReview | undefined>(
    initialReview
  );
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setReview(initialReview);
  }, [initialReview]);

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
    critical: 'border-red-500/20 bg-red-500/10 text-red-300',
    high: 'border-orange-500/20 bg-orange-500/10 text-orange-300',
    medium: 'border-yellow-500/20 bg-yellow-500/10 text-yellow-300',
    low: 'border-emerald-500/20 bg-emerald-500/10 text-emerald-300',
  };

  const riskStyle =
    review?.riskLevel
      ? severityStyles[review.riskLevel]
      : severityStyles.low;

  return (
    <div className="space-y-4 rounded-xl border border-emerald-500/20 bg-[#0c111c] p-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck size={18} className="text-emerald-400" />
            <h4 className="font-semibold text-white">
              Security Analysis
            </h4>
          </div>

          <p className="mt-1 text-xs text-slate-500">
            AI-powered and rule-based security checks
          </p>
        </div>

        <button
          onClick={runAnalysis}
          disabled={analyzing}
          className="flex items-center justify-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm font-medium text-emerald-300 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50"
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

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {review && (
        <div className="space-y-4">
          <div className="rounded-lg border border-white/[0.07] bg-[#101725] p-4">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <ShieldAlert size={15} />
              Overall Security Risk
            </div>

            <div className="mt-3">
              <span
                className={`inline-flex rounded-full border px-3 py-1.5 text-sm font-semibold uppercase ${riskStyle}`}
              >
                {review.riskLevel}
              </span>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              {review.summary}
            </p>
          </div>

          <div>
            <p className="mb-3 text-xs font-medium uppercase tracking-wide text-slate-500">
              Security Findings ({review.findings.length})
            </p>

            {review.findings.length === 0 ? (
              <p className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4 text-sm text-emerald-300">
                No security issues were identified by this analysis.
              </p>
            ) : (
              <div className="space-y-3">
                {review.findings.map((finding, index) => (
                  <div
                    key={`${finding.file}-${finding.title}-${index}`}
                    className="rounded-lg border border-white/[0.07] bg-[#101725] p-4"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2 py-1 text-[10px] uppercase ${severityStyles[finding.severity]}`}
                      >
                        {finding.severity}
                      </span>

                      <span className="text-xs text-slate-400">
                        {finding.category.replace(/_/g, ' ')}
                      </span>

                      <span className="rounded-full border border-indigo-500/20 bg-indigo-500/10 px-2 py-1 text-[10px] text-indigo-300">
                        {finding.source === 'ai' ? 'AI' : 'Rule-based'}
                      </span>
                    </div>

                    <h5 className="mt-3 text-sm font-semibold text-white">
                      {finding.title}
                    </h5>

                    <p className="mt-2 text-sm leading-relaxed text-slate-400">
                      {finding.description}
                    </p>

                    <p className="mt-3 break-all text-xs text-indigo-300">
                      File: {finding.file}
                    </p>

                    <p className="mt-2 text-sm text-slate-300">
                      <span className="font-medium text-emerald-300">
                        Suggested fix:
                      </span>{' '}
                      {finding.suggestion}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
                      <span className="text-xs text-slate-500">
                        Confidence
                      </span>

                      <span className="text-xs font-medium text-white">
                        {Math.round(finding.confidence * 100)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {review.analyzedAt && (
            <p className="text-[11px] text-slate-500">
              Analyzed on{' '}
              {new Date(review.analyzedAt).toLocaleString()}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default SecurityAnalysis;
