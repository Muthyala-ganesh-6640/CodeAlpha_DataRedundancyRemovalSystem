/**
 * Analytics Controller
 * Provides dashboard statistics and chart data
 */
const mongoose = require('mongoose');
const Record = require('../models/Record.model');
const AuditLog = require('../models/AuditLog.model');

/**
 * @route   GET /api/analytics
 * @desc    Get dashboard analytics for the current user
 * @access  Private
 */
const getAnalytics = async (req, res) => {
  try {
    // Convert string id to ObjectId for aggregation pipeline $match
    const userId = new mongoose.Types.ObjectId(req.user.id);

    // Run all aggregations in parallel
    const [statusCounts, sourceCounts, dailyUploads, recentLogs] = await Promise.all([
      // Count by status
      Record.aggregate([
        { $match: { uploadedBy: userId, isDeleted: false } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),

      // Count by source
      Record.aggregate([
        { $match: { uploadedBy: userId, isDeleted: false } },
        { $group: { _id: '$source', count: { $sum: 1 } } },
      ]),

      // Daily uploads for the last 30 days
      Record.aggregate([
        {
          $match: {
            uploadedBy: userId,
            isDeleted: false,
            createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
          },
        },
        {
          $group: {
            _id: {
              date: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
              status: '$status',
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.date': 1 } },
      ]),

      // Recent audit logs
      AuditLog.find({ user: req.user.id })
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
    ]);

    // Normalize status counts
    const statusMap = { unique: 0, duplicate: 0, false_positive: 0 };
    statusCounts.forEach(({ _id, count }) => {
      if (_id in statusMap) statusMap[_id] = count;
    });

    const total = statusMap.unique + statusMap.duplicate + statusMap.false_positive;
    const redundancyRate = total > 0 ? ((statusMap.duplicate + statusMap.false_positive) / total * 100).toFixed(1) : 0;

    // Normalize source counts
    const sourceMap = {};
    sourceCounts.forEach(({ _id, count }) => {
      sourceMap[_id || 'unknown'] = count;
    });

    // Build daily chart data
    const dailyMap = {};
    dailyUploads.forEach(({ _id, count }) => {
      if (!dailyMap[_id.date]) {
        dailyMap[_id.date] = { date: _id.date, unique: 0, duplicate: 0, false_positive: 0 };
      }
      dailyMap[_id.date][_id.status] = count;
    });
    const chartData = Object.values(dailyMap).sort((a, b) => a.date.localeCompare(b.date));

    res.json({
      success: true,
      analytics: {
        summary: {
          total,
          unique: statusMap.unique,
          duplicate: statusMap.duplicate,
          false_positive: statusMap.false_positive,
          redundancyRate: parseFloat(redundancyRate),
        },
        bySource: sourceMap,
        chartData,
        recentActivity: recentLogs.map((log) => ({
          action: log.action,
          details: log.details,
          status: log.status,
          createdAt: log.createdAt,
        })),
      },
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ success: false, message: 'Error fetching analytics.' });
  }
};

module.exports = { getAnalytics };
