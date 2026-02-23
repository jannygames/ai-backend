import {
  Body,
  Controller,
  HttpException,
  HttpStatus,
  Logger,
  Post,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { ApiError } from '@google/genai';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiInternalServerErrorResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { GeminiService } from '../gemini/gemini.service';
import { ChatRequestDto } from './dto/chat-request.dto';

@ApiTags('chat')
@Controller('chat')
export class ChatController {
  private readonly logger = new Logger(ChatController.name);

  constructor(private readonly geminiService: GeminiService) {}

  @Post('stream')
  @ApiOperation({
    summary: 'Stream a chat completion from Gemini.',
    description:
      'Accepts a user message and streams back an SSE (`text/event-stream`) of token chunks from Gemini.',
  })
  @ApiBody({ type: ChatRequestDto })
  @ApiOkResponse({
    description:
      'SSE stream of chat tokens. Each event is either `token`, `done`, or `error`.',
    content: {
      'text/event-stream': {
        schema: {
          type: 'string',
          example:
            'event: token\\ndata: {\"text\":\"Hello\"}\\n\\n' +
            'event: done\\ndata: {}\\n\\n',
        },
      },
    },
  })
  @ApiBadRequestResponse({
    description: 'Validation error in the request body.',
  })
  @ApiInternalServerErrorResponse({
    description: 'Unexpected error calling Gemini or streaming response.',
  })
  async streamChat(
    @Body() body: ChatRequestDto,
    @Res() res: Response,
  ): Promise<void> {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const sendEvent = (event: string, data: unknown) => {
      res.write(`event: ${event}\n`);
      res.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    try {
      for await (const chunk of this.geminiService.streamChat({
        userMessage: body.message,
        systemPrompt: body.systemPrompt,
        temperature: body.temperature,
        model: body.model,
      })) {
        sendEvent('token', { text: chunk });
      }

      sendEvent('done', {});
    } catch (error) {
      const err = error as Error;
      this.logger.error('Failed to stream chat response', err);

      let status = HttpStatus.INTERNAL_SERVER_ERROR;
      let message = 'AI service is temporarily unavailable.';

      if (error instanceof ApiError) {
        const apiError = error as ApiError;
        status =
          apiError.status === 401
            ? HttpStatus.UNAUTHORIZED
            : HttpStatus.BAD_GATEWAY;
        message = apiError.message;
      }

      sendEvent('error', { message, status });

      throw new HttpException(message, status);
    } finally {
      res.end();
    }
  }
}

