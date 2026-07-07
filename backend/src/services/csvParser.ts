import { Readable } from 'stream';
import csvParser from 'csv-parser';

// Parse raw CSV buffer using the stream-based 'csv-parser' library
export function parseCSV(buffer: Buffer): Promise<any[]> {
  return new Promise((resolve, reject) => {
    const results: any[] = [];
    const stream = Readable.from(buffer);

    stream
      .pipe(csvParser())
      .on('data', (data) => {
        // Trim whitespace from keys and values to clean up messy CSV cell outputs
        const cleanedData: any = {};
        for (const [key, val] of Object.entries(data)) {
          cleanedData[key.trim()] = (val as string).trim();
        }
        results.push(cleanedData);
      })
      .on('end', () => resolve(results))
      .on('error', (err) => reject(err));
  });
}
