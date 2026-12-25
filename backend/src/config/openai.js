import OpenAI from 'openai';
import env from './env.js';

let cachedClient = null;

export const isOpenAIConfigured = () => Boolean(env.openaiApiKey && env.openaiApiKey.trim().length > 0);

export const getOpenAIClient = () => {
  if (!isOpenAIConfigured()) {
    return null;
  }
  if (!cachedClient) {
    cachedClient = new OpenAI({
      apiKey: env.openaiApiKey,
    });
  }
  return cachedClient;
};

