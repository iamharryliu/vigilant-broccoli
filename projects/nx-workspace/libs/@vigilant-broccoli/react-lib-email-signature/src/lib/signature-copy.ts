import { SignatureProfileField } from './signature-profile';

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
  profileSaving: string;
  profileSaved: string;
  profileSaveFailed: string;
  profileFields: Record<SignatureProfileField, string>;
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
  profileSaving: 'Saving…',
  profileSaved: 'Saved',
  profileSaveFailed: 'Not saved, edit a field to retry',
  profileFields: {
    fullName: 'Full name',
    title: 'Job title',
    email: 'Email',
    phone: 'Phone number',
    website: 'Personal website',
    linkedin: 'LinkedIn URL',
    github: 'GitHub URL',
    calendar: 'Calendar URL',
  },
};
