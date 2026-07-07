import { NextResponse } from 'next/server';
import { db } from '../../db';

export async function POST() {
  db.leads = [];
  db.skipped = [];
  return NextResponse.json({
    status: 'success',
    message: 'Leads database cleared successfully.',
    data: [],
  });
}
