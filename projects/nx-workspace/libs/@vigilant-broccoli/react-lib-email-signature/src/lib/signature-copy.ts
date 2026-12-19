export type SignatureManagerCopy = {
  listTitle: string;
  emptyMessage: string;
  createTitle: string;
  createDescription: string;
  updateTitle: string;
  updateDescription: string;
  labelField: string;
  templatePlaceholder: string;
  save: string;
  add: string;
  selectedBadge: string;
  presetTab: string;
  customTab: string;
  preview: string;
  previewEmpty: string;
};

export const DEFAULT_SIGNATURE_MANAGER_COPY: SignatureManagerCopy = {
  listTitle: 'Signatures',
  emptyMessage: 'No signatures yet.',
  createTitle: 'Add Signature',
  createDescription: 'Choose a preset signature or paste custom HTML.',
  updateTitle: 'Update Signature',
  updateDescription: 'Edit the signature template.',
  labelField: 'Label',
  templatePlaceholder: 'Paste signature HTML here...',
  save: 'Save',
  add: 'Add Signature',
  selectedBadge: 'Selected',
  presetTab: 'Preset',
  customTab: 'Custom HTML',
  preview: 'Preview',
  previewEmpty: 'Choose a preset or enter HTML to see a preview.',
};
