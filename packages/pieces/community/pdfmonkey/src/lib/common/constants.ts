export const BASE_URL = 'https://api.pdfmonkey.io/api/v1';

export const PLATFORM_NAME = 'ActivePieces';

export const WEBHOOK_EVENTS = {
  GENERATION_SUCCESS: 'documents.generation.success',
  GENERATION_FAILED: 'documents.generation.failure',
} as const;

export const DOCUMENT_STATUS = {
  DRAFT: 'draft',
  FAILURE: 'failure',
  GENERATING: 'generating',
  PENDING: 'pending',
  SUCCESS: 'success',
} as const;
