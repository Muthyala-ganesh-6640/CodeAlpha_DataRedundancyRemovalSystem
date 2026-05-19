/**
 * Deduplication Service
 * Handles SHA-256 hashing, Levenshtein distance, and fuzzy matching
 * to detect exact duplicates, near-duplicates, and false positives.
 */
const crypto = require('crypto');

// Levenshtein distance threshold for near-duplicate detection (0-1 scale)
const NEAR_DUPLICATE_THRESHOLD = 0.85;
// Threshold below which we classify as false positive
const FALSE_POSITIVE_THRESHOLD = 0.65;

/**
 * Normalize a value to a consistent string for hashing
 */
const normalizeValue = (value) => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') {
    // Sort keys for consistent hashing regardless of key order
    return JSON.stringify(value, Object.keys(value).sort());
  }
  return String(value).toLowerCase().trim().replace(/\s+/g, ' ');
};

/**
 * Generate SHA-256 hash of normalized data
 * @param {*} data - Any data type
 * @returns {string} hex hash
 */
const generateHash = (data) => {
  const normalized = normalizeValue(data);
  return crypto.createHash('sha256').update(normalized).digest('hex');
};

/**
 * Compute Levenshtein distance between two strings
 * @param {string} a
 * @param {string} b
 * @returns {number} edit distance
 */
const levenshteinDistance = (a, b) => {
  const m = a.length;
  const n = b.length;

  // Create DP matrix
  const dp = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
  }

  return dp[m][n];
};

/**
 * Compute similarity score (0-1) between two strings using Levenshtein
 * @param {string} a
 * @param {string} b
 * @returns {number} similarity score (1 = identical)
 */
const stringSimilarity = (a, b) => {
  const strA = normalizeValue(a);
  const strB = normalizeValue(b);

  if (strA === strB) return 1;
  if (!strA || !strB) return 0;

  const maxLen = Math.max(strA.length, strB.length);
  if (maxLen === 0) return 1;

  const distance = levenshteinDistance(strA, strB);
  return 1 - distance / maxLen;
};

/**
 * Compute overall similarity between two data objects
 * Compares all string fields and averages the scores
 * @param {*} dataA
 * @param {*} dataB
 * @returns {number} similarity score (0-1)
 */
const computeObjectSimilarity = (dataA, dataB) => {
  // For primitives
  if (typeof dataA !== 'object' || typeof dataB !== 'object') {
    return stringSimilarity(String(dataA), String(dataB));
  }

  const keysA = Object.keys(dataA || {});
  const keysB = Object.keys(dataB || {});
  const allKeys = [...new Set([...keysA, ...keysB])];

  if (allKeys.length === 0) return 1;

  let totalScore = 0;
  let count = 0;

  for (const key of allKeys) {
    const valA = dataA[key];
    const valB = dataB[key];

    if (valA === undefined || valB === undefined) {
      totalScore += 0;
    } else {
      totalScore += stringSimilarity(String(valA), String(valB));
    }
    count++;
  }

  return count > 0 ? totalScore / count : 0;
};

/**
 * Classify a record against existing records
 * @param {*} incomingData - The new data to check
 * @param {string} incomingHash - SHA-256 hash of incoming data
 * @param {Array} existingRecords - Array of existing Record documents
 * @returns {{ status: string, duplicateOf: ObjectId|null, similarityScore: number|null }}
 */
const classifyRecord = (incomingData, incomingHash, existingRecords) => {
  // 1. Exact match via hash
  const exactMatch = existingRecords.find(
    (r) => r.hash === incomingHash && r.status !== 'duplicate'
  );
  if (exactMatch) {
    return {
      status: 'duplicate',
      duplicateOf: exactMatch._id,
      similarityScore: 1.0,
    };
  }

  // 2. Near-duplicate via string similarity
  let highestScore = 0;
  let closestRecord = null;

  for (const record of existingRecords) {
    if (record.status === 'duplicate') continue; // Skip already-duplicate records
    const score = computeObjectSimilarity(incomingData, record.data);
    if (score > highestScore) {
      highestScore = score;
      closestRecord = record;
    }
  }

  if (highestScore >= NEAR_DUPLICATE_THRESHOLD) {
    return {
      status: 'duplicate',
      duplicateOf: closestRecord._id,
      similarityScore: highestScore,
    };
  }

  if (highestScore >= FALSE_POSITIVE_THRESHOLD) {
    return {
      status: 'false_positive',
      duplicateOf: closestRecord._id,
      similarityScore: highestScore,
    };
  }

  // 3. Unique record
  return {
    status: 'unique',
    duplicateOf: null,
    similarityScore: highestScore > 0 ? highestScore : null,
  };
};

/**
 * Validate a single data record
 * @param {*} data
 * @returns {{ valid: boolean, errors: string[] }}
 */
const validateRecord = (data) => {
  const errors = [];

  if (data === null || data === undefined) {
    errors.push('Record data cannot be null or undefined');
    return { valid: false, errors };
  }

  if (typeof data === 'object' && !Array.isArray(data)) {
    const keys = Object.keys(data);

    if (keys.length === 0) {
      errors.push('Record cannot be an empty object');
    }

    for (const key of keys) {
      const val = data[key];
      // Check for empty string values
      if (typeof val === 'string' && val.trim() === '') {
        errors.push(`Field '${key}' cannot be empty`);
      }
      // Basic email format check
      if (key.toLowerCase().includes('email') && typeof val === 'string') {
        if (!/^\S+@\S+\.\S+$/.test(val)) {
          errors.push(`Field '${key}' has invalid email format`);
        }
      }
    }
  } else if (typeof data === 'string' && data.trim() === '') {
    errors.push('Record cannot be an empty string');
  }

  return { valid: errors.length === 0, errors };
};

module.exports = {
  generateHash,
  classifyRecord,
  validateRecord,
  stringSimilarity,
  computeObjectSimilarity,
  levenshteinDistance,
  NEAR_DUPLICATE_THRESHOLD,
  FALSE_POSITIVE_THRESHOLD,
};
