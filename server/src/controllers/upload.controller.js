/**
 * Upload Controller
 * Handles data ingestion from text, CSV, and JSON sources,
 * runs the deduplication engine, and stores results.
 */
const { v4: uuidv4 } = require('uuid');
const csv = require('csv-parser');
const fs = require('fs');
const Record = require('../models/Record.model');
const AuditLog = require('../models/AuditLog.model');
const {
  generateHash,
  classifyRecord,
  validateRecord,
} = require('../services/deduplication.service');

/**
 * Process an array of raw data items through the deduplication pipeline
 * @param {Array} items - Raw data items
 * @param {string} source - 'manual' | 'csv' | 'json' | 'text'
 * @param {string} userId - Authenticated user ID
 * @param {string} batchId - Upload batch identifier
 * @returns {Object} Processing summary
 */
const processItems = async (items, source, userId, batchId) => {
  const summary = {
    total: items.length,
    unique: 0,
    duplicate: 0,
    false_positive: 0,
    invalid: 0,
    records: [],
  };

  // Fetch existing records for this user (only unique/false_positive ones for comparison)
  const existingRecords = await Record.find({
    uploadedBy: userId,
    isDeleted: false,
    status: { $in: ['unique', 'false_positive'] },
  }).lean();

  // Track hashes seen in this batch to catch intra-batch duplicates
  const batchHashes = new Map();

  for (const item of items) {
    // 1. Validate
    const { valid, errors } = validateRecord(item);
    if (!valid) {
      summary.invalid++;
      summary.records.push({
        data: item,
        status: 'invalid',
        validationErrors: errors,
        hash: null,
      });
      continue;
    }

    // 2. Generate hash
    const hash = generateHash(item);

    // 3. Check intra-batch duplicate first
    if (batchHashes.has(hash)) {
      summary.duplicate++;
      summary.records.push({
        data: item,
        status: 'duplicate',
        hash,
        duplicateOf: batchHashes.get(hash),
        similarityScore: 1.0,
        validationErrors: [],
      });
      continue;
    }

    // 4. Classify against existing DB records
    const classification = classifyRecord(item, hash, existingRecords);

    // 5. Save to database
    const record = await Record.create({
      data: item,
      hash,
      status: classification.status,
      source,
      uploadBatch: batchId,
      duplicateOf: classification.duplicateOf,
      similarityScore: classification.similarityScore,
      validationErrors: [],
      uploadedBy: userId,
    });

    // Track this batch hash → record id
    if (classification.status === 'unique') {
      batchHashes.set(hash, record._id);
      // Add to in-memory existing records so subsequent items in this batch can compare
      existingRecords.push({ _id: record._id, hash, data: item, status: 'unique' });
    }

    summary[classification.status]++;
    summary.records.push({
      id: record._id,
      data: item,
      status: classification.status,
      hash,
      duplicateOf: classification.duplicateOf,
      similarityScore: classification.similarityScore,
      validationErrors: [],
    });
  }

  return summary;
};

/**
 * @route   POST /api/upload
 * @desc    Upload data records (JSON body, CSV file, or text)
 * @access  Private
 */
const uploadData = async (req, res) => {
  try {
    const batchId = uuidv4();
    const userId = req.user.id;
    let items = [];
    let source = 'manual';

    // ── Handle file upload (CSV or JSON file) ──────────────────────────────
    if (req.file) {
      const filePath = req.file.path;
      const mimetype = req.file.mimetype;

      if (mimetype === 'text/csv' || req.file.originalname.endsWith('.csv')) {
        source = 'csv';
        // Parse CSV
        await new Promise((resolve, reject) => {
          fs.createReadStream(filePath)
            .pipe(csv())
            .on('data', (row) => items.push(row))
            .on('end', resolve)
            .on('error', reject);
        });
      } else if (
        mimetype === 'application/json' ||
        req.file.originalname.endsWith('.json')
      ) {
        source = 'json';
        const content = fs.readFileSync(filePath, 'utf-8');
        const parsed = JSON.parse(content);
        items = Array.isArray(parsed) ? parsed : [parsed];
      } else {
        source = 'text';
        const content = fs.readFileSync(filePath, 'utf-8');
        // Split text file by lines
        items = content
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line) => ({ text: line }));
      }

      // Clean up temp file
      fs.unlinkSync(filePath);
    } else if (req.body.records) {
      // ── Handle JSON body ────────────────────────────────────────────────
      source = 'json';
      const records = req.body.records;
      items = Array.isArray(records) ? records : [records];
    } else if (req.body.text) {
      // ── Handle plain text ───────────────────────────────────────────────
      source = 'text';
      items = req.body.text
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => ({ text: line }));
    } else {
      return res.status(400).json({
        success: false,
        message: 'No data provided. Send records (JSON array), text, or upload a file.',
      });
    }

    if (items.length === 0) {
      return res.status(400).json({ success: false, message: 'No valid records found in upload.' });
    }

    if (items.length > 5000) {
      return res.status(400).json({ success: false, message: 'Maximum 5000 records per upload.' });
    }

    // Run deduplication pipeline
    const summary = await processItems(items, source, userId, batchId);

    // Audit log
    await AuditLog.create({
      action: 'UPLOAD',
      user: userId,
      details: {
        batchId,
        source,
        total: summary.total,
        unique: summary.unique,
        duplicate: summary.duplicate,
        false_positive: summary.false_positive,
        invalid: summary.invalid,
      },
      ipAddress: req.ip,
    });

    res.status(201).json({
      success: true,
      message: 'Upload processed successfully',
      batchId,
      summary: {
        total: summary.total,
        unique: summary.unique,
        duplicate: summary.duplicate,
        false_positive: summary.false_positive,
        invalid: summary.invalid,
      },
      records: summary.records,
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ success: false, message: 'Error processing upload: ' + error.message });
  }
};

/**
 * @route   POST /api/validate
 * @desc    Validate records without storing them
 * @access  Private
 */
const validateData = async (req, res) => {
  try {
    const { records } = req.body;
    if (!records || !Array.isArray(records)) {
      return res.status(400).json({ success: false, message: 'Provide a records array.' });
    }

    const userId = req.user.id;
    const existingRecords = await Record.find({
      uploadedBy: userId,
      isDeleted: false,
      status: { $in: ['unique', 'false_positive'] },
    }).lean();

    const results = records.map((item) => {
      const { valid, errors } = validateRecord(item);
      if (!valid) {
        return { data: item, status: 'invalid', validationErrors: errors };
      }
      const hash = generateHash(item);
      const classification = classifyRecord(item, hash, existingRecords);
      return {
        data: item,
        hash,
        status: classification.status,
        similarityScore: classification.similarityScore,
        validationErrors: [],
      };
    });

    res.json({
      success: true,
      results,
      summary: {
        total: results.length,
        unique: results.filter((r) => r.status === 'unique').length,
        duplicate: results.filter((r) => r.status === 'duplicate').length,
        false_positive: results.filter((r) => r.status === 'false_positive').length,
        invalid: results.filter((r) => r.status === 'invalid').length,
      },
    });
  } catch (error) {
    console.error('Validate error:', error);
    res.status(500).json({ success: false, message: 'Validation error: ' + error.message });
  }
};

module.exports = { uploadData, validateData };
