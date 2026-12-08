export type RuleSeverity = 'critical' | 'high' | 'medium' | 'low';

export type SecurityCategory =
    | 'sensitive_data'
    | 'configuration'
    | 'injection'
    | 'authentication'
    | 'authorization'
    | 'input_validation'
    | 'cryptography'
    | 'other';

export interface RuleFinding {
    severity: RuleSeverity;
    category: SecurityCategory;
    title: string;
    description: string;
    file: string;
    suggestion: string;
    confidence: number;
    source: 'rule-based';
}

const secretPatterns = [
    {
        name: 'Potential API key',
        pattern: /(?:api[_-]?key)\s*[:=]\s*["'][A-Za-z0-9_-]{16,}["']/i,
    },
    {
        name: 'Potential access token',
        pattern: /(?:access[_-]?token)\s*[:=]\s*["'][A-Za-z0-9_.-]{16,}["']/i,
    },
    {
        name: 'Potential private key',
        pattern: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
    },
];

export const analyzeDiffWithRules = (
    diff: string
): RuleFinding[] => {
    if (!diff?.trim()) {
        return [];
    }

    const findings: RuleFinding[] = [];
    const lines = diff.split('\n');
    let currentFile = 'unknown';

    for (const line of lines) {
        if (line.startsWith('+++ b/')) {
            currentFile = line.slice(6);
            continue;
        }
        if (!line.startsWith('+') || line.startsWith('+++')) {
            continue;
        }

        const addedCode = line.slice(1);

        for (const secret of secretPatterns) {
            if (secret.pattern.test(addedCode)) {
                findings.push({
                    severity: 'critical',
                    category: 'sensitive_data',
                    title: secret.name,
                    description:
                        'A newly added line matches a pattern commonly associated with exposed credentials. Verify it without displaying the actual value.',
                    file: currentFile,
                    suggestion:
                        'Remove the credential from source code, rotate it if it is real, and use environment variables or a secure secret manager.',
                    confidence: 0.85,
                    source: 'rule-based',
                });

                break;
            }
        }

        if (
            /\beval\s*\(/.test(addedCode) ||
            /\bnew Function\s*\(/.test(addedCode)
        ) {
            findings.push({
                severity: 'high',
                category: 'injection',
                title: 'Dynamic code execution detected',
                description:
                    'Newly added code uses a dynamic code execution construct. Review how its input is controlled.',
                file: currentFile,
                suggestion:
                    'Avoid dynamic code execution where possible. Prefer explicit operations and validated inputs.',
                confidence: 0.8,
                source: 'rule-based',
            });
        }

        if (
            /(?:rejectUnauthorized\s*:\s*false|NODE_TLS_REJECT_UNAUTHORIZED\s*=\s*['"]?0)/i.test(
                addedCode
            )
        ) {
            findings.push({
                severity: 'high',
                category: 'configuration',
                title: 'TLS certificate verification disabled',
                description:
                    'Newly added configuration appears to disable TLS certificate verification.',
                file: currentFile,
                suggestion:
                    'Keep TLS certificate verification enabled and configure trusted certificates correctly.',
                confidence: 0.95,
                source: 'rule-based',
            });
        }
    }
    
    const uniqueFindings = new Map<string, RuleFinding>();

    for (const finding of findings) {
        const key = `${finding.file}:${finding.title}`;

        if (!uniqueFindings.has(key)) {
            uniqueFindings.set(key, finding);
        }
    }

    return Array.from(uniqueFindings.values());
};
