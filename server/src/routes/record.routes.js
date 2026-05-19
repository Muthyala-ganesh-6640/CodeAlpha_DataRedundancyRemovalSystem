/**
 * Record management routes
 */
const express = require('express');
const {
  getRecords,
  getRecord,
  deleteDuplicates,
  deleteRecord,
  exportRecords,
  getAuditLogs,
} = require('../controllers/record.controller');
const { protect } = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/records/export', protect, exportRecords);
router.get('/records', protect, getRecords);
router.get('/records/:id', protect, getRecord);
router.delete('/records/:id', protect, deleteRecord);
router.delete('/duplicates', protect, deleteDuplicates);
router.get('/audit-logs', protect, getAuditLogs);

module.exports = router;
