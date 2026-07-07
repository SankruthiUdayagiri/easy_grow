import { NextRequest, NextResponse } from 'next/server';
import { parseCSV } from '../services/csvParser';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    const fileContent = await file.text();
    const rawRows = await parseCSV(fileContent);

    if (rawRows.length === 0) {
      return NextResponse.json({ error: 'CSV file is empty or invalid' }, { status: 400 });
    }

    const headers = Object.keys(rawRows[0]);
    const previewRows = rawRows.slice(0, 100);

    return NextResponse.json({
      fileName: file.name,
      fileSize: file.size,
      headers,
      previewRows,
      totalRows: rawRows.length,
    });
  } catch (err: any) {
    console.error('CSV Parsing Error:', err);
    return NextResponse.json(
      { error: 'Failed to process and parse CSV file', details: err.message },
      { status: 500 }
    );
  }
}
