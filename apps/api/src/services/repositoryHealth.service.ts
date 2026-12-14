export interface RepositoryHealthInput {
  codeQuality: number | null;
  prActivity: number | null;
  security: number | null;
  maintenance: number | null;
}

export interface RepositoryHealthResult {
  overallScore: number | null;
  status: 'complete' | 'partial' | 'insufficient_data';
  dimensions: RepositoryHealthInput;
  availableDimensions: number;
  totalDimensions: number;
}

const weights = {
  codeQuality: 30,
  prActivity: 25,
  security: 25,
  maintenance: 20,
};

const isValidScore = (score: number | null): score is number =>
  score !== null &&
  Number.isFinite(score) &&
  score >= 0 &&
  score <= 100;

export const calculateRepositoryHealth = (
  input: RepositoryHealthInput
): RepositoryHealthResult => {
  const dimensions = {
    codeQuality: isValidScore(input.codeQuality) ? input.codeQuality : null,
    prActivity: isValidScore(input.prActivity) ? input.prActivity : null,
    security: isValidScore(input.security) ? input.security : null,
    maintenance: isValidScore(input.maintenance) ? input.maintenance : null,
  };

  const availableDimensions = Object.values(dimensions)
    .filter((score) => score !== null).length;

  if (availableDimensions === 0) {
    return {
      overallScore: null,
      status: 'insufficient_data',
      dimensions,
      availableDimensions,
      totalDimensions: 4,
    };
  }

  if (availableDimensions !== 4) {
    return {
      overallScore: null,
      status: 'partial',
      dimensions,
      availableDimensions,
      totalDimensions: 4,
    };
  }

  const weightedScore =
    dimensions.codeQuality! * weights.codeQuality +
    dimensions.prActivity! * weights.prActivity +
    dimensions.security! * weights.security +
    dimensions.maintenance! * weights.maintenance;

  return {
    overallScore: Math.round(weightedScore / 100),
    status: 'complete',
    dimensions,
    availableDimensions,
    totalDimensions: 4,
  };
};