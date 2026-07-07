import { Router, Request, Response } from 'express';
import multer from 'multer';
import { parseCSV } from '../services/csvParser';
import { processBatch } from '../services/batchProcessor';
import { CRMRecord, SkippedRecord, RawRecord } from '../services/aiMapper';

const router = Router();

// Configure multer memory storage for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
});

// In-memory leads store
let leadsDatabase: CRMRecord[] = [];
let skippedDatabase: SkippedRecord[] = [];

// Seed sample CRM records
const initialSampleLeads: CRMRecord[] = [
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

// Seed initial database
leadsDatabase = [...initialSampleLeads];

/**
 * GET /api/leads
 */
router.get('/leads', (req: Request, res: Response) => {
  res.json({
    status: 'success',
    data: leadsDatabase,
  });
});

/**
 * POST /api/leads/clear
 */
router.post('/leads/clear', (req: Request, res: Response) => {
  leadsDatabase = [];
  skippedDatabase = [];
  res.json({
    status: 'success',
    message: 'Leads database cleared successfully.',
    data: [],
  });
});

/**
 * POST /api/leads/seed
 */
router.post('/leads/seed', (req: Request, res: Response) => {
  leadsDatabase = [...initialSampleLeads];
  skippedDatabase = [];
  res.json({
    status: 'success',
    message: 'Leads database reset to sample data.',
    data: leadsDatabase,
  });
});

/**
 * POST /api/leads/add
 */
router.post('/leads/add', (req: Request, res: Response): any => {
  const lead = req.body;
  if (!lead.name || (!lead.email && !lead.mobile_without_country_code)) {
    return res.status(400).json({ error: 'Name and at least one contact detail are required.' });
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

  leadsDatabase.push(newLead);
  res.json({
    status: 'success',
    data: newLead,
  });
});

/**
 * POST /api/upload
 * Parses CSV and returns the raw rows/headers for preview.
 * No AI processing happens at this step.
 */
router.post('/upload', (req: Request, res: Response): any => {
  upload.single('file')(req, res, async (err: any) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'File size exceeds the 5MB limit.' });
      }
      return res.status(400).json({ error: err.message || 'Failed to upload CSV file.' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    try {
      // Parse using csv-parser
      const rawRows = await parseCSV(req.file.buffer);

      if (rawRows.length === 0) {
        return res.status(400).json({ error: 'CSV file is empty or invalid' });
      }

      const headers = Object.keys(rawRows[0]);
      const previewRows = rawRows.slice(0, 100);

      res.json({
        fileName: req.file.originalname,
        fileSize: req.file.size,
        headers,
        previewRows,
        totalRows: rawRows.length,
      });
    } catch (error: any) {
      console.error('CSV Parsing Error:', error);
      res.status(500).json({
        error: 'Failed to process and parse CSV file',
        details: error.message,
      });
    }
  });
});

/**
 * POST /api/import
 * Processes records in batches using AI mapping rules and streams progress.
 */
router.post('/import', async (req: Request, res: Response): Promise<any> => {
  const { records, aiConfig, batchSize = 15 } = req.body;

  if (!records || !Array.isArray(records)) {
    return res.status(400).json({ error: 'Missing or invalid records array' });
  }

  // Setup chunked stream headers
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Transfer-Encoding', 'chunked');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const totalRecords = records.length;
  const totalBatches = Math.ceil(totalRecords / batchSize);
  
  const extractedResults: CRMRecord[] = [];
  const skippedResults: SkippedRecord[] = [];

  try {
    for (let i = 0; i < totalBatches; i++) {
      const start = i * batchSize;
      const end = Math.min(start + batchSize, totalRecords);
      const batch = records.slice(start, end);

      const percent = Math.round(((i + 1) / totalBatches) * 100);
      res.write(JSON.stringify({
        type: 'progress',
        data: {
          currentBatch: i + 1,
          totalBatches,
          percent,
          processedRecords: end,
          totalRecords,
        }
      }) + '\n');

      try {
        const result = await processBatch(batch, aiConfig);
        extractedResults.push(...result.extracted);
        skippedResults.push(...result.skipped);
      } catch (err: any) {
        console.error(`[Routes] Error processing batch ${i + 1}:`, err);
        batch.forEach(rec => {
          skippedResults.push({
            raw_record: rec,
            reason: `Batch AI Error: ${err.message || 'LLM call failed'}`,
          });
        });
      }
    }

    leadsDatabase.push(...extractedResults);
    skippedDatabase.push(...skippedResults);

    res.write(JSON.stringify({
      type: 'completed',
      data: {
        totalImported: extractedResults.length,
        totalSkipped: skippedResults.length,
        extracted: extractedResults,
        skipped: skippedResults,
      }
    }) + '\n');
    res.end();

  } catch (error: any) {
    console.error('[Routes] Fatal error in import pipeline:', error);
    res.write(JSON.stringify({
      type: 'error',
      message: 'Fatal error occurred during the import pipeline',
      details: error.message,
    }) + '\n');
    res.end();
  }
});

export default router;
