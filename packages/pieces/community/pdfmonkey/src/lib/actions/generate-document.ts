import {
  assertNotNullOrUndefined,
  createAction,
  ExecutionType,
  Property,
  Store,
} from '@activepieces/pieces-framework';
import { propsValidation } from '@activepieces/pieces-common';
import { z } from 'zod';
import {
  type DocumentCard,
  makeClient,
  parseDocumentFields,
  PLATFORM_NAME,
  pdfmonkeyAuth,
  templateIdDropdown,
  WEBHOOK_EVENTS,
  workspaceIdDropdown,
} from '../common';

const WEBHOOK_STORE_KEY = 'pdfmonkey_temp_webhook_id';

const props = {
  workspaceId: workspaceIdDropdown({
    displayName: 'Workspace',
    description: 'The workspace that owns the template.',
    required: true,
  }),
  templateId: templateIdDropdown({
    displayName: 'Template',
    description: 'The template used to generate the document.',
    required: true,
  }),
  payload: Property.Json({
    displayName: 'Payload',
    description: 'The data used to populate the template, as a JSON object.',
    required: true,
  }),
  meta: Property.Json({
    displayName: 'Meta',
    description: 'Optional metadata to attach to the document, as a JSON object. Use `_filename` to set a custom file name.',
    required: false,
  }),
  fileName: Property.ShortText({
    displayName: 'Custom File Name',
    required: false,
  }),
};

async function cleanupWebhook(
  apiKey: string,
  store: Store,
  runId: string,
): Promise<void> {
  const webhookIdKey = `${WEBHOOK_STORE_KEY}_${runId}`;
  const webhookId = await store.get<string>(webhookIdKey);

  if (webhookId) {
    const client = makeClient(apiKey);
    try {
      await client.unregisterWebhook(webhookId);
    } finally {
      await store.delete(webhookIdKey);
    }
  }
}

export const generateDocumentAction = createAction({
  auth: pdfmonkeyAuth,
  name: 'generateDocument',
  displayName: 'Generate Document',
  description: 'Generate a document from a template and wait until it has finished generating.',
  props,
  async run(context) {
    const apiKey = context.auth.secret_text;

    if (context.executionType === ExecutionType.BEGIN) {
      await propsValidation.validateZod(context.propsValue, {
        templateId: z.string().uuid(),
        payload: z.record(z.string(), z.unknown()),
        meta: z.record(z.string(), z.unknown()).optional(),
        fileName: z.string().optional(),
      });

      const { workspaceId, templateId, payload, meta, fileName } =
        context.propsValue;

      assertNotNullOrUndefined(workspaceId, 'workspaceId');
      assertNotNullOrUndefined(templateId, 'templateId');

      const waitpoint = await context.run.createWaitpoint({ type: 'WEBHOOK' });

      const client = makeClient(apiKey);
      const restHook = await client.registerWebhook(
        `${WEBHOOK_EVENTS.GENERATION_SUCCESS},${WEBHOOK_EVENTS.GENERATION_FAILED}`,
        waitpoint.resumeUrl,
        workspaceId,
        undefined,
        `${PLATFORM_NAME} Resume`,
      );

      await context.store.put<string>(
        `${WEBHOOK_STORE_KEY}_${context.run.id}`,
        restHook.id,
      );

      const metaPayload: Record<string, unknown> = { ...(meta ?? {}) };
      if (fileName) {
        metaPayload['_filename'] = fileName;
      }

      const document = await client.createDocument({
        templateId,
        documentPayload: { ...payload },
        metaPayload,
      });

      context.run.waitForWaitpoint(waitpoint.id);

      return document;
    }

    await cleanupWebhook(apiKey, context.store, context.run.id);

    const webhookBody = context.resumePayload.body as { document: DocumentCard };

    return parseDocumentFields(webhookBody.document);
  },
});
