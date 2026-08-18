import {
  assertNotNullOrUndefined,
  createTrigger,
  TriggerStrategy,
} from '@activepieces/pieces-framework';
import {
  pdfmonkeyAuth,
  makeClient,
  workspaceIdDropdown,
  templateIdsDropdown,
  type DocumentCard,
  parseDocumentFields,
  WEBHOOK_EVENTS,
} from '../common';

const WEBHOOK_TRIGGER_KEY = 'pdfmonkey_webhook_generated_id';

const props = {
  workspaceId: workspaceIdDropdown({
    displayName: 'Workspace',
    description: 'The workspace to watch for generated documents.',
    required: true,
  }),

  templateIds: templateIdsDropdown({
    displayName: 'Templates',
    description: 'Only trigger for documents generated from these templates. Leave empty to watch all templates.',
    required: false,
  }),
};

export const documentGeneratedTrigger = createTrigger({
  auth: pdfmonkeyAuth,
  name: 'documentGenerated',
  displayName: 'Document Generated',
  description: 'Triggers when a document has been generated successfully.',
  props,
  type: TriggerStrategy.WEBHOOK,

  async onEnable(context) {
    const { auth, propsValue, webhookUrl, store } = context;
    const { workspaceId, templateIds } = propsValue;

    assertNotNullOrUndefined(workspaceId, 'workspaceId');

    const client = makeClient(auth.secret_text);
    const restHook = await client.registerWebhook(
      WEBHOOK_EVENTS.GENERATION_SUCCESS,
      webhookUrl,
      workspaceId,
      templateIds,
    );

    await store.put<string>(WEBHOOK_TRIGGER_KEY, restHook.id);
  },

  async onDisable(context) {
    const { auth, store } = context;
    const webhookId = await store.get<string>(WEBHOOK_TRIGGER_KEY);

    if (webhookId) {
      try {
        const client = makeClient(auth.secret_text);
        await client.unregisterWebhook(webhookId);
      } catch (error) {
        console.warn(`Warning: Failed to delete webhook ${webhookId}:`, error);
      } finally {
        await store.delete(WEBHOOK_TRIGGER_KEY);
      }
    }
  },

  async run(context) {
    const body = context.payload.body as { document: DocumentCard };
    const documentCard = parseDocumentFields(body.document);

    return [documentCard];
  },

  sampleData: {
    app_id: 'c2b67b84-4aac-49ea-bed8-69a15d7a65d3',
    created_at: '2022-04-07T11:01:38.201+02:00',
    document_template_id: '96611e9e-ab03-4ac3-8551-1b485210c892',
    document_template_identifier: 'My Awesome Template',
    download_url:
      'https://pdfmonkey.s3.eu-west-1.amazonaws.com/production/backend/document/11475e57-0334-4ad5-8896-9462a2243957/my-test-document.pdf?...',
    failure_cause: null,
    filename: 'my-test-document.pdf',
    id: '11475e57-0334-4ad5-8896-9462a2243957',
    meta: '{ "_filename": "my-test-document.pdf" }',
    output_type: 'pdf',
    parsed_meta: { _filename: 'my-test-document.pdf' },
    public_share_link:
      'https://files.pdfmonkey.io/share/5cea8c37-d130-4c19-9e11-72be2293c82b/my-test-document.pdf',
    status: 'success',
    updated_at: '2025-10-03T11:12:56.023+02:00',
  },
});
