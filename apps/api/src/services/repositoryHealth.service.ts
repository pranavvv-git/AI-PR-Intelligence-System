const weights = {
  codeQuality: 30,
  prActivity: 25,
  security: 25,
  maintenance: 20,
} as const;

type Dimension = keyof typeof weights;

export interface RepositoryHealthInput {
  codeQuality: number | null;
  prActivity: number | null;
  security: number | null;
  maintenance: number | null;
  notApplicable?: Dimension[];
}

export interface RepositoryHealthResult {
  overallScore: number | null;
  status: 'complete' | 'partial' | 'insufficient_data';
  dimensions: {
    codeQuality: number | null;
    prActivity: number | null;
    security: number | null;
    maintenance: number | null;
  };
  availableDimensions: number;
  totalDimensions: number;
  notApplicableDimensions: Dimension[];
}

const isValidScore = (
  score: number | null
): score is number =>
  typeof score === 'number' &&
  Number.isFinite(score) &&
  score >= 0 &&
  score <= 100;

export const calculateRepositoryHealth = (
  input: RepositoryHealthInput
): RepositoryHealthResult => {
  const notApplicable = new Set<Dimension>(
    input.notApplicable ?? []
  );

  const dimensions = {
    codeQuality: isValidScore(input.codeQuality)
      ? input.codeQuality
      : null,
    prActivity: isValidScore(input.prActivity)
      ? input.prActivity
      : null,
    security: isValidScore(input.security)
      ? input.security
      : null,
    maintenance: isValidScore(input.maintenance)
      ? input.maintenance
      : null,
  };

  for (const dimension of notApplicable) {
    dimensions[dimension] = null;
  }

  const allDimensions = Object.keys(weights) as Dimension[];

  const applicableDimensions = allDimensions.filter(
    (dimension) => !notApplicable.has(dimension)
  );

  const notApplicableDimensions = allDimensions.filter(
    (dimension) => notApplicable.has(dimension)
  );

  const availableDimensions = applicableDimensions.filter(
    (dimension) => dimensions[dimension] !== null
  ).length;

  const totalDimensions = applicableDimensions.length;

  if (availableDimensions === 0) {
    return {
      overallScore: null,
      status: 'insufficient_data',
      dimensions,
      availableDimensions,
      totalDimensions,
      notApplicableDimensions,
    };
  }

  if (availableDimensions !== totalDimensions) {
    return {
      overallScore: null,
      status: 'partial',
      dimensions,
      availableDimensions,
      totalDimensions,
      notApplicableDimensions,
    };
  }

  const applicableWeight = applicableDimensions.reduce(
    (sum, dimension) => sum + weights[dimension],
    0
  );

  const weightedScore = applicableDimensions.reduce(
    (sum, dimension) =>
      sum + dimensions[dimension]! * weights[dimension],
    0
  );

  return {
    overallScore: Math.round(
      weightedScore / applicableWeight
    ),
    status: 'complete',
    dimensions,
    availableDimensions,
    totalDimensions,
    notApplicableDimensions,
  };
};
