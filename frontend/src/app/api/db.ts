export interface CRMRecord {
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

export const initialSampleLeads: CRMRecord[] = [
  {
    created_at: '2026-05-13 14:20:48',
    name: 'John Doe',
    email: 'john.doe@example.com',
    country_code: '+91',
    mobile_without_country_code: '9876543210',
    company: 'GrowEasy',
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    lead_owner: 'test@gmail.com',
    crm_status: 'GOOD_LEAD_FOLLOW_UP',
    crm_note: 'Client is asking to reschedule demo',
    data_source: 'leads_on_demand',
    possession_time: '',
    description: '',
  },
  {
    created_at: '2026-05-13 14:25:30',
    name: 'Sarah Johnson',
    email: 'sarah.johnson@example.com',
    country_code: '+91',
    mobile_without_country_code: '9876543211',
    company: 'Tech Solutions',
    city: 'Bangalore',
    state: 'Karnataka',
    country: 'India',
    lead_owner: 'test@gmail.com',
    crm_status: 'DID_NOT_CONNECT',
    crm_note: 'Person was busy, will try again next week',
    data_source: 'meridian_tower',
    possession_time: '',
    description: '',
  },
  {
    created_at: '2026-05-13 14:30:15',
    name: 'Rajesh Patel',
    email: 'rajesh.patel@example.com',
    country_code: '+91',
    mobile_without_country_code: '9876543212',
    company: 'Startup Inc',
    city: 'Delhi',
    state: 'Delhi',
    country: 'India',
    lead_owner: 'test@gmail.com',
    crm_status: 'BAD_LEAD',
    crm_note: 'Not interested in our services',
    data_source: '',
    possession_time: '',
    description: '',
  },
  {
    created_at: '2026-05-13 14:35:22',
    name: 'Priya Singh',
    email: 'priya.singh@example.com',
    country_code: '+91',
    mobile_without_country_code: '9876543213',
    company: 'Enterprise Corp',
    city: 'Pune',
    state: 'Maharashtra',
    country: 'India',
    lead_owner: 'test@gmail.com',
    crm_status: 'SALE_DONE',
    crm_note: 'Deal closed, onboarding in progress',
    data_source: 'eden_park',
    possession_time: '',
    description: '',
  },
];

const globalForDb = global as unknown as {
  leadsDatabase: CRMRecord[];
  skippedDatabase: any[];
};

if (!globalForDb.leadsDatabase) {
  globalForDb.leadsDatabase = [...initialSampleLeads];
}
if (!globalForDb.skippedDatabase) {
  globalForDb.skippedDatabase = [];
}

export const db = {
  get leads() {
    return globalForDb.leadsDatabase;
  },
  set leads(val: CRMRecord[]) {
    globalForDb.leadsDatabase = val;
  },
  get skipped() {
    return globalForDb.skippedDatabase;
  },
  set skipped(val: any[]) {
    globalForDb.skippedDatabase = val;
  }
};
