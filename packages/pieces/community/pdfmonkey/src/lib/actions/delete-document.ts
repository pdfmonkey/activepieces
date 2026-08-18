import { createAction, Property } from '@activepieces/pieces-framework';
import { pdfmonkeyAuth, makeClient } from '../common';
import { propsValidation } from '@activepieces/pieces-common';
import { z } from 'zod';

const props = {
	documentId: Property.ShortText({
		displayName: 'Document ID',
		description: 'The ID of the document to delete.',
		required: true,
	}),
};

export const deleteDocumentAction = createAction({
	auth: pdfmonkeyAuth,
	name: 'deleteDocument',
	displayName: 'Delete Document',
	description: 'Delete a document by its ID.',
	props,
	run: async (context): Promise<{ deletedAt: string }> => {
		await propsValidation.validateZod(context.propsValue, {
			documentId: z.string().uuid(),
		});

		const client = makeClient(context.auth.secret_text);
		await client.deleteDocument({ documentId: context.propsValue.documentId });

		return { deletedAt: new Date().toISOString() };
	},
});
