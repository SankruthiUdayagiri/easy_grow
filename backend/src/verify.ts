import fs from 'fs';
import path from 'path';
import Papa from 'papaparse';
import { RawRecord, mapWithHeuristic } from './services/aiMapper';

async function runVerification() {
  console.log('==================================================');
  console.log('STARTING CSV IMPORTER MAPPING VERIFICATION');
  console.log('==================================================');

  const csvPath = path.join(__dirname, '../../sample_facebook_leads.csv');
  console.log(`Reading test file from: ${csvPath}`);
  
  if (!fs.existsSync(csvPath)) {
    console.error('Error: sample_facebook_leads.csv not found!');
    process.exit(1);
  }

  const csvContent = fs.readFileSync(csvPath, 'utf8');
  const parsed = Papa.parse<RawRecord>(csvContent, {
    header: true,
    skipEmptyLines: 'greedy',
  });

  console.log(`Successfully parsed ${parsed.data.length} raw rows from CSV.`);

  console.log('\nRunning rule-based heuristic cleanup engine...');
  const result = mapWithHeuristic(parsed.data);

  console.log(`\nImport Summary:`);
  console.log(`- Mapped CRM Records: ${result.extracted.length}`);
  console.log(`- Skipped (Invalid) Records: ${result.skipped.length}`);

  console.log('\n==================================================');
  console.log('VERIFYING MAPPED RECORDS:');
  console.log('==================================================');

  result.extracted.forEach((lead, i) => {
    console.log(`\nLead #${i + 1}:`);
    console.log(`  Name:          ${lead.name}`);
    console.log(`  Email:         ${lead.email}`);
    console.log(`  Mobile:        ${lead.country_code} ${lead.mobile_without_country_code}`);
    console.log(`  Company:       ${lead.company}`);
    console.log(`  City:          ${lead.city}`);
    console.log(`  CRM Status:    ${lead.crm_status}`);
    console.log(`  Data Source:   ${lead.data_source || '(empty)'}`);
    console.log(`  Notes:         ${lead.crm_note}`);
    console.log(`  Created At:    ${lead.created_at}`);
  });

  console.log('\n==================================================');
  console.log('VERIFYING SKIPPED RECORDS:');
  console.log('==================================================');

  result.skipped.forEach((skip, i) => {
    console.log(`\nSkipped Record #${i + 1}:`);
    console.log(`  Reason:        ${skip.reason}`);
    console.log(`  Raw Row:       ${JSON.stringify(skip.raw_record)}`);
  });

  console.log('\n==================================================');
  console.log('VERIFICATION COMPLETE');
  console.log('==================================================');
}

runVerification();
