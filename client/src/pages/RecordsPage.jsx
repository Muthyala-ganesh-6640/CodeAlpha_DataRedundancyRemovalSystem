import React, { useEffect, useState, useCallback } from 'react';
import {
  Search, Filter, Trash2, Download, RefreshCw, ChevronLeft, ChevronRight,
  AlertTriangle, Loader2,
} from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';
import clsx from 'clsx';

const STATUS_FILTERS = [
  { value: '', label: 'All Records' },
  { value: 'unique', label: 'Unique' },
  { value: 'duplicate', label: 'Duplicate' },
  { value: 'false_positive', label: 'False Positive' },
];

export default function RecordsPage() {
  const [records, setRecords] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1, limit: 20 });
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 20 });
      if (search) params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);
      const res = await api.get(`/records?${params}`);
      setRecords(res.data.records);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error('Failed to load records');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(fetchRecords, 300);
    return () => clearTimeout(timer);
  }, [fetchRecords]);

  const handleDeleteDuplicates = async () => {
    setDeleting(true);
    try {
      const res = await api.delete('/duplicates');
      toast.success(res.data.message);
      setConfirmDelete(false);
      fetchRecords();
    } catch (err) {
      toast.error('Failed to delete duplicates');
    } finally {
      setDeleting(false);
    }
  };

  const handleDeleteRecord = async (id) => {
    try {
      await api.delete(`/records/${id}`);
      toast.success('Record deleted');
      fetchRecords();
    } catch (err) {
      toast.error('Failed to delete record');
    }
  };

  const handleExport = async () => {
    try {
      const params = statusFilter ? `?status=${statusFilter}` : '';
      const res = await api.get(`/records/export${params}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'records-export.csv';
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('Export downloaded');
    } catch (err) {
      toast.error('Export failed');
    }
  };

  const formatData = (data) => {
    if (!data) return '—';
    if (typeof data === 'object') {
      return Object.entries(data)
        .filter(([, v]) => v !== null && v !== undefined && v !== '')
        .slice(0, 3)
        .map(([k, v]) => `${k}: ${v}`)
        .join(' · ');
    }
    return String(data);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Records</h1>
          <p className="text-slate-400 text-sm mt-1">
            {pagination.total.toLocaleString()} total records
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={fetchRecords} className="btn-secondary flex items-center gap-2 text-sm">
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
          <button onClick={handleExport} className="btn-secondary flex items-center gap-2 text-sm">
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            onClick={() => setConfirmDelete(true)}
            className="btn-danger flex items-center gap-2 text-sm"
          >
            <Trash2 className="w-4 h-4" />
            Remove Duplicates
          </button>
        </div>
      </div>

      {/* Confirm delete modal */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-sm w-full animate-slide-up">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-red-600/20 rounded-lg flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-red-400" />
              </div>
              <h3 className="text-white font-semibold">Remove All Duplicates?</h3>
            </div>
            <p className="text-slate-400 text-sm mb-5">
              This will permanently remove all records classified as duplicates. This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmDelete(false)}
                className="btn-secondary flex-1"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteDuplicates}
                disabled={deleting}
                className="btn-danger flex-1 flex items-center justify-center gap-2"
              >
                {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                {deleting ? 'Removing...' : 'Remove'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            className="input pl-9"
            placeholder="Search by name, email, or text..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
        <div className="flex gap-1 bg-slate-900 border border-slate-800 rounded-lg p-1">
          {STATUS_FILTERS.map(({ value, label }) => (
            <button
              key={value}
              onClick={() => { setStatusFilter(value); setPage(1); }}
              className={clsx(
                'px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap',
                statusFilter === value
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-white'
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <LoadingSpinner size="md" />
          </div>
        ) : records.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-slate-500">
            <Filter className="w-8 h-8 mb-2 opacity-50" />
            <p className="text-sm">No records found</p>
            {(search || statusFilter) && (
              <button
                onClick={() => { setSearch(''); setStatusFilter(''); }}
                className="text-blue-400 text-xs mt-2 hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="text-left px-5 py-3 text-slate-400 font-medium">Status</th>
                  <th className="text-left px-5 py-3 text-slate-400 font-medium">Data</th>
                  <th className="text-left px-5 py-3 text-slate-400 font-medium">Source</th>
                  <th className="text-left px-5 py-3 text-slate-400 font-medium">Similarity</th>
                  <th className="text-left px-5 py-3 text-slate-400 font-medium">Hash</th>
                  <th className="text-left px-5 py-3 text-slate-400 font-medium">Date</th>
                  <th className="text-left px-5 py-3 text-slate-400 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {records.map((rec) => (
                  <tr
                    key={rec._id}
                    className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="px-5 py-3">
                      <StatusBadge status={rec.status} />
                    </td>
                    <td className="px-5 py-3 text-slate-300 max-w-xs">
                      <span className="truncate block">{formatData(rec.data)}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded">
                        {rec.source}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-400 text-xs">
                      {rec.similarityScore != null
                        ? `${(rec.similarityScore * 100).toFixed(0)}%`
                        : '—'}
                    </td>
                    <td className="px-5 py-3 text-slate-500 text-xs font-mono">
                      {rec.hash?.slice(0, 12)}...
                    </td>
                    <td className="px-5 py-3 text-slate-500 text-xs">
                      {new Date(rec.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3">
                      <button
                        onClick={() => handleDeleteRecord(rec._id)}
                        className="text-slate-600 hover:text-red-400 transition-colors"
                        title="Delete record"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-slate-400 text-sm">
            Page {pagination.page} of {pagination.pages} · {pagination.total} records
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="btn-secondary p-2 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-slate-300 text-sm px-2">{page}</span>
            <button
              onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
              disabled={page === pagination.pages}
              className="btn-secondary p-2 disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
