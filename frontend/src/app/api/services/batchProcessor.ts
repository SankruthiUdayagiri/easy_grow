import { RawRecord, AIConfig, AIResponse, mapWithGemini, mapWithOpenAI, mapWithHeuristic } from './aiMapper';

// Retry wrapper with exponential backoff for handling LLM rate limits
async function retry<T>(fn: () => Promise<T>, retries = 3, delay = 1000): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (retries <= 0) throw error;
    console.warn(`[Batch Processor] API request failed. Retrying in ${delay}ms... (Retries left: ${retries})`, error);
    await new Promise((resolve) => setTimeout(resolve, delay));
    return retry(fn, retries - 1, delay * 2);
  }
}

// Processes a single batch of records by routing to the selected LLM provider
export async function processBatch(records: RawRecord[], config: AIConfig): Promise<AIResponse> {
  const provider = config.provider;
  const apiKey = config.apiKey || (provider === 'gemini' ? process.env.GEMINI_API_KEY : process.env.OPENAI_API_KEY);

  // Fallback to offline rule-based heuristic mapping if no API keys are configured
  if (!apiKey) {
    console.info(`[AI Processing] No API Key provided for ${provider}. Falling back to Rule-Based Heuristic Engine.`);
    // Add small simulated latency for visual UX loading effect
    await new Promise((resolve) => setTimeout(resolve, 600));
    return mapHeuristicBatch(records);
  }

  return retry(async () => {
    if (provider === 'openai') {
      return await mapWithOpenAI(records, apiKey, config.model);
    } else {
      return await mapWithGemini(records, apiKey, config.model);
    }
  });
}

// Wraps heuristic execution in a promise to keep batch processor signatures standard
export async function mapHeuristicBatch(records: RawRecord[]): Promise<AIResponse> {
  return mapWithHeuristic(records);
}
