import React from 'react';
import { Shield } from 'lucide-react';

export default function LoadingSpinner({ fullScreen = false, size = 'md' }) {
  const sizes = { sm: 'w-4 h-4', md: 'w-8 h-8', lg: 'w-12 h-12' };

  if (fullScreen) {
    return (
      <div className="fixed inset-0 bg-slate-950 flex flex-col items-center justify-center z-50">
        <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center mb-4 animate-pulse">
          <Shield className="w-6 h-6 text-white" />
        </div>
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-slate-400 text-sm mt-3">Loading DataGuard...</p>
      </div>
    );
  }

  return (
    <div className={`border-2 border-blue-600 border-t-transparent rounded-full animate-spin ${sizes[size]}`} />
  );
}
