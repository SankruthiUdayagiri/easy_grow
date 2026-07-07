import { NextRequest, NextResponse } from 'next/server';
import { db, CRMRecord } from '../../db';

export async function POST(req: NextRequest) {
  try {
    const lead = await req.json();
    if (!lead.name || (!lead.email && !lead.mobile_without_country_code)) {
      return NextResponse.json(
        { error: 'Name and at least one contact detail are required.' },
        { status: 400 }
      );
    }

    const newLead: CRMRecord = {
      created_at: lead.created_at || new Date().toISOString().replace('T', ' ').substring(0, 19),
      name: lead.name,
      email: lead.email || '',
      country_code: lead.country_code || '+91',
      mobile_without_country_code: lead.mobile_without_country_code || '',
      company: lead.company || '',
      city: lead.city || '',
      state: lead.state || '',
      country: lead.country || '',
      lead_owner: lead.lead_owner || 'system@groweasy.ai',
      crm_status: lead.crm_status || 'GOOD_LEAD_FOLLOW_UP',
      crm_note: lead.crm_note || '',
      data_source: lead.data_source || '',
      possession_time: lead.possession_time || '',
      description: lead.description || '',
    };

    const currentLeads = db.leads;
    db.leads = [...currentLeads, newLead];

    return NextResponse.json({
      status: 'success',
      data: newLead,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || 'Failed to process request.' },
      { status: 400 }
    );
  }
}
