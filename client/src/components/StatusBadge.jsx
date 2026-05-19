import React from 'react';
import clsx from 'clsx';

const config = {
  unique: { label: 'Unique', className: 'badge-unique' },
  duplicate: { label: 'Duplicate', className: 'badge-duplicate' },
  false_positive: { label: 'False Positive', className: 'badge-false_positive' },
  invalid: { label: 'Invalid', className: 'badge-invalid' },
};

export default function StatusBadge({ status }) {
  const { label, className } = config[status] || { label: status, className: 'badge-invalid' };
  return <span className={className}>{label}</span>;
}
