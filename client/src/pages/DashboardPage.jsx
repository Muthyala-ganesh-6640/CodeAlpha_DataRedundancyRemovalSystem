import React, { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import {
  Database, CheckCircle, Copy, AlertTriangle, TrendingUp, Activity,
} from 'lucide-react';
import StatCard from '../components/StatCard';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const PIE_COLORS = ['#10b981', '#ef4444', '#f59e0b'];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-800 border border-slate-700 rounded-lg p-3 text-xs">
        <p className="text-slate-300 font-medium mb-1">{label}</p>
        {payload.map((p) => (
          <p key={p.name} style={{ color: p.color }}>
            {p.name}: {p.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const res = await api.get('/analytics');
      setAnalytics(res.data.analytics);
    } catch (err) {
      toast.error('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const summary = analytics?.summary || {};
  const chartData = analytics?.chartData || [];
  const recentActivity = analytics?.recentActivity || [];

  const pieData = [
    { name: 'Unique', value: summary.unique || 0 },
    { name: 'Duplicate', value: summary.duplicate || 0 },
    { name: 'False Positive', value: summary.false_positive || 0 },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-slate-400 text-sm mt-1">
          Welcome back, <span className="text-blue-400">{user?.name}</span>. Here's your data overview.
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Records"
          value={summary.total || 0}
          icon={Database}
          color="blue"
          subtitle="All uploaded records"
        />
        <StatCard
          title="Unique Records"
          value={summary.unique || 0}
          icon={CheckCircle}
          color="emerald"
          subtitle="Stored in database"
        />
        <StatCard
          title="Duplicates Detected"
          value={summary.duplicate || 0}
          icon={Copy}
          color="red"
          subtitle="Prevented from storage"
        />
        <StatCard
          title="False Positives"
          value={summary.false_positive || 0}
          icon={AlertTriangle}
          color="amber"
          subtitle="Near-duplicate entries"
        />
      </div>

      {/* Redundancy Rate */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-slate-400 text-sm">Redundancy Rate</p>
            <p className="text-4xl font-bold text-white mt-1">{summary.redundancyRate || 0}%</p>
            <p className="text-slate-500 text-xs mt-1">
              {summary.duplicate + summary.false_positive || 0} redundant out of {summary.total || 0} total records
            </p>
          </div>
          <div className="w-16 h-16 rounded-full border-4 border-blue-600 flex items-center justify-center">
            <TrendingUp className="w-6 h-6 text-blue-400" />
          </div>
        </div>
        {/* Progress bar */}
        <div className="mt-4 bg-slate-800 rounded-full h-2">
          <div
            className="bg-gradient-to-r from-blue-600 to-blue-400 h-2 rounded-full transition-all duration-700"
            style={{ width: `${Math.min(100, summary.redundancyRate || 0)}%` }}
          />
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Bar Chart */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-5">
          <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
            <Activity className="w-4 h-4 text-blue-400" />
            Upload Activity (Last 30 Days)
          </h3>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="date"
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  tickFormatter={(v) => v.slice(5)}
                />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="unique" name="Unique" fill="#10b981" radius={[3, 3, 0, 0]} />
                <Bar dataKey="duplicate" name="Duplicate" fill="#ef4444" radius={[3, 3, 0, 0]} />
                <Bar dataKey="false_positive" name="False Positive" fill="#f59e0b" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex items-center justify-center text-slate-500 text-sm">
              No upload activity yet. Upload some data to see charts.
            </div>
          )}
        </div>

        {/* Pie Chart */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <h3 className="text-white font-semibold mb-4">Record Distribution</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="45%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Legend
                  iconType="circle"
                  iconSize={8}
                  formatter={(v) => <span style={{ color: '#94a3b8', fontSize: 12 }}>{v}</span>}
                />
                <Tooltip
                  formatter={(v, n) => [v, n]}
                  contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
                  labelStyle={{ color: '#f1f5f9' }}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex items-center justify-center text-slate-500 text-sm">
              No data yet
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <h3 className="text-white font-semibold mb-4">Recent Activity</h3>
        {recentActivity.length > 0 ? (
          <div className="space-y-2">
            {recentActivity.map((log, i) => (
              <div
                key={i}
                className="flex items-center justify-between py-2.5 border-b border-slate-800 last:border-0"
              >
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0" />
                  <div>
                    <p className="text-sm text-slate-200 font-medium">{log.action}</p>
                    <p className="text-xs text-slate-500">
                      {log.details && Object.entries(log.details)
                        .slice(0, 2)
                        .map(([k, v]) => `${k}: ${v}`)
                        .join(' · ')}
                    </p>
                  </div>
                </div>
                <span className="text-xs text-slate-500 flex-shrink-0 ml-4">
                  {new Date(log.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-slate-500 text-sm">No recent activity.</p>
        )}
      </div>
    </div>
  );
}
