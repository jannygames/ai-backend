import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';

interface StreamChatOptions {
  userMessage: string;
  systemPrompt?: string;
  temperature?: number;
  model?: string;
}

@Injectable()
export class GeminiService {
  private readonly logger = new Logger(GeminiService.name);

  private readonly client: GoogleGenAI;
  private readonly modelName: string;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY');

    if (!apiKey) {
      throw new Error('GEMINI_API_KEY environment variable is not set');
    }

    this.modelName =
      this.configService.get<string>('GEMINI_MODEL') ?? 'gemini-3-flash-preview';

    this.client = new GoogleGenAI({ apiKey });
  }

  async *streamChat({
    userMessage,
    systemPrompt,
    temperature,
    model,
  }: StreamChatOptions): AsyncGenerator<string, void, void> {
    try {
      const prompt = systemPrompt
        ? `${systemPrompt.trim()}\n\nUser: ${userMessage}`
        : userMessage;

      const stream = await this.client.models.generateContentStream({
        model: model ?? this.modelName,
        contents: prompt,
        ...(typeof temperature === 'number'
          ? {
              config: {
                temperature,
              },
            }
          : {}),
      });

      for await (const chunk of stream) {
        const text = chunk.text;

        if (text) {
          yield text;
        }
      }
    } catch (error) {
      this.logger.error('Error while streaming from Gemini', error as Error);
      throw error;
    }
  }
}
