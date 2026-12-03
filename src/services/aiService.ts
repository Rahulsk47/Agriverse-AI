import { apiRequest } from '../lib/apiClient';
import { FarmSuggestionItem } from '../types/agriverse';

export interface AiChatResponse {
  reply: string;
  language: 'en' | 'kn' | 'hi';
  isSimulatedDemo: boolean;
  citations: string[];
  safetyDisclaimer: string;
  conversationId: string;
}

export const aiService = {
  async sendChatPrompt(params: {
    farmId: string;
    fieldId?: string;
    conversationId?: string;
    prompt: string;
    language: 'en' | 'kn' | 'hi';
    farmContext?: Record<string, unknown>;
  }): Promise<AiChatResponse> {
    return await apiRequest<AiChatResponse>('/ai/chat', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  },

  async getRecommendations(farmId: string): Promise<FarmSuggestionItem[]> {
    return await apiRequest<FarmSuggestionItem[]>(`/farms/${farmId}/ai/recommendations`);
  },
};
