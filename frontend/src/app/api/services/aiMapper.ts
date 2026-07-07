import { GoogleGenerativeAI } from '@google/generative-ai';
import OpenAI from 'openai';
import { CRM_PROMPT } from '../prompts/crmPrompt';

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

// Maps a single batch of records using Google Gemini API
export async function mapWithGemini(records: RawRecord[], apiKey: string, modelName = 'gemini-1.5-flash'): Promise<AIResponse> {
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: modelName,
    generationConfig: {
      responseMimeType: 'application/json',
    },
  });

  const prompt = `${CRM_PROMPT}\n${JSON.stringify(records, null, 2)}`;
  const result = await model.generateContent(prompt);
  const responseText = result.response.text();
  
  try {
    const parsed: AIResponse = JSON.parse(responseText);
    return {
      extracted: parsed.extracted || [],
      skipped: parsed.skipped || [],
    };
  } catch (e) {
    console.error('Failed to parse Gemini response:', responseText);
    throw new Error('Gemini response mapping invalid JSON: ' + e);
  }
}

// Maps a single batch of records using OpenAI API
export async function mapWithOpenAI(records: RawRecord[], apiKey: string, modelName = 'gpt-4o-mini'): Promise<AIResponse> {
  const openai = new OpenAI({ apiKey });
  const prompt = `${CRM_PROMPT}\n${JSON.stringify(records, null, 2)}`;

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
    console.error('Failed to parse OpenAI response:', responseText);
    throw new Error('OpenAI response mapping invalid JSON: ' + e);
  }
}

// Offline rule-based heuristic mapping fallback (used if no API keys are entered)
export function mapWithHeuristic(records: RawRecord[]): AIResponse {
  const extracted: CRMRecord[] = [];
  const skipped: SkippedRecord[] = [];

  for (const raw of records) {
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

    for (const [key, val] of Object.entries(raw)) {
      const cleanKey = key.toLowerCase().trim().replace(/[\s_-]/g, '');
      const cleanVal = (val || '').toString().trim();

      if (!cleanVal) continue;

      // Identify target fields based on common CSV headers
      if (cleanKey.includes('company') || cleanKey.includes('firm')) {
        company = cleanVal;
      } else if (cleanKey.includes('email') || cleanKey.includes('mail')) {
        const emailParts = cleanVal.split(/[;,|\n]/).map(p => p.trim()).filter(Boolean);
        if (emailParts.length > 0) {
          if (!email) {
            email = emailParts[0];
          } else {
            notes.push(`Extra Email: ${emailParts[0]}`);
          }
          for (let i = 1; i < emailParts.length; i++) {
            notes.push(`Extra Email: ${emailParts[i]}`);
          }
        }
      } else if (cleanKey.includes('phone') || cleanKey.includes('mobile') || cleanKey.includes('contact') || cleanKey.includes('tel')) {
        const phoneParts = cleanVal.split(/[;,|\n]/).map(p => p.trim()).filter(Boolean);
        if (phoneParts.length > 0) {
          const primaryPhone = phoneParts[0];
          
          if (!mobile) {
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

          for (let i = 1; i < phoneParts.length; i++) {
            notes.push(`Extra Phone: ${phoneParts[i]}`);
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

    // Skip leads that have neither email nor phone (validation step)
    if (!email && !mobile) {
      skipped.push({
        raw_record: raw,
        reason: 'Heuristic Engine: Missing both email and mobile number',
      });
      continue;
    }

    // Fallback date generation if empty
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
