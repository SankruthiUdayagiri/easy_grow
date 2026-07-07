import { NextRequest } from 'next/server';
import { db } from '../db';
import { processBatch } from '../services/batchProcessor';

export async function POST(req: NextRequest) {
  try {
    const { records, aiConfig, batchSize = 15 } = await req.json();

    if (!records || !Array.isArray(records)) {
      return new Response(JSON.stringify({ error: 'Missing or invalid records array' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const totalRecords = records.length;
    const totalBatches = Math.ceil(totalRecords / batchSize);
    const extractedResults: any[] = [];
    const skippedResults: any[] = [];

    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        try {
          for (let i = 0; i < totalBatches; i++) {
            const start = i * batchSize;
            const end = Math.min(start + batchSize, totalRecords);
            const batch = records.slice(start, end);

            const percent = Math.round(((i + 1) / totalBatches) * 100);
            
            // Send progress update
            const progressChunk = JSON.stringify({
              type: 'progress',
              data: {
                currentBatch: i + 1,
                totalBatches,
                percent,
                processedRecords: end,
                totalRecords,
              }
            }) + '\n';
            controller.enqueue(encoder.encode(progressChunk));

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

          // Save results to DB
          db.leads = [...db.leads, ...extractedResults];
          db.skipped = [...db.skipped, ...skippedResults];

          // Send completion update
          const completedChunk = JSON.stringify({
            type: 'completed',
            data: {
              totalImported: extractedResults.length,
              totalSkipped: skippedResults.length,
              extracted: extractedResults,
              skipped: skippedResults,
            }
          }) + '\n';
          controller.enqueue(encoder.encode(completedChunk));
          controller.close();

        } catch (error: any) {
          console.error('[Routes] Fatal error in import pipeline:', error);
          const errorChunk = JSON.stringify({
            type: 'error',
            message: 'Fatal error occurred during the import pipeline',
            details: error.message,
          }) + '\n';
          controller.enqueue(encoder.encode(errorChunk));
          controller.close();
        }
      }
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Transfer-Encoding': 'chunked',
      },
    });

  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message || 'Fatal error processing request.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
