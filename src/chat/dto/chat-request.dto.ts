import {
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export const CHAT_MODELS = [
  'gemini-2.5-flash-lite',
  'gemini-3-flash-preview',
  'gemini-2.5-flash',
] as const;

export class ChatRequestDto {
  @ApiProperty({
    description: 'User message to send to Gemini.',
    maxLength: 4000,
    example: 'Explain dependency injection in NestJS.',
  })
  @IsString()
  @MaxLength(4000)
  @IsNotEmpty()
  message!: string;

  @ApiPropertyOptional({
    description:
      'Optional system-level instruction that controls assistant behavior.',
    maxLength: 2000,
    example: 'You are a concise senior NestJS mentor.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  systemPrompt?: string;

  @ApiPropertyOptional({
    description: 'Sampling temperature; higher is more random.',
    minimum: 0,
    maximum: 1,
    example: 0.3,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  temperature?: number;

  @ApiPropertyOptional({
    description: 'Optional model identifier to use for this request.',
    enum: CHAT_MODELS,
    example: CHAT_MODELS[0],
  })
  @IsOptional()
  @IsString()
  @IsIn(CHAT_MODELS)
  model?: string;
}

