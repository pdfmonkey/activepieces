import { createAction, Property } from '@activepieces/pieces-framework';
import { pdfmonkeyAuth, makeClient, type Document } from '../common';
import { propsValidation } from '@activepieces/pieces-common';
import { z } from 'zod';

const props = {
	documentId: Property.ShortText({
		displayName: 'Document ID',
		description: 'The ID of the document to retrieve.',
		required: true,
	}),
};

export const findDocumentAction = createAction({
	auth: pdfmonkeyAuth,
	name: 'findDocument',
	displayName: 'Find Document',
	description: 'Retrieve a document by its ID.',
	props,
	run: async (context): Promise<Document> => {
		await propsValidation.validateZod(context.propsValue, {
			documentId: z.string().uuid(),
		});

		const client = makeClient(context.auth.secret_text);
		return client.getDocument(context.propsValue.documentId);
	},
});
