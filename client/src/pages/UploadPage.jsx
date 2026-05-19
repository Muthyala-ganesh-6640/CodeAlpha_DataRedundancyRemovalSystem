import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import {
  Upload, FileText, CheckCircle, XCircle, AlertTriangle, Loader2,
  ChevronDown, ChevronUp, Plus, Trash2,
} from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import toast from 'react-hot-toast';
import clsx from 'clsx';

const TABS = ['File Upload', 'JSON Input', 'Text Input'];

export default function UploadPage() {
  const [activeTab, setActiveTab] = useState(0);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [expandedRows, setExpandedRows] = useState(new Set());

  // File upload state
  const [file, setFile] = useState(null);

  // JSON input state
  const [jsonRecords, setJsonRecords] = useState([{ name: '', email: '', id: '' }]);

  // Text input state
  const [textInput, setTextInput] = useState('');

  const onDrop = useCallback((accepted) => {
    if (accepted.length > 0) {
      setFile(accepted[0]);
      toast.success(`File selected: ${accepted[0].name}`);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/csv': ['.csv'],
      'application/json': ['.json'],
      'text/plain': ['.txt'],
    },
    maxFiles: 1,
    maxSize: 5 * 1024 * 1024,
    onDropRejected: (files) => {
      toast.error(files[0]?.errors[0]?.message || 'File rejected');
    },
  });

  const handleUpload = async () => {
    setLoading(true);
    setResult(null);
    try {
      let res;

      if (activeTab === 0) {
        // File upload
        if (!file) { toast.error('Please select a file'); setLoading(false); return; }
        const formData = new FormData();
        formData.append('file', file);
        res = await api.post('/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else if (activeTab === 1) {
        // JSON records
        const validRecords = jsonRecords.filter((r) =>
          Object.values(r).some((v) => v.trim() !== '')
        );
        if (validRecords.length === 0) { toast.error('Add at least one record'); setLoading(false); return; }
        res = await api.post('/upload', { records: validRecords });
      } else {
        // Text input
        if (!textInput.trim()) { toast.error('Enter some text'); setLoading(false); return; }
        res = await api.post('/upload', { text: textInput });
      }

      setResult(res.data);
      toast.success(`Processed ${res.data.summary.total} records`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setLoading(false);
    }
  };

  const addJsonRow = () => {
    setJsonRecords([...jsonRecords, { name: '', email: '', id: '' }]);
  };

  const removeJsonRow = (i) => {
    setJsonRecords(jsonRecords.filter((_, idx) => idx !== i));
  };

  const updateJsonRow = (i, field, value) => {
    const updated = [...jsonRecords];
    updated[i] = { ...updated[i], [field]: value };
    setJsonRecords(updated);
  };

  const toggleRow = (i) => {
    const next = new Set(expandedRows);
    next.has(i) ? next.delete(i) : next.add(i);
    setExpandedRows(next);
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Upload Data</h1>
        <p className="text-slate-400 text-sm mt-1">
          Upload records for deduplication. Supports CSV, JSON, and plain text.
        </p>
      </div>

      {/* Tab selector */}
      <div className="flex gap-1 bg-slate-900 border border-slate-800 rounded-xl p-1 w-fit">
        {TABS.map((tab, i) => (
          <button
            key={tab}
            onClick={() => { setActiveTab(i); setResult(null); }}
            className={clsx(
              'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
              activeTab === i
                ? 'bg-blue-600 text-white'
                : 'text-slate-400 hover:text-white'
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Upload area */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        {activeTab === 0 && (
          <div className="space-y-4">
            <div
              {...getRootProps()}
              className={clsx(
                'border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors',
                isDragActive
                  ? 'border-blue-500 bg-blue-500/10'
                  : 'border-slate-700 hover:border-slate-600 hover:bg-slate-800/50'
              )}
            >
              <input {...getInputProps()} />
              <Upload className="w-10 h-10 text-slate-500 mx-auto mb-3" />
              {file ? (
                <div>
                  <p className="text-white font-medium">{file.name}</p>
                  <p className="text-slate-400 text-sm mt-1">
                    {(file.size / 1024).toFixed(1)} KB · Click to change
                  </p>
                </div>
              ) : (
                <div>
                  <p className="text-slate-300 font-medium">
                    {isDragActive ? 'Drop your file here' : 'Drag & drop or click to upload'}
                  </p>
                  <p className="text-slate-500 text-sm mt-1">CSV, JSON, or TXT · Max 5MB</p>
                </div>
              )}
            </div>
            {file && (
              <button
                onClick={() => setFile(null)}
                className="text-slate-400 hover:text-red-400 text-sm flex items-center gap-1"
              >
                <XCircle className="w-4 h-4" /> Remove file
              </button>
            )}
          </div>
        )}

        {activeTab === 1 && (
          <div className="space-y-3">
            <p className="text-slate-400 text-sm">Add records manually. Each row becomes one record.</p>
            <div className="space-y-2">
              {jsonRecords.map((row, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <input
                    className="input flex-1"
                    placeholder="Name"
                    value={row.name}
                    onChange={(e) => updateJsonRow(i, 'name', e.target.value)}
                  />
                  <input
                    className="input flex-1"
                    placeholder="Email"
                    value={row.email}
                    onChange={(e) => updateJsonRow(i, 'email', e.target.value)}
                  />
                  <input
                    className="input w-28"
                    placeholder="ID"
                    value={row.id}
                    onChange={(e) => updateJsonRow(i, 'id', e.target.value)}
                  />
                  <button
                    onClick={() => removeJsonRow(i)}
                    disabled={jsonRecords.length === 1}
                    className="text-slate-500 hover:text-red-400 disabled:opacity-30"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
            <button onClick={addJsonRow} className="btn-secondary flex items-center gap-2 text-sm">
              <Plus className="w-4 h-4" /> Add Row
            </button>
          </div>
        )}

        {activeTab === 2 && (
          <div className="space-y-3">
            <p className="text-slate-400 text-sm">Enter text records, one per line.</p>
            <textarea
              className="input h-48 resize-none font-mono text-sm"
              placeholder={`John Doe\nJane Smith\nBob Johnson\n...`}
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
            />
            <p className="text-slate-500 text-xs">
              {textInput.split('\n').filter(Boolean).length} lines detected
            </p>
          </div>
        )}

        <button
          onClick={handleUpload}
          disabled={loading}
          className="btn-primary flex items-center gap-2 mt-5"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          {loading ? 'Processing...' : 'Upload & Analyze'}
        </button>
      </div>

      {/* Results */}
      {result && (
        <div className="space-y-4 animate-slide-up">
          {/* Summary cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Total', value: result.summary.total, color: 'text-blue-400' },
              { label: 'Unique', value: result.summary.unique, color: 'text-emerald-400' },
              { label: 'Duplicate', value: result.summary.duplicate, color: 'text-red-400' },
              { label: 'False Positive', value: result.summary.false_positive, color: 'text-amber-400' },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-center">
                <p className={`text-2xl font-bold ${color}`}>{value}</p>
                <p className="text-slate-400 text-xs mt-1">{label}</p>
              </div>
            ))}
          </div>

          {/* Records table */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800">
              <h3 className="text-white font-semibold">Processing Results</h3>
              <p className="text-slate-400 text-xs mt-0.5">Batch ID: {result.batchId}</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-800">
                    <th className="text-left px-5 py-3 text-slate-400 font-medium">#</th>
                    <th className="text-left px-5 py-3 text-slate-400 font-medium">Status</th>
                    <th className="text-left px-5 py-3 text-slate-400 font-medium">Data Preview</th>
                    <th className="text-left px-5 py-3 text-slate-400 font-medium">Similarity</th>
                    <th className="text-left px-5 py-3 text-slate-400 font-medium"></th>
                  </tr>
                </thead>
                <tbody>
                  {result.records.map((rec, i) => (
                    <React.Fragment key={i}>
                      <tr className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors">
                        <td className="px-5 py-3 text-slate-500">{i + 1}</td>
                        <td className="px-5 py-3">
                          <StatusBadge status={rec.status} />
                        </td>
                        <td className="px-5 py-3 text-slate-300 max-w-xs truncate">
                          {typeof rec.data === 'object'
                            ? Object.values(rec.data).filter(Boolean).slice(0, 2).join(' · ')
                            : String(rec.data)}
                        </td>
                        <td className="px-5 py-3 text-slate-400">
                          {rec.similarityScore != null
                            ? `${(rec.similarityScore * 100).toFixed(0)}%`
                            : '—'}
                        </td>
                        <td className="px-5 py-3">
                          <button
                            onClick={() => toggleRow(i)}
                            className="text-slate-500 hover:text-slate-300"
                          >
                            {expandedRows.has(i) ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                        </td>
                      </tr>
                      {expandedRows.has(i) && (
                        <tr className="bg-slate-800/20">
                          <td colSpan={5} className="px-5 py-3">
                            <pre className="text-xs text-slate-400 font-mono overflow-x-auto">
                              {JSON.stringify(rec.data, null, 2)}
                            </pre>
                            {rec.validationErrors?.length > 0 && (
                              <div className="mt-2 space-y-1">
                                {rec.validationErrors.map((e, j) => (
                                  <p key={j} className="text-red-400 text-xs flex items-center gap-1">
                                    <XCircle className="w-3 h-3" /> {e}
                                  </p>
                                ))}
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
