'use client';

import React, { useState } from 'react';

interface CRMRecord {
  created_at: string;
  name: string;
  email: string;
  country_code: string;
  mobile_without_country_code: string;
  company: string;
  city: string;
  state: string;
  country: string;
  lead_owner: string;
  crm_status: string;
  crm_note: string;
  data_source: string;
  possession_time: string;
  description: string;
}

interface SkippedRecord {
  raw_record: any;
  reason: string;
}

interface ResultTableProps {
  results: {
    totalImported: number;
    totalSkipped: number;
    extracted: CRMRecord[];
    skipped: SkippedRecord[];
  };
  totalRecords: number;
  onClose: () => void;
}

export default function ResultTable({ results, totalRecords, onClose }: ResultTableProps) {
  const [activeTab, setActiveTab] = useState<'imported' | 'skipped'>('imported');

  return (
    <div className="flex flex-col gap-6">
      {/* Metric Cards */}
      <div className="results-summary-cards">
        <div className="result-metric-card" style={{ backgroundColor: 'var(--bg-canvas)' }}>
          <div className="result-metric-value" style={{ color: 'var(--text-primary)' }}>
            {totalRecords}
          </div>
          <div className="result-metric-label">Total Processed</div>
        </div>
        
        <div className="result-metric-card success-card">
          <div className="result-metric-value">{results.totalImported}</div>
          <div className="result-metric-label">Imported Successfully</div>
        </div>

        <div className="result-metric-card skipped-card">
          <div className="result-metric-value">{results.totalSkipped}</div>
          <div className="result-metric-label">Skipped (Invalid)</div>
        </div>

        <div className="result-metric-card" style={{ backgroundColor: 'var(--bg-canvas)' }}>
          <div className="result-metric-value" style={{ color: 'var(--primary-light)' }}>
            {totalRecords > 0 ? Math.round((results.totalImported / totalRecords) * 100) : 100}%
          </div>
          <div className="result-metric-label">Ingestion Rate</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="results-tabs">
        <button 
          className={`tab-btn ${activeTab === 'imported' ? 'active' : ''}`}
          onClick={() => setActiveTab('imported')}
          type="button"
        >
          Imported Records
          <span className="tab-badge">{results.totalImported}</span>
        </button>
        <button 
          className={`tab-btn ${activeTab === 'skipped' ? 'active' : ''}`}
          onClick={() => setActiveTab('skipped')}
          type="button"
        >
          Skipped Records
          <span className="tab-badge">{results.totalSkipped}</span>
        </button>
      </div>

      {/* Tables based on tabs */}
      {activeTab === 'imported' ? (
        <div className="preview-table-container">
          <table className="preview-table">
            <thead>
              <tr>
                <th>Lead Name</th>
                <th>Email</th>
                <th>Mobile</th>
                <th>Company</th>
                <th>Status</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              {results.extracted.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '24px' }}>
                    No records were successfully imported.
                  </td>
                </tr>
              ) : (
                results.extracted.map((row, idx) => (
                  <tr key={idx}>
                    <td style={{ fontWeight: '600', color: 'var(--text-primary)' }}>{row.name}</td>
                    <td>{row.email || '—'}</td>
                    <td>{row.country_code} {row.mobile_without_country_code || '—'}</td>
                    <td>{row.company || '—'}</td>
                    <td>
                      <span className={`badge badge-${row.crm_status.toLowerCase()}`}>
                        {row.crm_status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td>
                      {row.data_source ? (
                        <span style={{ fontSize: '11px', padding: '2px 6px', backgroundColor: 'var(--bg-canvas)', borderRadius: '4px', fontWeight: '500' }}>
                          {row.data_source}
                        </span>
                      ) : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="preview-table-container">
          <table className="preview-table">
            <thead>
              <tr>
                <th style={{ width: '35%' }}>Skip Reason</th>
                <th style={{ width: '65%' }}>Original Raw Data Row</th>
              </tr>
            </thead>
            <tbody>
              {results.skipped.length === 0 ? (
                <tr>
                  <td colSpan={2} style={{ textAlign: 'center', padding: '24px' }}>
                    No records were skipped during this import.
                  </td>
                </tr>
              ) : (
                results.skipped.map((row, idx) => (
                  <tr key={idx}>
                    <td style={{ verticalAlign: 'top' }}>
                      <span className="badge badge-bad_lead" style={{ whiteSpace: 'normal', borderRadius: '4px', padding: '6px 12px' }}>
                        {row.reason}
                      </span>
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', whiteSpace: 'normal', lineBreak: 'anywhere' }}>
                      {JSON.stringify(row.raw_record)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Buttons */}
      <div className="modal-footer" style={{ padding: '16px 0 0 0', borderTop: '1px solid var(--border-color)', justifyContent: 'flex-end' }}>
        <button className="btn btn-primary" onClick={onClose} type="button">
          Finish & Close
        </button>
      </div>
    </div>
  );
}
