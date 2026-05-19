import React from 'react';
import clsx from 'clsx';

export default function StatCard({ title, value, icon: Icon, color, subtitle, trend }) {
  const colorMap = {
    blue: 'bg-blue-600/20 text-blue-400 border-blue-800/50',
    emerald: 'bg-emerald-600/20 text-emerald-400 border-emerald-800/50',
    red: 'bg-red-600/20 text-red-400 border-red-800/50',
    amber: 'bg-amber-600/20 text-amber-400 border-amber-800/50',
    purple: 'bg-purple-600/20 text-purple-400 border-purple-800/50',
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-slate-700 transition-colors animate-fade-in">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-slate-400 text-sm font-medium">{title}</p>
          <p className="text-3xl font-bold text-white mt-1">
            {typeof value === 'number' ? value.toLocaleString() : value}
          </p>
          {subtitle && <p className="text-slate-500 text-xs mt-1">{subtitle}</p>}
          {trend !== undefined && (
            <p className={clsx('text-xs mt-1 font-medium', trend >= 0 ? 'text-emerald-400' : 'text-red-400')}>
              {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}% from last batch
            </p>
          )}
        </div>
        <div className={clsx('w-10 h-10 rounded-lg flex items-center justify-center border', colorMap[color] || colorMap.blue)}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}
