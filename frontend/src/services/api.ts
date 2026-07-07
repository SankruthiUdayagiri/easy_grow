const API_URL = typeof window !== 'undefined' ? '' : (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000');

export interface AIConfig {
  provider: 'gemini' | 'openai';
  apiKey?: string;
  model?: string;
  batchSize: number;
}

// Upload raw CSV file to backend to extract columns and initial preview rows
export async function uploadCSV(file: File) {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(`${API_URL}/api/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.error || 'Failed to upload and parse CSV file');
  }

  return await res.json();
}

// Post batch import request and read response stream line-by-line for real-time progress updates
export async function importLeads(
  records: any[],
  config: AIConfig,
  onProgress: (progress: any) => void,
  onCompleted: (results: any) => void,
  onError: (errorMsg: string) => void
) {
  try {
    const response = await fetch(`${API_URL}/api/import`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        records,
        aiConfig: {
          provider: config.provider,
          apiKey: config.apiKey || undefined,
          model: config.model || undefined,
        },
        batchSize: config.batchSize,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to start lead import pipeline');
    }

    if (!response.body) {
      throw new Error('Streaming response body is unavailable');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || ''; // Buffer the last split line in case it is incomplete

      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const chunk = JSON.parse(line);
          if (chunk.type === 'progress') {
            onProgress(chunk.data);
          } else if (chunk.type === 'completed') {
            onCompleted(chunk.data);
          } else if (chunk.type === 'error') {
            throw new Error(chunk.message || 'Error occurred in stream pipeline');
          }
        } catch (e) {
          console.error('Failed to parse stream chunk:', line, e);
        }
      }
    }
  } catch (err: any) {
    console.error('Import connection error:', err);
    onError(err.message || 'A network error occurred during import processing.');
  }
}
