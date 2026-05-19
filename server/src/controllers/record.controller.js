/**
 * Record Controller
 * CRUD operations for records, bulk delete duplicates, export
 */
const mongoose = require('mongoose');
const Record = require('../models/Record.model');
const AuditLog = require('../models/AuditLog.model');

/**
 * @route   GET /api/records
 * @desc    Get all records with filtering, search, and pagination
 * @access  Private
 */
const getRecords = async (req, res) => {
  try {
    const {
      status,
      search,
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      source,
    } = req.query;

    const query = {
      uploadedBy: req.user.id,
      isDeleted: false,
    };

    // Filter by status
    if (status && ['unique', 'duplicate', 'false_positive'].includes(status)) {
      query.status = status;
    }

    // Filter by source
    if (source && ['manual', 'csv', 'json', 'text'].includes(source)) {
      query.source = source;
    }

    // Search in data fields
    if (search && search.trim()) {
      query.$or = [
        { 'data.name': { $regex: search, $options: 'i' } },
        { 'data.email': { $regex: search, $options: 'i' } },
        { 'data.text': { $regex: search, $options: 'i' } },
        { 'data.id': { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const sortObj = { [sortBy]: sortOrder === 'asc' ? 1 : -1 };

    const [records, total] = await Promise.all([
      Record.find(query)
        .sort(sortObj)
        .skip(skip)
        .limit(limitNum)
        .populate('duplicateOf', 'data hash')
        .lean(),
      Record.countDocuments(query),
    ]);

    res.json({
      success: true,
      records,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    console.error('Get records error:', error);
    res.status(500).json({ success: false, message: 'Error fetching records.' });
  }
};

/**
 * @route   GET /api/records/:id
 * @desc    Get a single record by ID
 * @access  Private
 */
const getRecord = async (req, res) => {
  try {
    const record = await Record.findOne({
      _id: req.params.id,
      uploadedBy: req.user.id,
      isDeleted: false,
    }).populate('duplicateOf', 'data hash createdAt');

    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found.' });
    }

    res.json({ success: true, record });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching record.' });
  }
};

/**
 * @route   DELETE /api/duplicates
 * @desc    Remove all duplicate records for the current user
 * @access  Private
 */
const deleteDuplicates = async (req, res) => {
  try {
    const result = await Record.updateMany(
      { uploadedBy: req.user.id, status: 'duplicate', isDeleted: false },
      { isDeleted: true }
    );

    await AuditLog.create({
      action: 'BULK_DELETE',
      user: req.user.id,
      details: { deletedCount: result.modifiedCount, type: 'duplicates' },
      ipAddress: req.ip,
    });

    res.json({
      success: true,
      message: `${result.modifiedCount} duplicate records removed.`,
      deletedCount: result.modifiedCount,
    });
  } catch (error) {
    console.error('Delete duplicates error:', error);
    res.status(500).json({ success: false, message: 'Error removing duplicates.' });
  }
};

/**
 * @route   DELETE /api/records/:id
 * @desc    Soft-delete a single record
 * @access  Private
 */
const deleteRecord = async (req, res) => {
  try {
    const record = await Record.findOneAndUpdate(
      { _id: req.params.id, uploadedBy: req.user.id, isDeleted: false },
      { isDeleted: true },
      { new: true }
    );

    if (!record) {
      return res.status(404).json({ success: false, message: 'Record not found.' });
    }

    await AuditLog.create({
      action: 'RECORD_DELETED',
      user: req.user.id,
      details: { recordId: record._id },
      ipAddress: req.ip,
    });

    res.json({ success: true, message: 'Record deleted successfully.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error deleting record.' });
  }
};

/**
 * @route   GET /api/records/export
 * @desc    Export records as CSV
 * @access  Private
 */
const exportRecords = async (req, res) => {
  try {
    const { status } = req.query;
    const query = { uploadedBy: req.user.id, isDeleted: false };
    if (status) query.status = status;

    const records = await Record.find(query).lean();

    if (records.length === 0) {
      return res.status(404).json({ success: false, message: 'No records to export.' });
    }

    // Build CSV manually for flexibility
    const flatRecords = records.map((r) => ({
      id: r._id.toString(),
      status: r.status,
      source: r.source,
      hash: r.hash,
      similarityScore: r.similarityScore ?? '',
      uploadBatch: r.uploadBatch ?? '',
      createdAt: r.createdAt.toISOString(),
      ...flattenObject(r.data),
    }));

    const headers = [...new Set(flatRecords.flatMap(Object.keys))];
    const csvRows = [
      headers.join(','),
      ...flatRecords.map((row) =>
        headers.map((h) => `"${String(row[h] ?? '').replace(/"/g, '""')}"`).join(',')
      ),
    ];

    await AuditLog.create({
      action: 'EXPORT',
      user: req.user.id,
      details: { count: records.length, status },
      ipAddress: req.ip,
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="records-export.csv"');
    res.send(csvRows.join('\n'));
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ success: false, message: 'Export failed.' });
  }
};

/**
 * @route   GET /api/audit-logs
 * @desc    Get audit logs for current user
 * @access  Private
 */
const getAuditLogs = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, parseInt(limit));
    const skip = (pageNum - 1) * limitNum;

    const [logs, total] = await Promise.all([
      AuditLog.find({ user: req.user.id })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      AuditLog.countDocuments({ user: req.user.id }),
    ]);

    res.json({
      success: true,
      logs,
      pagination: { total, page: pageNum, limit: limitNum, pages: Math.ceil(total / limitNum) },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching audit logs.' });
  }
};

// Helper: flatten nested object for CSV export
const flattenObject = (obj, prefix = '') => {
  if (!obj || typeof obj !== 'object') return { value: obj };
  return Object.keys(obj).reduce((acc, key) => {
    const newKey = prefix ? `${prefix}_${key}` : key;
    if (typeof obj[key] === 'object' && obj[key] !== null) {
      Object.assign(acc, flattenObject(obj[key], newKey));
    } else {
      acc[newKey] = obj[key];
    }
    return acc;
  }, {});
};

module.exports = { getRecords, getRecord, deleteDuplicates, deleteRecord, exportRecords, getAuditLogs };
