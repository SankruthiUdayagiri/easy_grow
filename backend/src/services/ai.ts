import { GoogleGenerativeAI } from '@google/generative-ai';
import OpenAI from 'openai';

export interface RawRecord {
  [key: string]: string;
}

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
  crm_status: 'GOOD_LEAD_FOLLOW_UP' | 'DID_NOT_CONNECT' | 'BAD_LEAD' | 'SALE_DONE';
  crm_note: string;
  data_source: 'leads_on_demand' | 'meridian_tower' | 'eden_park' | 'varah_swamy' | 'sarjapur_plots' | '';
  possession_time: string;
  description: string;
}

export interface SkippedRecord {
  raw_record: RawRecord;
  reason: string;
}

export interface AIResponse {
  extracted: CRMRecord[];
  skipped: SkippedRecord[];
}

export interface AIConfig {
  provider: 'gemini' | 'openai';
  apiKey?: string;
  model?: string;
}

// Define the system instructions and rules
const SYSTEM_PROMPT = `
You are an expert CRM data ingestion engine for GrowEasy CRM.
Your task is to take a batch of raw records (uploaded from messy, varied CSV columns) and intelligently map, extract, and clean them into structured GrowEasy CRM records.

### target CRM Fields and Formatting Rules:
1. created_at (string): Lead creation date. It MUST be standardized to a format that is parseable by Javascript's 'new Date(created_at)'. Prefer "YYYY-MM-DD HH:mm:ss" or ISO format. If no date is found, use the current date (2026-07-07 12:00:00).
2. name (string): The lead's full name. If split into First/Last name columns, merge them.
3. email (string): The primary email.
   - If multiple emails exist, use the first email here, and append the remaining emails to "crm_note".
4. country_code (string): The country code (e.g., +91, +1, etc.). Do not include trailing zeros or spaces.
5. mobile_without_country_code (string): The mobile number without country code. Clean any spaces, hyphens, or parentheses.
   - If multiple mobile numbers exist, use the first here, and append the remaining mobile numbers to "crm_note".
6. company (string): Company name.
7. city (string): City.
8. state (string): State.
9. country (string): Country.
10. lead_owner (string): Owner of the lead (usually an email or name).
11. crm_status (string): Lead status. You MUST map the raw status to EXACTLY one of these four values:
    - GOOD_LEAD_FOLLOW_UP (use for warm/interested leads, follow-ups, queries, or general positive indicators)
    - DID_NOT_CONNECT (use for busy, switched off, wrong number, did not pick up, out of reach)
    - BAD_LEAD (use for not interested, junk, wrong inquiries, invalid numbers)
    - SALE_DONE (use for deal closed, onboarding, completed sales, payment received)
    Default to "GOOD_LEAD_FOLLOW_UP" if no status is specified or cannot be confidently mapped.
12. crm_note (string): Notes/remarks. Put here any general remarks, follow-up notes, additional comments, EXTRA emails, EXTRA mobile numbers, or any useful column data that does not fit into another field.
13. data_source (string): Source of the lead. Map it ONLY to one of the following exact string values:
    - leads_on_demand
    - meridian_tower
    - eden_park
    - varah_swamy
    - sarjapur_plots
    If none match confidently, leave it empty ("").
14. possession_time (string): Property possession time.
15. description (string): Additional description.

### CRITICAL SKIP RULE:
If a record contains NEITHER an email nor a mobile number (mobile_without_country_code), it is INVALID. You must skip this record and add it to the "skipped" array with a clear reason explaining why (e.g. "Missing both email and mobile number").

### RESPONSE FORMAT:
Your response must be a single, valid JSON object containing two arrays:
1. "extracted": array of successfully mapped CRM records.
2. "skipped": array of skipped records. Each skipped record should be an object with:
   - "raw_record": the original raw record object.
   - "reason": explanation for skipping.

Ensure each field contains only string values, except for empty fields which should be empty strings ("") or as specified. Do not introduce line breaks inside fields unless escaped (use \\n).

Here is the JSON batch of raw records to parse:
`;

/**
 * Retries an async operation with exponential backoff
 */
async function retry<T>(fn: () => Promise<T>, retries = 3, delay = 1000): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (retries <= 0) throw error;
    console.warn(`AI request failed. Retrying in ${delay}ms... (Retries left: ${retries})`, error);
    await new Promise((resolve) => setTimeout(resolve, delay));
    return retry(fn, retries - 1, delay * 2);
  }
}

/**
 * Processes a batch of raw CSV records using Gemini AI
 */
