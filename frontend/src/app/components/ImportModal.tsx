'use client';

import React, { useState } from 'react';
import { X, Play, AlertTriangle, Database } from 'lucide-react';
import UploadBox from './UploadBox';
import PreviewTable from './PreviewTable';
import ResultTable from './ResultTable';
import Loader from './Loader';
import { uploadCSV, importLeads } from '../../services/api';

interface ImportModalProps {
  onClose: () => void;
  onImportComplete: () => void;
}

export default function ImportModal({ onClose, onImportComplete }: ImportModalProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [file, setFile] = useState<File | null>(null);
  
  // CSV Preview State
  const [previewData, setPreviewData] = useState<{
    fileName: string;
    fileSize: number;
    headers: string[];
    previewRows: any[];
    totalRows: number;
  } | null>(null);

  // AI Configuration State
  const [aiConfig, setAiConfig] = useState({
    provider: 'gemini' as 'gemini' | 'openai',
    apiKey: '',
    model: '',
    batchSize: 15,
  });

  // Processing Progress State
  const [status, setStatus] = useState<'idle' | 'loading' | 'importing' | 'completed' | 'error'>('idle');
  const [progress, setProgress] = useState({
    currentBatch: 0,
    totalBatches: 0,
    percent: 0,
    processedRecords: 0,
    totalRecords: 0,
  });
  const [errorMessage, setErrorMessage] = useState('');

  // Final Results State
  const [results, setResults] = useState<{
    totalImported: number;
    totalSkipped: number;
    extracted: any[];
    skipped: any[];
  } | null>(null);

  // Download Sample CRM Template
  const handleDownloadTemplate = () => {
    const headers = [
      'created_at', 'name', 'email', 'country_code', 'mobile_without_country_code',
      'company', 'city', 'state', 'country', 'lead_owner', 'crm_status',
      'crm_note', 'data_source', 'possession_time', 'description'
    ];
    const row1 = [
      '2026-05-13 14:20:48', 'John Doe', 'john.doe@example.com', '+91', '9876543210',
      'GrowEasy', 'Mumbai', 'Maharashtra', 'India', 'test@gmail.com', 'GOOD_LEAD_FOLLOW_UP',
      'Client is asking to reschedule demo', 'leads_on_demand', '', 'Looking for commercial flats'
    ];

    const csvContent = [headers.join(','), row1.join(',')].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "GrowEasy_CRM_Leads_Template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Step 1 -> 2: Upload CSV and get Preview
  const handleUploadCSV = async () => {
    if (!file) return;

    setStatus('loading');
    setErrorMessage('');
    
    try {
      const data = await uploadCSV(file);
      setPreviewData(data);
      setStep(2);
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || 'An error occurred during file parsing');
    } finally {
      setStatus('idle');
    }
  };

  // Step 3 -> 4: Confirm Import and execute AI batch processing (Streaming progress)
  const handleConfirmImport = async () => {
    if (!previewData) return;

    setStep(4);
    setStatus('importing');
    setErrorMessage('');
    
    const selectedModel = aiConfig.model || (aiConfig.provider === 'gemini' ? 'gemini-1.5-flash' : 'gpt-4o-mini');

    await importLeads(
      previewData.previewRows,
      {
        provider: aiConfig.provider,
        apiKey: aiConfig.apiKey,
        model: selectedModel,
        batchSize: aiConfig.batchSize
      },
      // onProgress callback
      (progressData) => {
        setProgress(progressData);
      },
      // onCompleted callback
      (completedData) => {
        setResults(completedData);
        setStatus('completed');
        onImportComplete(); // Trigger dashboard refresh
      },
      // onError callback
      (errorMsg) => {
        setStatus('error');
        setErrorMessage(errorMsg);
      }
    );
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content animate-slide-up">
        {/* Header */}
        <div className="modal-header">
          <div className="modal-header-text">
            <h2>Import Leads via CSV</h2>
            <p>Convert and map any custom CSV spreadsheet into GrowEasy CRM records using AI</p>
          </div>
          <button className="modal-close-btn" onClick={onClose} disabled={status === 'importing'} type="button">
            <X size={20} />
          </button>
        </div>

        {/* Stepper Steps */}
        <div className="stepper-container">
          <div className={`step-indicator ${step === 1 ? 'active' : step > 1 ? 'completed' : ''}`}>
            <div className="step-number">{step > 1 ? '✓' : '1'}</div>
            <div className="step-label">Upload CSV</div>
          </div>
          <div className={`step-indicator ${step === 2 ? 'active' : step > 2 ? 'completed' : ''}`}>
            <div className="step-number">{step > 2 ? '✓' : '2'}</div>
            <div className="step-label">Raw Preview</div>
          </div>
          <div className={`step-indicator ${step === 3 ? 'active' : step > 3 ? 'completed' : ''}`}>
            <div className="step-number">{step > 3 ? '✓' : '3'}</div>
            <div className="step-label">AI Configuration</div>
          </div>
          <div className={`step-indicator ${step === 4 ? 'active' : step > 4 ? 'completed' : ''}`}>
            <div className="step-number">{status === 'completed' ? '✓' : '4'}</div>
            <div className="step-label">Results</div>
          </div>
        </div>

        {/* Body content based on Wizard Steps */}
        <div className="modal-body">
          {errorMessage && (
            <div className="selected-file-panel animate-fade-in" style={{ backgroundColor: 'rgba(239, 68, 68, 0.05)', borderColor: 'rgba(239, 68, 68, 0.15)', color: 'var(--text-status-bad)', marginBottom: '24px' }}>
              <div className="file-info-group">
                <AlertTriangle size={20} />
                <div className="file-details">
                  <span className="file-name">Error Occurred</span>
                  <span className="file-size">{errorMessage}</span>
                </div>
              </div>
            </div>
          )}

          {/* STEP 1: UPLOAD BOX */}
          {step === 1 && (
            <UploadBox
              file={file}
              onFileSelect={setFile}
              onRemoveFile={() => setFile(null)}
              onUpload={handleUploadCSV}
              loading={status === 'loading'}
              onDownloadTemplate={handleDownloadTemplate}
              onCancel={onClose}
            />
          )}

          {/* STEP 2: PREVIEW TABLE */}
          {step === 2 && previewData && (
            <PreviewTable
              headers={previewData.headers}
              rows={previewData.previewRows}
              onConfirm={() => setStep(3)}
              onBack={() => setStep(1)}
              totalRows={previewData.totalRows}
            />
          )}

          {/* STEP 3: CONFIGURATION SETUP */}
          {step === 3 && (
            <div className="animate-fade-in">
              <div className="settings-section-title">Configure AI Ingestion Settings</div>
              
              <div className="settings-grid">
                <div className="form-group">
                  <label>Select AI Model Provider</label>
                  <select 
                    className="form-input" 
                    value={aiConfig.provider}
                    onChange={(e) => setAiConfig({ ...aiConfig, provider: e.target.value as 'gemini' | 'openai', model: '' })}
                  >
                    <option value="gemini">Google Gemini AI</option>
                    <option value="openai">OpenAI GPT</option>
                  </select>
                  <p className="help-text">Choose the engine responsible for reading headers, standardizing formats, and mapping CRM status values.</p>
                </div>

                <div className="form-group">
                  <label>Model Name (Optional)</label>
                  <select 
                    className="form-input"
                    value={aiConfig.model}
                    onChange={(e) => setAiConfig({ ...aiConfig, model: e.target.value })}
                  >
                    {aiConfig.provider === 'gemini' ? (
                      <>
                        <option value="">(Default) gemini-1.5-flash</option>
                        <option value="gemini-1.5-pro">gemini-1.5-pro (High intelligence)</option>
                        <option value="gemini-2.5-flash">gemini-2.5-flash (Fastest)</option>
                      </>
                    ) : (
                      <>
                        <option value="">(Default) gpt-4o-mini</option>
                        <option value="gpt-4o">gpt-4o (High precision)</option>
                        <option value="gpt-3.5-turbo">gpt-3.5-turbo (Standard)</option>
                      </>
                    )}
                  </select>
                  <p className="help-text">Specific model variant to handle text analysis.</p>
                </div>

                <div className="form-group" style={{ gridColumn: 'span 2' }}>
                  <label>API Key Override (Optional)</label>
                  <input 
                    type="password" 
                    className="form-input" 
                    placeholder="Enter your API Key..." 
                    value={aiConfig.apiKey}
                    onChange={(e) => setAiConfig({ ...aiConfig, apiKey: e.target.value })}
                  />
                  <p className="help-text">
                    Leave blank to use the backend server config file (`.env` variables). Otherwise, paste your key directly here to run this session.
                  </p>
                </div>

                <div className="form-group">
                  <label>Processing Batch Size</label>
                  <input 
                    type="number" 
                    min={1} 
                    max={50} 
                    className="form-input" 
                    value={aiConfig.batchSize}
                    onChange={(e) => setAiConfig({ ...aiConfig, batchSize: Math.max(1, Number(e.target.value)) })}
                  />
                  <p className="help-text">Size of CSV records processed in a single LLM api batch call. Recommended size: 10 - 20.</p>
                </div>

                <div className="form-group">
                  <label>Stateless fallback mode</label>
                  <div className="form-input" style={{ backgroundColor: 'var(--bg-canvas)', border: 'none', paddingLeft: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Database size={16} className="file-icon" />
                    <span style={{ fontSize: '13px' }}>
                      {!aiConfig.apiKey ? 'Using Heuristic engine (Mock fallback)' : 'Using AI LLM batching'}
                    </span>
                  </div>
                  <p className="help-text">Runs mapping offline using regex rules if API keys are missing.</p>
                </div>
              </div>

              {/* Buttons */}
              <div className="modal-footer" style={{ padding: '16px 0 0 0', borderTop: '1px solid var(--border-color)' }}>
                <button className="btn btn-secondary" onClick={() => setStep(2)} type="button">Back</button>
                <button className="btn btn-primary" onClick={handleConfirmImport} type="button">
                  <Play size={16} />
                  Confirm Import
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: PROCESSING & RESULTS VIEW */}
          {step === 4 && (
            <div className="animate-fade-in">
              {status === 'importing' && (
                <Loader
                  percent={progress.percent}
                  currentBatch={progress.currentBatch}
                  totalBatches={progress.totalBatches}
                  processedRecords={progress.processedRecords}
                  totalRecords={progress.totalRecords}
                />
              )}

              {status === 'completed' && results && (
                <ResultTable
                  results={results}
                  totalRecords={progress.totalRecords}
                  onClose={onClose}
                />
              )}

              {status === 'error' && (
                <div style={{ textAlign: 'center', padding: '40px 0' }}>
                  <AlertTriangle size={48} style={{ color: 'var(--text-status-bad)', marginBottom: '16px' }} />
                  <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '8px' }}>Batch Ingestion Failed</h3>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: '24px', maxWidth: '400px', margin: '0 auto' }}>
                    {errorMessage || 'The AI batch import pipeline encountered an error.'}
                  </p>
                  <button className="btn btn-primary" onClick={() => setStep(3)} type="button">
                    Adjust Settings & Retry
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
