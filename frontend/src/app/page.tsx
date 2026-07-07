'use client';

import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, Users, UserCheck, Award, ArrowUpRight, 
  BarChart2, ShieldAlert, Settings, Sun, Moon, Database, 
  UploadCloud, Plus, UserPlus, Link2, Settings2, Sparkles, Check, X
} from 'lucide-react';
import LeadsTable from './components/LeadsTable';
import ImportModal from './components/ImportModal';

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

export default function Home() {
  const [leads, setLeads] = useState<CRMRecord[]>([]);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  
  // Sidebar Active Tab Navigation state
  const [activeTab, setActiveTab] = useState<'dashboard' | 'generate' | 'leads' | 'team' | 'sources' | 'fields'>('leads');

  // Team Members State
  const [teamMembers, setTeamMembers] = useState([
    { name: 'VK Test', email: 'test@gmail.com', role: 'Owner', leadsCount: 4, status: 'Active' },
    { name: 'Sarah Connor', email: 'sarah.c@groweasy.ai', role: 'Sales Agent', leadsCount: 12, status: 'Active' },
    { name: 'James Carter', email: 'james.c@groweasy.ai', role: 'Support Agent', leadsCount: 8, status: 'Active' }
  ]);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [newMember, setNewMember] = useState({ name: '', email: '', role: 'Sales Agent' });

  // Manual Lead Creation Form State
  const [newLead, setNewLead] = useState({
    name: '', email: '', country_code: '+91', mobile_without_country_code: '',
    company: '', city: '', state: '', country: 'India',
    lead_owner: 'test@gmail.com', crm_status: 'GOOD_LEAD_FOLLOW_UP',
    crm_note: '', data_source: 'leads_on_demand', possession_time: '', description: ''
  });
  const [leadAddedMsg, setLeadAddedMsg] = useState('');

  // Lead Sources Connect states
  const [sources, setSources] = useState({
    facebook: false,
    google: false,
    whatsapp: false
  });

  // Schema Fields list state
  const [crmFields, setCrmFields] = useState([
    { field: 'created_at', label: 'Created At', type: 'Date-Time', required: true, status: 'System' },
    { field: 'name', label: 'Lead Name', type: 'Text String', required: true, status: 'System' },
    { field: 'email', label: 'Primary Email', type: 'Email Address', required: false, status: 'Active' },
    { field: 'mobile_without_country_code', label: 'Mobile Number', type: 'Phone Number', required: false, status: 'Active' },
    { field: 'company', label: 'Company Name', type: 'Text String', required: false, status: 'Active' },
    { field: 'city', label: 'City', type: 'Text String', required: false, status: 'Active' },
    { field: 'crm_status', label: 'Lead Status', type: 'Dropdown Selection', required: true, status: 'System' },
    { field: 'data_source', label: 'Lead Source', type: 'Dropdown Selection', required: false, status: 'Active' },
    { field: 'possession_time', label: 'Possession Time', type: 'Text/Date', required: false, status: 'Active' }
  ]);

  const API_URL = typeof window !== 'undefined' ? '' : (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000');

  // Load theme and fetch initial leads list
  useEffect(() => {
    setMounted(true);
    // Read theme from localStorage or default
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null;
    const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    const initialTheme = savedTheme || (systemPrefersDark ? 'dark' : 'light');
    setTheme(initialTheme);
    document.documentElement.setAttribute('data-theme', initialTheme);

    fetchLeads();
  }, []);

  // Fetch leads from backend
  const fetchLeads = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/leads`);
      if (!res.ok) throw new Error('Failed to fetch leads');
      const data = await res.json();
      setLeads(data.data || []);
    } catch (e) {
      console.error('Failed to load leads from server:', e);
    } finally {
      setLoading(false);
    }
  };

  // Clear leads database
  const handleClearLeads = async () => {
    if (!confirm('Are you sure you want to clear all CRM records? This action cannot be undone.')) return;
    try {
      const res = await fetch(`${API_URL}/api/leads/clear`, { method: 'POST' });
      if (!res.ok) throw new Error('Failed to clear database');
      await fetchLeads();
    } catch (e) {
      console.error('Failed to clear database:', e);
      alert('Error clearing leads database.');
    }
  };

  // Seed leads database with mock samples
  const handleSeedLeads = async () => {
    try {
      const res = await fetch(`${API_URL}/api/leads/seed`, { method: 'POST' });
      if (!res.ok) throw new Error('Failed to seed database');
      await fetchLeads();
    } catch (e) {
      console.error('Failed to seed database:', e);
      alert('Error seeding leads database.');
    }
  };

  // Toggle light/dark mode
  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    localStorage.setItem('theme', nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
  };

  // Add lead manually from Generate tab
  const handleAddManualLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setLeadAddedMsg('');
    try {
      const res = await fetch(`${API_URL}/api/leads/add`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newLead)
      });
      if (!res.ok) throw new Error('Failed to add lead');
      
      await fetchLeads();
      setLeadAddedMsg('CRM Lead added successfully!');
      
      // Reset form
      setNewLead({
        name: '', email: '', country_code: '+91', mobile_without_country_code: '',
        company: '', city: '', state: '', country: 'India',
        lead_owner: 'test@gmail.com', crm_status: 'GOOD_LEAD_FOLLOW_UP',
        crm_note: '', data_source: 'leads_on_demand', possession_time: '', description: ''
      });

      // Clear success banner after 4 seconds
      setTimeout(() => setLeadAddedMsg(''), 4000);
    } catch (err: any) {
      console.error(err);
      alert('Error adding lead: ' + err.message);
    }
  };

  // Invite team member logic
  const handleInviteMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMember.name || !newMember.email) return;
    setTeamMembers(prev => [
      ...prev,
      {
        name: newMember.name,
        email: newMember.email,
        role: newMember.role,
        leadsCount: 0,
        status: 'Active'
      }
    ]);
    setNewMember({ name: '', email: '', role: 'Sales Agent' });
    setIsInviteOpen(false);
  };

  // Toggle field activation in CRM fields tab
  const toggleFieldStatus = (fieldKey: string) => {
    setCrmFields(prev => 
      prev.map(f => {
        if (f.field === fieldKey && f.status !== 'System') {
          return { ...f, status: f.status === 'Active' ? 'Inactive' : 'Active' };
        }
        return f;
      })
    );
  };

  // Compute stats metrics
  const totalLeads = leads.length;
  const goodLeads = leads.filter(l => l.crm_status === 'GOOD_LEAD_FOLLOW_UP').length;
  const salesDone = leads.filter(l => l.crm_status === 'SALE_DONE').length;
  const badLeads = leads.filter(l => l.crm_status === 'BAD_LEAD').length;
  const noConnect = leads.filter(l => l.crm_status === 'DID_NOT_CONNECT').length;
  
  const conversionRate = totalLeads > 0 
    ? Math.round((salesDone / totalLeads) * 100) 
    : 0;

  return (
    <div className="dashboard-container">
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div className="brand-section">
          <div className="avatar" style={{ borderRadius: '50%', backgroundColor: 'var(--primary-light)' }}>GE</div>
          <span className="brand-logo">GrowEasy</span>
        </div>

        <div className="owner-profile">
          <div className="avatar">VK</div>
          <div className="profile-info">
            <span className="profile-name">VK Test</span>
            <span className="profile-role">Owner</span>
          </div>
        </div>

        <span className="menu-section-title">Main</span>
        <ul className="nav-menu">
          <li className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}>
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </li>
          <li className={`nav-item ${activeTab === 'generate' ? 'active' : ''}`} onClick={() => setActiveTab('generate')}>
            <Sparkles size={18} />
            <span>Generate Leads</span>
          </li>
          <li className={`nav-item ${activeTab === 'leads' ? 'active' : ''}`} onClick={() => setActiveTab('leads')}>
            <Users size={18} />
            <span>Manage Leads</span>
          </li>
        </ul>

        <span className="menu-section-title">Control Center</span>
        <ul className="nav-menu">
          <li className={`nav-item ${activeTab === 'team' ? 'active' : ''}`} onClick={() => setActiveTab('team')}>
            <Users size={18} />
            <span>Team Members</span>
          </li>
          <li className={`nav-item ${activeTab === 'sources' ? 'active' : ''}`} onClick={() => setActiveTab('sources')}>
            <UploadCloud size={18} />
            <span>Lead Sources</span>
          </li>
          <li className={`nav-item ${activeTab === 'fields' ? 'active' : ''}`} onClick={() => setActiveTab('fields')}>
            <Settings size={18} />
            <span>CRM Fields</span>
          </li>
        </ul>

        <button className="theme-toggle-btn" onClick={toggleTheme} type="button">
          {!mounted ? (
            <>
              <Moon size={16} />
              <span>Dark Mode</span>
            </>
          ) : theme === 'light' ? (
            <>
              <Moon size={16} />
              <span>Dark Mode</span>
            </>
          ) : (
            <>
              <Sun size={16} />
              <span>Light Mode</span>
            </>
          )}
        </button>
      </aside>

      {/* Main Dashboard Space */}
      <main className="main-content">
        {/* VIEW 1: MANAGE LEADS (PRIMARY TAB) */}
        {activeTab === 'leads' && (
          <>
            <header className="header-row">
              <div className="header-title-section">
                <h1>Manage Your Leads</h1>
                <p>Monitor lead status, assign tasks, and close deals faster.</p>
              </div>
              <div className="header-actions">
                <button className="btn btn-secondary" onClick={handleSeedLeads} type="button">
                  <Database size={16} />
                  Reset Sample Data
                </button>
                <button className="btn btn-primary" onClick={() => setIsImportModalOpen(true)} type="button">
                  <UploadCloud size={16} />
                  Import CSV
                </button>
              </div>
            </header>

            {/* Stats Grid Counters */}
            <section className="stats-grid">
              <div className="stat-card">
                <span className="stat-label">Total Leads</span>
                <div className="stat-value">{loading ? '...' : totalLeads}</div>
                <div className="stat-footer">
                  <ArrowUpRight size={12} style={{ color: 'var(--primary-light)' }} />
                  <span>Total records in system</span>
                </div>
              </div>

              <div className="stat-card">
                <span className="stat-label">Good Leads (Follow-Up)</span>
                <div className="stat-value" style={{ color: 'var(--text-status-good)' }}>
                  {loading ? '...' : goodLeads}
                </div>
                <div className="stat-footer">
                  <UserCheck size={12} style={{ color: 'var(--text-status-good)' }} />
                  <span>Warm prospects responding</span>
                </div>
              </div>

              <div className="stat-card">
                <span className="stat-label">Sales Closed</span>
                <div className="stat-value" style={{ color: 'var(--text-status-sale)' }}>
                  {loading ? '...' : salesDone}
                </div>
                <div className="stat-footer">
                  <Award size={12} style={{ color: 'var(--text-status-sale)' }} />
                  <span>Deals completed successfully</span>
                </div>
              </div>

              <div className="stat-card">
                <span className="stat-label">Conversion Rate</span>
                <div className="stat-value" style={{ color: 'var(--accent-orange)' }}>
                  {loading ? '...' : `${conversionRate}%`}
                </div>
                <div className="stat-footer">
                  <BarChart2 size={12} style={{ color: 'var(--accent-orange)' }} />
                  <span>Closed deals / total records</span>
                </div>
              </div>
            </section>

            <LeadsTable 
              leads={leads} 
              onRefresh={fetchLeads} 
              onClear={handleClearLeads}
              onSeed={handleSeedLeads}
            />
          </>
        )}

        {/* VIEW 2: ANALYTICS DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div className="animate-fade-in">
            <header className="header-row">
              <div className="header-title-section">
                <h1>Analytics Dashboard</h1>
                <p>Real-time analytics and statistics breakdown of CRM lead performance</p>
              </div>
            </header>

            <div className="dashboard-stats-row">
              {/* Distribution Charts */}
              <div className="dashboard-chart-box">
                <span className="settings-section-title">Lead Status Distribution</span>
                <div className="lead-chart-bar-container">
                  <div className="lead-chart-item">
                    <div className="lead-chart-label-row">
                      <span>Good Lead / Follow Up</span>
                      <span>{goodLeads} ({totalLeads > 0 ? Math.round((goodLeads / totalLeads) * 100) : 0}%)</span>
                    </div>
                    <div className="lead-chart-bar-bg">
                      <div className="lead-chart-bar-fill" style={{ width: `${totalLeads > 0 ? (goodLeads / totalLeads) * 100 : 0}%`, backgroundColor: 'var(--primary-light)' }}></div>
                    </div>
                  </div>

                  <div className="lead-chart-item">
                    <div className="lead-chart-label-row">
                      <span>Sale Closed (Done)</span>
                      <span>{salesDone} ({totalLeads > 0 ? Math.round((salesDone / totalLeads) * 100) : 0}%)</span>
                    </div>
                    <div className="lead-chart-bar-bg">
                      <div className="lead-chart-bar-fill" style={{ width: `${totalLeads > 0 ? (salesDone / totalLeads) * 100 : 0}%`, backgroundColor: 'var(--text-status-sale)' }}></div>
                    </div>
                  </div>

                  <div className="lead-chart-item">
                    <div className="lead-chart-label-row">
                      <span>Did Not Connect</span>
                      <span>{noConnect} ({totalLeads > 0 ? Math.round((noConnect / totalLeads) * 100) : 0}%)</span>
                    </div>
                    <div className="lead-chart-bar-bg">
                      <div className="lead-chart-bar-fill" style={{ width: `${totalLeads > 0 ? (noConnect / totalLeads) * 100 : 0}%`, backgroundColor: 'var(--text-status-disconnect)' }}></div>
                    </div>
                  </div>

                  <div className="lead-chart-item">
                    <div className="lead-chart-label-row">
                      <span>Bad Leads / Junk</span>
                      <span>{badLeads} ({totalLeads > 0 ? Math.round((badLeads / totalLeads) * 100) : 0}%)</span>
                    </div>
                    <div className="lead-chart-bar-bg">
                      <div className="lead-chart-bar-fill" style={{ width: `${totalLeads > 0 ? (badLeads / totalLeads) * 100 : 0}%`, backgroundColor: 'var(--text-status-bad)' }}></div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Operations log */}
              <div className="dashboard-feed-box">
                <div className="feed-title">System Operations Feed</div>
                <div className="feed-list">
                  <div className="feed-item">
                    <Check size={14} style={{ color: 'var(--primary-light)', marginTop: '2px' }} />
                    <div>
                      <strong>System Initialized</strong>
                      <p style={{ color: 'var(--text-secondary)' }}>Express development server successfully listening on port 5000.</p>
                      <span className="feed-time">Just now</span>
                    </div>
                  </div>

                  <div className="feed-item">
                    <Database size={14} style={{ color: 'var(--text-status-sale)', marginTop: '2px' }} />
                    <div>
                      <strong>Database Loaded</strong>
                      <p style={{ color: 'var(--text-secondary)' }}>Leads database loaded with {totalLeads} total records.</p>
                      <span className="feed-time">3 mins ago</span>
                    </div>
                  </div>

                  {leads.slice(0, 3).map((lead, idx) => (
                    <div className="feed-item" key={idx}>
                      <Users size={14} style={{ color: 'var(--accent-orange)', marginTop: '2px' }} />
                      <div>
                        <strong>Lead Synchronized</strong>
                        <p style={{ color: 'var(--text-secondary)' }}>Lead "{lead.name}" added to list owner {lead.lead_owner}.</p>
                        <span className="feed-time">{idx * 2 + 5} mins ago</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 3: GENERATE LEADS (FORM) */}
        {activeTab === 'generate' && (
          <div className="tab-content-card animate-fade-in" style={{ maxWidth: '750px', margin: '0 auto' }}>
            <div className="settings-section-title" style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '14px', marginBottom: '20px' }}>
              Add Lead Manually
            </div>

            {leadAddedMsg && (
              <div className="selected-file-panel animate-fade-in" style={{ backgroundColor: 'rgba(22, 163, 74, 0.05)', borderColor: 'rgba(22, 163, 74, 0.15)', color: 'var(--text-status-good)', marginBottom: '20px' }}>
                <div className="file-info-group">
                  <Check size={18} />
                  <span>{leadAddedMsg}</span>
                </div>
              </div>
            )}

            <form onSubmit={handleAddManualLead}>
              <div className="settings-grid">
                <div className="form-group">
                  <label>Full Name *</label>
                  <input 
                    type="text" 
                    required 
                    className="form-input" 
                    placeholder="Enter lead full name..."
                    value={newLead.name}
                    onChange={(e) => setNewLead({ ...newLead, name: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Email Address</label>
                  <input 
                    type="email" 
                    className="form-input" 
                    placeholder="lead@example.com"
                    value={newLead.email}
                    onChange={(e) => setNewLead({ ...newLead, email: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Country Code</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="+91"
                    value={newLead.country_code}
                    onChange={(e) => setNewLead({ ...newLead, country_code: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Mobile Number</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="9876543210"
                    value={newLead.mobile_without_country_code}
                    onChange={(e) => setNewLead({ ...newLead, mobile_without_country_code: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>Company</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="GrowEasy"
                    value={newLead.company}
                    onChange={(e) => setNewLead({ ...newLead, company: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>City</label>
                  <input 
                    type="text" 
                    className="form-input" 
                    placeholder="Mumbai"
                    value={newLead.city}
                    onChange={(e) => setNewLead({ ...newLead, city: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label>CRM Status</label>
                  <select 
                    className="form-input"
                    value={newLead.crm_status}
                    onChange={(e) => setNewLead({ ...newLead, crm_status: e.target.value })}
                  >
                    <option value="GOOD_LEAD_FOLLOW_UP">Good Lead / Follow Up</option>
                    <option value="DID_NOT_CONNECT">Did Not Connect</option>
                    <option value="BAD_LEAD">Bad Lead</option>
                    <option value="SALE_DONE">Sale Done</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Lead Source</label>
                  <select 
                    className="form-input"
                    value={newLead.data_source}
                    onChange={(e) => setNewLead({ ...newLead, data_source: e.target.value })}
                  >
                    <option value="">No Source</option>
                    <option value="leads_on_demand">leads_on_demand</option>
                    <option value="meridian_tower">meridian_tower</option>
                    <option value="eden_park">eden_park</option>
                    <option value="varah_swamy">varah_swamy</option>
                    <option value="sarjapur_plots">sarjapur_plots</option>
                  </select>
                </div>

                <div className="form-group" style={{ gridColumn: 'span 2' }}>
                  <label>Description / Note</label>
                  <textarea 
                    className="form-input" 
                    style={{ minHeight: '80px', fontFamily: 'inherit' }}
                    placeholder="Add notes or inquiries..."
                    value={newLead.crm_note}
                    onChange={(e) => setNewLead({ ...newLead, crm_note: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end' }}>
                <button className="btn btn-primary" type="submit">
                  <Plus size={16} />
                  Add CRM Lead
                </button>
              </div>
            </form>
          </div>
        )}

        {/* VIEW 4: TEAM MEMBERS */}
        {activeTab === 'team' && (
          <div className="animate-fade-in">
            <header className="header-row">
              <div className="header-title-section">
                <h1>Team Members</h1>
                <p>Manage sales reps, CRM data access, and lead owner assignments</p>
              </div>
              <div className="header-actions">
                <button className="btn btn-primary" onClick={() => setIsInviteOpen(true)} type="button">
                  <UserPlus size={16} />
                  Invite Member
                </button>
              </div>
            </header>

            <div className="leads-container">
              <div className="table-wrapper">
                <table className="crm-table">
                  <thead>
                    <tr>
                      <th>Member Name</th>
                      <th>Email Address</th>
                      <th>Security Role</th>
                      <th>Assigned Leads</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {teamMembers.map((member, idx) => (
                      <tr key={idx}>
                        <td className="lead-name-cell">{member.name}</td>
                        <td>{member.email}</td>
                        <td>
                          <span style={{ fontSize: '13px', fontWeight: '500', color: 'var(--text-secondary)' }}>
                            {member.role}
                          </span>
                        </td>
                        <td>{member.leadsCount} leads</td>
                        <td>
                          <span className="badge badge-good_lead">{member.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Invite Modal Overlay */}
            {isInviteOpen && (
              <div className="modal-overlay" style={{ zIndex: 110 }}>
                <div className="modal-content animate-slide-up" style={{ maxWidth: '500px' }}>
                  <div className="modal-header">
                    <div className="modal-header-text">
                      <h2>Invite Team Member</h2>
                      <p>Send an invitation to join your sales team</p>
                    </div>
                    <button className="modal-close-btn" onClick={() => setIsInviteOpen(false)}>
                      <X size={20} />
                    </button>
                  </div>
                  
                  <form onSubmit={handleInviteMember}>
                    <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      <div className="form-group">
                        <label>Member Name</label>
                        <input 
                          type="text" 
                          required 
                          className="form-input" 
                          placeholder="Jane Smith"
                          value={newMember.name}
                          onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                        />
                      </div>
                      
                      <div className="form-group">
                        <label>Email Address</label>
                        <input 
                          type="email" 
                          required 
                          className="form-input" 
                          placeholder="jane@groweasy.ai"
                          value={newMember.email}
                          onChange={(e) => setNewMember({ ...newMember, email: e.target.value })}
                        />
                      </div>

                      <div className="form-group">
                        <label>Security Role</label>
                        <select 
                          className="form-input"
                          value={newMember.role}
                          onChange={(e) => setNewMember({ ...newMember, role: e.target.value })}
                        >
                          <option value="Owner">Owner</option>
                          <option value="Sales Manager">Sales Manager</option>
                          <option value="Sales Agent">Sales Agent</option>
                          <option value="Support Agent">Support Agent</option>
                        </select>
                      </div>
                    </div>

                    <div className="modal-footer">
                      <button className="btn btn-secondary" type="button" onClick={() => setIsInviteOpen(false)}>Cancel</button>
                      <button className="btn btn-primary" type="submit">Invite Member</button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* VIEW 5: LEAD SOURCES */}
        {activeTab === 'sources' && (
          <div className="animate-fade-in">
            <header className="header-row">
              <div className="header-title-section">
                <h1>Lead Sources</h1>
                <p>Connect and integrate all lead acquisition channels into GrowEasy CRM</p>
              </div>
            </header>

            <div className="sources-grid">
              {/* Card 1: CSV */}
              <div className="source-card">
                <div>
                  <div className="source-card-header">
                    <div className="source-card-icon" style={{ backgroundColor: 'var(--primary-light)' }}>
                      <UploadCloud size={24} />
                    </div>
                    <span className="source-card-name">CSV Spreadsheet Import</span>
                  </div>
                  <p className="source-card-desc">
                    Map custom fields dynamically and clean leads lists bulk imports using our smart AI engine.
                  </p>
                </div>
                <button className="btn btn-primary" onClick={() => setIsImportModalOpen(true)} type="button" style={{ width: '100%', justifyContent: 'center' }}>
                  Import Leads via CSV
                </button>
              </div>

              {/* Card 2: Facebook */}
              <div className="source-card">
                <div>
                  <div className="source-card-header">
                    <div className="source-card-icon" style={{ backgroundColor: '#1877f2' }}>
                      <Link2 size={24} />
                    </div>
                    <span className="source-card-name">Facebook Lead Ads</span>
                  </div>
                  <p className="source-card-desc">
                    Sync Facebook Ads campaign submissions instantly. Maps columns and status triggers automatically.
                  </p>
                </div>
                <button 
                  className={`btn ${sources.facebook ? 'btn-secondary' : 'btn-outline'}`}
                  onClick={() => setSources({ ...sources, facebook: !sources.facebook })}
                  type="button" 
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  {sources.facebook ? 'Connected (Disconnect)' : 'Connect Ads Account'}
                </button>
              </div>

              {/* Card 3: Google */}
              <div className="source-card">
                <div>
                  <div className="source-card-header">
                    <div className="source-card-icon" style={{ backgroundColor: '#ea4335' }}>
                      <Link2 size={24} />
                    </div>
                    <span className="source-card-name">Google Search Leads</span>
                  </div>
                  <p className="source-card-desc">
                    Ingest user queries and contacts from Google Search forms directly into target representative queues.
                  </p>
                </div>
                <button 
                  className={`btn ${sources.google ? 'btn-secondary' : 'btn-outline'}`}
                  onClick={() => setSources({ ...sources, google: !sources.google })}
                  type="button" 
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  {sources.google ? 'Connected (Disconnect)' : 'Connect Web Forms'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 6: CRM FIELDS */}
        {activeTab === 'fields' && (
          <div className="animate-fade-in">
            <header className="header-row">
              <div className="header-title-section">
                <h1>CRM Fields & Schema</h1>
                <p>Customize fields data properties, validation rules, and schema flags</p>
              </div>
            </header>

            <div className="leads-container">
              <div className="table-wrapper">
                <table className="crm-table">
                  <thead>
                    <tr>
                      <th>CRM Field ID</th>
                      <th>Display Label</th>
                      <th>Data Value Type</th>
                      <th>Requirement Rule</th>
                      <th>Status State</th>
                    </tr>
                  </thead>
                  <tbody>
                    {crmFields.map((field, idx) => (
                      <tr key={idx}>
                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: '13px' }}>{field.field}</td>
                        <td style={{ fontWeight: '600' }}>{field.label}</td>
                        <td>{field.type}</td>
                        <td>
                          {field.required ? (
                            <span className="badge badge-bad_lead" style={{ padding: '2px 8px', borderRadius: '4px' }}>Required</span>
                          ) : (
                            <span className="badge badge-did_not_connect" style={{ padding: '2px 8px', borderRadius: '4px' }}>Optional</span>
                          )}
                        </td>
                        <td>
                          {field.status === 'System' ? (
                            <span className="badge badge-sale_done" style={{ padding: '2px 8px', borderRadius: '4px' }}>System Field</span>
                          ) : (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <label className="switch-container">
                                <input 
                                  type="checkbox" 
                                  className="switch-input" 
                                  checked={field.status === 'Active'}
                                  onChange={() => toggleFieldStatus(field.field)}
                                />
                                <div className="switch-slider"></div>
                              </label>
                              <span style={{ fontSize: '13px', fontWeight: '500', minWidth: '60px' }}>
                                {field.status}
                              </span>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* CSV Importer Modal */}
      {isImportModalOpen && (
        <ImportModal 
          onClose={() => setIsImportModalOpen(false)} 
          onImportComplete={fetchLeads}
        />
      )}
    </div>
  );
}
