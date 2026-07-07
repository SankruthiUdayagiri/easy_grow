import Papa from 'papaparse';

export function parseCSV(content: string): Promise<any[]> {
  return new Promise((resolve, reject) => {
    Papa.parse(content, {
      header: true,
      skipEmptyLines: 'greedy',
      complete: (results) => {
        // Clean headers and values by trimming them
        const cleaned = results.data.map((row: any) => {
          const cleanedRow: any = {};
          for (const [key, val] of Object.entries(row)) {
            if (key) {
              cleanedRow[key.trim()] = typeof val === 'string' ? val.trim() : val;
            }
          }
          return cleanedRow;
        });
        resolve(cleaned);
      },
      error: (err: any) => reject(err),
    });
  });
}