async function processWithGemini(records: RawRecord[], apiKey: string, modelName = 'gemini-1.5-flash'): Promise<AIResponse> {
  const genAI = new GoogleGenerativeAI(apiKey);
  // gemini-1.5-flash supports structured json output
  const model = genAI.getGenerativeModel({
    model: modelName,
    generationConfig: {
      responseMimeType: 'application/json',
    },
  });

  const prompt = `${SYSTEM_PROMPT}\n${JSON.stringify(records, null, 2)}`;
  
  const result = await model.generateContent(prompt);
  const responseText = result.response.text();
  
  try {
    const parsed: AIResponse = JSON.parse(responseText);
    return {
      extracted: parsed.extracted || [],
      skipped: parsed.skipped || [],
    };
  } catch (e) {
    console.error('Failed to parse Gemini JSON response:', responseText);
    throw new Error('Gemini returned an invalid JSON structure: ' + e);
  }
}

/**
 * Processes a batch of raw CSV records using OpenAI
 */
async function processWithOpenAI(records: RawRecord[], apiKey: string, modelName = 'gpt-4o-mini'): Promise<AIResponse> {
  const openai = new OpenAI({ apiKey });

  const prompt = `${SYSTEM_PROMPT}\n${JSON.stringify(records, null, 2)}`;

  const response = await openai.chat.completions.create({
    model: modelName,
    messages: [
      {
        role: 'system',
        content: 'You are a structured data extractor. You must output valid JSON matching the requested schema.',
      },
      {
        role: 'user',
        content: prompt,
      },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.2,
  });

  const responseText = response.choices[0]?.message?.content || '{}';

  try {
    const parsed: AIResponse = JSON.parse(responseText);
    return {
      extracted: parsed.extracted || [],
      skipped: parsed.skipped || [],
    };
  } catch (e) {
    console.error('Failed to parse OpenAI JSON response:', responseText);
    throw new Error('OpenAI returned an invalid JSON structure: ' + e);
  }
}

/**
 * Fallback parser to use when no API key is provided (mock/rule-based engine)
 * This allows the app to be tested offline or without active LLM keys.
 */
export function processWithMockEngine(records: RawRecord[]): AIResponse {
  const extracted: CRMRecord[] = [];
  const skipped: SkippedRecord[] = [];

  for (const raw of records) {
    // Look for fields that resemble email
    let email = '';
    let mobile = '';
    let countryCode = '';
    let name = '';
    let company = '';
    let city = '';
    let state = '';
    let country = '';
    let createdAt = '';
    let leadOwner = '';
    let crmStatus: CRMRecord['crm_status'] = 'GOOD_LEAD_FOLLOW_UP';
    let data_source: CRMRecord['data_source'] = '';
    let description = '';
    const notes: string[] = [];

    // Simple heuristic matching
    for (const [key, val] of Object.entries(raw)) {
      const cleanKey = key.toLowerCase().trim().replace(/[\s_-]/g, '');
      const cleanVal = (val || '').toString().trim();

      if (!cleanVal) continue;

      if (cleanKey.includes('company') || cleanKey.includes('firm')) {
        company = cleanVal;
      } else if (cleanKey.includes('email') || cleanKey.includes('mail')) {
        // Split by common delimiters to check for multiple emails
        const emailParts = cleanVal.split(/[;,|\n]/).map(p => p.trim()).filter(Boolean);
        if (emailParts.length > 0) {
          if (!email) {
            email = emailParts[0];
          } else {
            notes.push(`Extra Email: ${emailParts[0]}`);
          }
          // Push any additional split emails to notes
          for (let pIdx = 1; pIdx < emailParts.length; pIdx++) {
            notes.push(`Extra Email: ${emailParts[pIdx]}`);
          }
        }
      } else if (cleanKey.includes('phone') || cleanKey.includes('mobile') || cleanKey.includes('contact') || cleanKey.includes('tel')) {
        // Split by common delimiters to check for multiple phone numbers
        const phoneParts = cleanVal.split(/[;,|\n]/).map(p => p.trim()).filter(Boolean);
        if (phoneParts.length > 0) {
          const primaryPhone = phoneParts[0];
          
          if (!mobile) {
            // parse primary phone
            if (primaryPhone.startsWith('+')) {
              const spaceIdx = primaryPhone.indexOf(' ');
              if (spaceIdx > 0) {
                countryCode = primaryPhone.substring(0, spaceIdx);
                mobile = primaryPhone.substring(spaceIdx + 1).replace(/[^0-9]/g, '');
              } else if (primaryPhone.length > 10) {
                countryCode = primaryPhone.substring(0, primaryPhone.length - 10);
                mobile = primaryPhone.substring(primaryPhone.length - 10);
              } else {
                mobile = primaryPhone;
              }
            } else {
              mobile = primaryPhone.replace(/[^0-9]/g, '');
            }
          } else {
            notes.push(`Extra Phone: ${primaryPhone}`);
          }

          // Push any additional split phones to notes
          for (let pIdx = 1; pIdx < phoneParts.length; pIdx++) {
            notes.push(`Extra Phone: ${phoneParts[pIdx]}`);
          }
        }
      } else if (cleanKey.includes('name') || cleanKey === 'lead') {
        name = name ? `${name} ${cleanVal}` : cleanVal;
      } else if (cleanKey.includes('city') || cleanKey.includes('town')) {
        city = cleanVal;
      } else if (cleanKey.includes('state') || cleanKey.includes('region')) {
        state = cleanVal;
      } else if (cleanKey.includes('country')) {
        country = cleanVal;
      } else if (cleanKey.includes('date') || cleanKey.includes('created') || cleanKey.includes('time')) {
        createdAt = cleanVal;
      } else if (cleanKey.includes('owner') || cleanKey.includes('assigned')) {
        leadOwner = cleanVal;
      } else if (cleanKey.includes('status')) {
        const lowerVal = cleanVal.toLowerCase();
        if (lowerVal.includes('sale') || lowerVal.includes('done') || lowerVal.includes('won') || lowerVal.includes('close')) {
          crmStatus = 'SALE_DONE';
        } else if (lowerVal.includes('busy') || lowerVal.includes('not connect') || lowerVal.includes('no answer') || lowerVal.includes('retry')) {
          crmStatus = 'DID_NOT_CONNECT';
        } else if (lowerVal.includes('bad') || lowerVal.includes('junk') || lowerVal.includes('not interest') || lowerVal.includes('fake')) {
          crmStatus = 'BAD_LEAD';
        } else {
          crmStatus = 'GOOD_LEAD_FOLLOW_UP';
        }
      } else if (cleanKey.includes('source') || cleanKey.includes('campaign')) {
        const lowerVal = cleanVal.toLowerCase();
        if (lowerVal.includes('demand')) data_source = 'leads_on_demand';
        else if (lowerVal.includes('meridian')) data_source = 'meridian_tower';
        else if (lowerVal.includes('eden')) data_source = 'eden_park';
        else if (lowerVal.includes('varah')) data_source = 'varah_swamy';
        else if (lowerVal.includes('sarjapur')) data_source = 'sarjapur_plots';
      } else if (cleanKey.includes('note') || cleanKey.includes('remark') || cleanKey.includes('comment')) {
        notes.push(cleanVal);
      } else if (cleanKey.includes('desc') || cleanKey.includes('detail')) {
        description = cleanVal;
      } else {
        notes.push(`${key}: ${cleanVal}`);
      }
    }

    // Enforce skip rules
    if (!email && !mobile) {
      skipped.push({
        raw_record: raw,
        reason: 'Mock Engine: Missing both email and mobile number',
      });
      continue;
    }

    // Default dates if missing or invalid
    if (!createdAt || isNaN(Date.parse(createdAt))) {
      createdAt = new Date().toISOString().replace('T', ' ').substring(0, 19);
    }

    extracted.push({
      created_at: createdAt,
      name: name || 'Unknown Lead',
      email,
      country_code: countryCode || '+91',
      mobile_without_country_code: mobile,
      company,
      city,
      state,
      country,
      lead_owner: leadOwner || 'system@groweasy.ai',
      crm_status: crmStatus,
      crm_note: notes.join('; '),
      data_source: data_source,
      possession_time: raw.possession_time || '',
      description: description || raw.description || '',
    });
  }

  return { extracted, skipped };
}

/**
 * Standard endpoint function to process batches
 */
export async function processBatch(
  records: RawRecord[],
  config: AIConfig
): Promise<AIResponse> {
  const provider = config.provider;
  const apiKey = config.apiKey || (provider === 'gemini' ? process.env.GEMINI_API_KEY : process.env.OPENAI_API_KEY);

  // If no API Key is provided, fallback to the Mock heuristic engine so the application works out-of-the-box.
  if (!apiKey) {
    console.info(`[AI Processing] No API Key provided for ${provider}. Falling back to Rule-Based Heuristic Engine.`);
    // Adding a tiny delay to simulate network latency for better UX feel in loading screens
    await new Promise((resolve) => setTimeout(resolve, 800));
    return processWithMockEngine(records);
  }

  return retry(async () => {
    if (provider === 'openai') {
      return await processWithOpenAI(records, apiKey, config.model);
    } else {
      return await processWithGemini(records, apiKey, config.model);
    }
  });
}
