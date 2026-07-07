'use client';

import React from 'react';

interface LoaderProps {
  percent: number;
  currentBatch: number;
  totalBatches: number;
  processedRecords: number;
  totalRecords: number;
}

export default function Loader({ percent, currentBatch, totalBatches, processedRecords, totalRecords }: LoaderProps) {
  return (
    <div className="progress-screen animate-fade-in">
      <div className="loading-spinner-teal" style={{ width: '48px', height: '48px', borderWidth: '4px' }}></div>
      <h3 style={{ marginTop: '24px', fontWeight: '700', fontSize: '18px' }}>AI Processing Batch Leads...</h3>
      <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '8px', maxWidth: '350px' }}>
        Analyzing spreadsheets, mapping custom columns, and standardizing contact details.
      </p>

      <div className="progress-bar-container">
        <div className="progress-bar-fill" style={{ width: `${percent}%` }}></div>
      </div>

      <div className="progress-stats-row">
        <span>Batch {currentBatch} of {totalBatches} ({percent}%)</span>
        <span>Processed {processedRecords} / {totalRecords} records</span>
      </div>
    </div>
  );
}
