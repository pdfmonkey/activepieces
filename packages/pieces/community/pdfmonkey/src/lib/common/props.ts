import { Property } from '@activepieces/pieces-framework';
import { makeClient } from './client';
import { pdfmonkeyAuth } from './auth';

interface DropdownParams {
  description?: string;
  displayName: string;
  required: boolean;
}

const failure = (placeholder: string) => ({
  disabled: true,
  options: [],
  placeholder,
});

async function fetchTemplateOptions(secretText: string, workspaceId: string) {
  const client = makeClient(secretText);
  const templates = await client.getTemplateCards(workspaceId);
  return templates.map(({ identifier, id }) => ({
    label: identifier,
    value: id,
  }));
}

export const workspaceIdDropdown = (params: DropdownParams) =>
  Property.Dropdown({
    auth: pdfmonkeyAuth,
    displayName: params.displayName,
    description: params.description,
    required: params.required,
    refreshers: [],
    options: async ({ auth }) => {
      if (!auth) {
        return failure('Please connect your account first.');
      }

      try {
        const client = makeClient(auth.secret_text);
        const workspaces = await client.getWorkspaceCards();
        return {
          disabled: false,
          options: workspaces.map(({ identifier, id }) => ({
            label: identifier,
            value: id,
          })),
        };
      } catch {
        return failure('Error loading workspaces.');
      }
    },
  });

export const templateIdDropdown = (params: DropdownParams) =>
  Property.Dropdown({
    auth: pdfmonkeyAuth,
    displayName: params.displayName,
    description: params.description,
    required: params.required,
    refreshers: ['workspaceId'],
    options: async ({ auth, workspaceId }) => {
      if (!auth) {
        return failure('Please connect your account first.');
      }
      if (!workspaceId) {
        return failure('Please select a workspace first.');
      }

      try {
        return {
          disabled: false,
          options: await fetchTemplateOptions(
            auth.secret_text,
            workspaceId as string,
          ),
        };
      } catch {
        return failure('Error loading document templates.');
      }
    },
  });

export const templateIdsDropdown = (params: DropdownParams) =>
  Property.MultiSelectDropdown({
    auth: pdfmonkeyAuth,
    displayName: params.displayName,
    description: params.description,
    required: params.required,
    refreshers: ['workspaceId'],
    options: async ({ auth, workspaceId }) => {
      if (!auth) {
        return failure('Please connect your account first.');
      }
      if (!workspaceId) {
        return failure('Please select a workspace first.');
      }

      try {
        return {
          disabled: false,
          options: await fetchTemplateOptions(
            auth.secret_text,
            workspaceId as string,
          ),
        };
      } catch {
        return failure('Error loading document templates.');
      }
    },
  });
