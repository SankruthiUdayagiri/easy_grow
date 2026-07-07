'use client';

import React, { useState, useRef } from 'react';
import { Upload, X, FileText, Download } from 'lucide-react';

interface UploadBoxProps {
  file: File | null;
  onFileSelect: (file: File) => void;
  onRemoveFile: () => void;
  onUpload: () => void;
  loading: boolean;
  onDownloadTemplate: () => void;
  onCancel: () => void;
}

export default function UploadBox({
  file,
  onFileSelect,
  onRemoveFile,
  onUpload,
  loading,
  onDownloadTemplate,
  onCancel
}: UploadBoxProps) {
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.name.endsWith('.csv')) {
        onFileSelect(droppedFile);
      } else {
        alert('Invalid file format. Please upload a valid CSV file.');
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onFileSelect(e.target.files[0]);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="flex flex-col gap-6">
      <div 
        className={`drag-drop-zone ${dragActive ? 'drag-active' : ''}`}
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <input 
          type="file" 
          ref={fileInputRef} 
          style={{ display: 'none' }} 
          accept=".csv"
          onChange={handleFileChange}
        />
        <div className="upload-icon-wrapper">
          <Upload size={24} />
        </div>
        <div className="drag-drop-title">Drop your CSV file here</div>
        <div className="drag-drop-subtitle">or click to browse files from your computer</div>
        <button className="btn btn-secondary" type="button">Select CSV File</button>
        
        <div className="required-headers-hint">
          Supported file size: .csv (max 5MB). The AI engine automatically maps whatever columns exist in the file.
        </div>
      </div>

      {file && (
        <div className="selected-file-panel animate-fade-in">
          <div className="file-info-group">
            <FileText className="file-icon" size={24} />
            <div className="file-details">
              <span className="file-name">{file.name}</span>
              <span className="file-size">{formatFileSize(file.size)}</span>
            </div>
          </div>
          <button className="modal-close-btn" onClick={onRemoveFile} title="Remove file" type="button">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Buttons */}
      <div className="modal-footer" style={{ padding: '16px 0 0 0', borderTop: '1px solid var(--border-color)' }}>
        <button className="btn btn-secondary" onClick={onDownloadTemplate} type="button">
          <Download size={16} />
          Download Template
        </button>

        <div className="modal-footer-actions">
          <button className="btn btn-secondary" onClick={onCancel} type="button">Cancel</button>
          <button 
            className="btn btn-primary" 
            onClick={onUpload}
            disabled={!file || loading}
            type="button"
          >
            {loading ? 'Parsing File...' : 'Upload & Preview'}
          </button>
        </div>
      </div>
    </div>
  );
}
