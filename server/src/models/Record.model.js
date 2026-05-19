/**
 * Record model — stores validated unique data entries
 */
const mongoose = require('mongoose');

const recordSchema = new mongoose.Schema(
  {
    // The actual data payload (flexible schema)
    data: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    // SHA-256 hash of the normalized data for exact-match detection
    hash: {
      type: String,
      required: true,
      index: true,
    },
    // Classification result
    status: {
      type: String,
      enum: ['unique', 'duplicate', 'false_positive'],
      default: 'unique',
      index: true,
    },
    // Source of the record
    source: {
      type: String,
      enum: ['manual', 'csv', 'json', 'text'],
      default: 'manual',
    },
    // Reference to the original upload batch
    uploadBatch: {
      type: String,
      index: true,
    },
    // If duplicate, reference to the original record
    duplicateOf: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Record',
      default: null,
    },
    // Similarity score (0-1) if near-duplicate
    similarityScore: {
      type: Number,
      min: 0,
      max: 1,
      default: null,
    },
    // Validation details
    validationErrors: {
      type: [String],
      default: [],
    },
    // Owner
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    // Soft delete flag
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for fast duplicate lookup per user
recordSchema.index({ hash: 1, uploadedBy: 1 });
recordSchema.index({ status: 1, uploadedBy: 1 });
recordSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Record', recordSchema);
