'use client';

import React, { useState } from 'react';
import { Search, Eye, Filter, RefreshCw, Trash2, Database, X } from 'lucide-react';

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

interface LeadsTableProps {
  leads: CRMRecord[];
  onRefresh: () => void;
  onClear: () => void;
  onSeed: () => void;
}

export default function LeadsTable({ leads, onRefresh, onClear, onSeed }: LeadsTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [selectedLead, setSelectedLead] = useState<CRMRecord | null>(null);
  const [visibleCount, setVisibleCount] = useState(15);

  // Status mapping to display strings and styling classes
  const getStatusBadgeClass = (status: string) => {
    const s = status.toLowerCase();
    if (s.includes('sale') || s.includes('done')) return 'badge-sale_done';
    if (s.includes('good') || s.includes('follow') || s.includes('warm')) return 'badge-good_lead';
    if (s.includes('bad') || s.includes('junk') || s.includes('not interest')) return 'badge-bad_lead';
    return 'badge-did_not_connect'; // Default/Did not connect
  };

  const getStatusLabel = (status: string) => {
    return status.replace(/_/g, ' ');
  };

  // Filter leads based on search term, status filter, and source filter
  const filteredLeads = leads.filter((lead) => {
    const matchesSearch = 
      lead.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lead.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      lead.mobile_without_country_code.includes(searchTerm) ||
      (lead.company && lead.company.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStatus = statusFilter === 'ALL' || lead.crm_status === statusFilter;
    const matchesSource = sourceFilter === 'ALL' || lead.data_source === sourceFilter;

    return matchesSearch && matchesStatus && matchesSource;
  });

  const loadMore = () => {
    setVisibleCount((prev) => prev + 15);
  };

  // Extract unique data sources for filter dropdown
  const uniqueSources = Array.from(new Set(leads.map((l) => l.data_source).filter(Boolean)));

  return (
    <div className="leads-container animate-fade-in">
      {/* Filter and Search Bar */}
      <div className="filter-bar">
        <div className="search-input-wrapper">
          <Search className="search-icon" size={18} />
          <input
            type="text"
            className="search-input"
            placeholder="Search leads by name, email, company..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="filter-controls">
          <select
            className="filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="GOOD_LEAD_FOLLOW_UP">Good Lead / Follow Up</option>
            <option value="DID_NOT_CONNECT">Did Not Connect</option>
            <option value="BAD_LEAD">Bad Lead</option>
            <option value="SALE_DONE">Sale Done</option>
          </select>

          <select
            className="filter-select"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
          >
            <option value="ALL">All Sources</option>
            {uniqueSources.map((source, idx) => (
              <option key={idx} value={source}>{source}</option>
            ))}
          </select>

          <button className="btn btn-secondary" onClick={onRefresh} title="Refresh list">
            <RefreshCw size={16} />
          </button>
          
          <button className="btn btn-secondary" style={{ color: 'var(--text-status-bad)', borderColor: 'rgba(239, 68, 68, 0.2)' }} onClick={onClear} title="Clear database">
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {/* Main Table view */}
      {filteredLeads.length === 0 ? (
        <div className="empty-state-container">
          <div className="upload-icon-wrapper" style={{ margin: '0 auto 16px auto', color: 'var(--text-muted)', backgroundColor: 'var(--bg-canvas)' }}>
            <Filter size={24} />
          </div>
          <div className="empty-state-title">No Leads Found</div>
          <p className="empty-state-subtitle">
            {leads.length === 0 
              ? "Your leads database is empty. Click 'Import CSV' above to upload leads, or load the sample mock dataset." 
              : "No records match your selected search or filter parameters. Try clearing your filters."}
          </p>
          {leads.length === 0 && (
            <button className="btn btn-outline" onClick={onSeed}>
              <Database size={16} />
              Load Sample Leads
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="table-wrapper">
            <table className="crm-table">
              <thead>
                <tr>
                  <th>Lead Name</th>
                  <th>Email</th>
                  <th>Contact</th>
                  <th>Date Created</th>
                  <th>Company</th>
                  <th>Status</th>
                  <th>Lead Owner</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredLeads.slice(0, visibleCount).map((lead, idx) => (
                  <tr key={idx}>
                    <td className="lead-name-cell">{lead.name}</td>
                    <td>{lead.email || '—'}</td>
                    <td>
                      {lead.mobile_without_country_code 
                        ? `${lead.country_code} ${lead.mobile_without_country_code}` 
                        : '—'}
                    </td>
                    <td>{lead.created_at.substring(0, 16)}</td>
                    <td>{lead.company || '—'}</td>
                    <td>
                      <span className={`badge ${getStatusBadgeClass(lead.crm_status)}`}>
                        {getStatusLabel(lead.crm_status)}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                        {lead.lead_owner}
                      </span>
                    </td>
                    <td>
                      <button 
                        className="btn btn-secondary" 
                        style={{ padding: '6px 10px', fontSize: '12px' }}
                        onClick={() => setSelectedLead(lead)}
                      >
                        <Eye size={12} />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredLeads.length > visibleCount && (
            <div style={{ padding: '20px', display: 'flex', justifyContent: 'center', borderTop: '1px solid var(--border-color)' }}>
              <button className="btn btn-secondary" onClick={loadMore}>
                Load More Leads
              </button>
            </div>
          )}

          <div className="table-footer">
            <span>Showing {Math.min(filteredLeads.length, visibleCount)} of {filteredLeads.length} leads</span>
            <span>Total stored: {leads.length} records</span>
          </div>
        </>
      )}

      {/* View Lead Drawer / Modal Overlay */}
      {selectedLead && (
        <div className="modal-overlay" style={{ zIndex: 110 }}>
          <div className="modal-content animate-slide-up" style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <div className="modal-header-text">
                <h2>Lead Details</h2>
                <p>Full CRM field metadata and raw extracted inputs</p>
              </div>
              <button className="modal-close-btn" onClick={() => setSelectedLead(null)}>
                <X size={20} />
              </button>
            </div>
            
            <div className="modal-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div className="form-group" style={{ gridColumn: 'span 2' }}>
                <span className="stat-label">Full Name</span>
                <span style={{ fontSize: '18px', fontWeight: '700' }}>{selectedLead.name}</span>
              </div>

              <div className="form-group">
                <span className="stat-label">Primary Email</span>
                <span style={{ fontSize: '14px', fontWeight: '600' }}>{selectedLead.email || '—'}</span>
              </div>

              <div className="form-group">
                <span className="stat-label">Contact Number</span>
                <span style={{ fontSize: '14px', fontWeight: '600' }}>
                  {selectedLead.mobile_without_country_code ? `${selectedLead.country_code} ${selectedLead.mobile_without_country_code}` : '—'}
                </span>
              </div>

              <div className="form-group">
                <span className="stat-label">Company Name</span>
                <span>{selectedLead.company || '—'}</span>
              </div>

              <div className="form-group">
                <span className="stat-label">Lead Owner</span>
                <span>{selectedLead.lead_owner || '—'}</span>
              </div>

              <div className="form-group">
                <span className="stat-label">CRM Status</span>
                <div>
                  <span className={`badge ${getStatusBadgeClass(selectedLead.crm_status)}`}>
                    {getStatusLabel(selectedLead.crm_status)}
                  </span>
                </div>
              </div>

              <div className="form-group">
                <span className="stat-label">Data Source</span>
                <span>{selectedLead.data_source ? <span style={{ padding: '2px 6px', backgroundColor: 'var(--bg-canvas)', borderRadius: '4px' }}>{selectedLead.data_source}</span> : '—'}</span>
              </div>

              <div className="form-group">
                <span className="stat-label">Location</span>
                <span>
                  {[selectedLead.city, selectedLead.state, selectedLead.country].filter(Boolean).join(', ') || '—'}
                </span>
              </div>

              <div className="form-group">
                <span className="stat-label">Possession Time</span>
                <span>{selectedLead.possession_time || '—'}</span>
              </div>

              <div className="form-group" style={{ gridColumn: 'span 2' }}>
                <span className="stat-label">Lead Description</span>
                <p style={{ fontSize: '13px', lineHeight: '1.6', color: 'var(--text-secondary)', whiteSpace: 'pre-line', padding: '12px', backgroundColor: 'var(--bg-canvas)', borderRadius: 'var(--border-radius-sm)' }}>
                  {selectedLead.description || 'No description provided.'}
                </p>
              </div>

              <div className="form-group" style={{ gridColumn: 'span 2' }}>
                <span className="stat-label">CRM Note / Remarks</span>
                <p style={{ fontSize: '13px', lineHeight: '1.6', color: 'var(--text-secondary)', whiteSpace: 'pre-line', padding: '12px', backgroundColor: 'var(--bg-canvas)', borderRadius: 'var(--border-radius-sm)', borderLeft: '3px solid var(--primary-light)' }}>
                  {selectedLead.crm_note || 'No notes added.'}
                </p>
              </div>

              <div className="form-group">
                <span className="stat-label">Created At</span>
                <span style={{ fontSize: '12px' }}>{selectedLead.created_at}</span>
              </div>
            </div>

            <div className="modal-footer">
              <div></div>
              <button className="btn btn-primary" onClick={() => setSelectedLead(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
