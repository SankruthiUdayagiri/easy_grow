import { NextResponse } from 'next/server';
import { db, initialSampleLeads } from '../../db';

export async function POST() {
  db.leads = [...initialSampleLeads];
  db.skipped = [];
  return NextResponse.json({
    status: 'success',
    message: 'Leads database reset to sample data.',
    data: db.leads,
  });
}
