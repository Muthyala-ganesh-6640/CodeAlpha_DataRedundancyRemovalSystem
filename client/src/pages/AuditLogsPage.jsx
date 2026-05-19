import React, { useEffect, useState } from 'react';
import { ScrollText, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import api from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';
import clsx from 'clsx';

const ACTION_COLORS = {
  UPLOAD: 'text-blue-400 bg-blue-900/30',
  VALIDATE: 'text-purple-400 bg-purple-900/30',
  DUPLICATE_REMOVED: 'text-red-400 bg-red-900/30',
  BULK_DELETE: 'text-red-400 bg-red-900/30',
  RECORD_DELETED: 'text-orange-400 bg-orange-900/30',
  LOGIN: 'text-emerald-400 bg-emerald-900/30',
  REGISTER: 'text-emerald-400 bg-emerald-900/30',
  EXPORT: 'text-amber-400 bg-amber-900/30',
};

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetchLogs();
  }, [page]);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/audit-logs?page=${page}&limit=20`);
      setLogs(res.data.logs);
      setPagination(res.data.pagination);
    } catch (err) {
      toast.error('Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  };

  const formatDetails = (details) => {
    if (!details || Object.keys(details).length === 0) return null;
    return Object.entries(details)
      .slice(0, 4)
      .map(([k, v]) => `${k}: ${v}`)
      .join(' · ');
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Audit Logs</h1>
          <p className="text-slate-400 text-sm mt-1">
            Complete history of all system actions
          </p>
        </div>
        <button onClick={fetchLogs} className="btn-secondary flex items-center gap-2 text-sm">
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-48">
            <LoadingSpinner size="md" />
          </div>
        ) : logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-48 text-slate-500">
            <ScrollText className="w-8 h-8 mb-2 opacity-50" />
            <p className="text-sm">No audit logs yet</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800">
            {logs.map((log) => (
              <div
                key={log._id}
                className="flex items-start gap-4 px-5 py-4 hover:bg-slate-800/30 transition-colors"
              >
                {/* Action badge */}
                <span
                  className={clsx(
                    'text-xs font-medium px-2.5 py-1 rounded-md flex-shrink-0 mt-0.5',
                    ACTION_COLORS[log.action] || 'text-slate-400 bg-slate-800'
                  )}
                >
                  {log.action}
                </span>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <p className="text-slate-300 text-sm">
                    {formatDetails(log.details) || 'No details'}
                  </p>
                  <p className="text-slate-500 text-xs mt-0.5">
                    {new Date(log.createdAt).toLocaleString()}
                    {log.ipAddress && ` · ${log.ipAddress}`}
                  </p>
                </div>

                {/* Status */}
                <span
                  className={clsx(
                    'text-xs px-2 py-0.5 rounded flex-shrink-0',
                    log.status === 'success'
                      ? 'text-emerald-400 bg-emerald-900/30'
                      : 'text-red-400 bg-red-900/30'
                  )}
                >
                  {log.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {pagination.pages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-slate-400 text-sm">
            Page {pagination.page} of {pagination.pages} · {pagination.total} logs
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
