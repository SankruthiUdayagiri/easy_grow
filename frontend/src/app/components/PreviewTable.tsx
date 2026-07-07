'use client';

import React from 'react';

interface PreviewTableProps {
  headers: string[];
  rows: any[];
  onConfirm: () => void;
  onBack: () => void;
  totalRows: number;
}

export default function PreviewTable({ headers, rows, onConfirm, onBack, totalRows }: PreviewTableProps) {
  return (
    <div className="flex flex-col gap-6">
      <div className="settings-section-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>CSV File Preview ({totalRows} Rows Loaded)</span>
        <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>No AI processing started yet</span>
      </div>

      <div className="preview-table-container">
        <table className="preview-table">
          <thead>
            <tr>
              {headers.map((header, idx) => (
                <th key={idx}>{header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIdx) => (
              <tr key={rowIdx}>
                {headers.map((header, colIdx) => (
                  <td key={colIdx}>{row[header] || ''}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Buttons */}
      <div className="modal-footer" style={{ padding: '16px 0 0 0', borderTop: '1px solid var(--border-color)' }}>
        <button className="btn btn-secondary" onClick={onBack} type="button">Back</button>
        <button className="btn btn-primary" onClick={onConfirm} type="button">
          Configure AI Ingestion
        </button>
      </div>
    </div>
  );
}
