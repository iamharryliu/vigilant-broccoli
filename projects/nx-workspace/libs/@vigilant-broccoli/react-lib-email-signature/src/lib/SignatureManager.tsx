'use client';

import { Dispatch, SetStateAction, useContext, useMemo, useState } from 'react';
import { Code, Eye, LayoutTemplate } from 'lucide-react';
import {
  Badge,
  Button,
  Input,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  Text,
} from '@vigilant-broccoli/react-lib';
import {
  CRUDFormProps,
  CRUDItemList,
} from '@vigilant-broccoli/react-lib-crud-list';
import { FORM_TYPE } from '@vigilant-broccoli/common-js';
import {
  DEMO_RECIPIENT,
  PRESET_TEMPLATES,
  SignatureRecipient,
  SignatureTemplate,
} from './signature-template';
import {
  DEFAULT_SIGNATURE_MANAGER_COPY,
  SignatureManagerCopy,
} from './signature-copy';
import { SignaturePreview } from './SignaturePreview';
import { SignatureManagerContext } from './signature-manager-context';
import { SignatureProfile } from './signature-profile';

const FORM_TAB_PRESET = 'preset';
const FORM_TAB_CUSTOM = 'custom';
const FORM_TAB_PREVIEW = 'preview';
const TAB_ICON_SIZE = 16;
const PENDING_ID_PREFIX = 'pending-';
// The form holds a preset list and a live preview, which is cramped at the
// shared 600px dialog width, so it fills the viewport on desktop the way
// FULL_SCREEN_ON_MOBILE_DIALOG_CLASS does on mobile.
const DIALOG_DESKTOP_CLASS =
  'md:!fixed md:!flex md:!flex-col md:!inset-2 md:!m-0 md:!h-[calc(100dvh-1rem)] md:!max-h-[calc(100dvh-1rem)] md:!w-[calc(100vw-1rem)] md:!max-w-none md:!translate-x-0 md:!translate-y-0 md:!rounded-lg md:!overflow-hidden';

const DEFAULT_FORM: SignatureTemplate = { id: '', label: '', template: '' };

const findPresetByTemplate = (template: string) =>
  PRESET_TEMPLATES.find(preset => preset.template === template);

const isPresetLabel = (label: string) =>
  PRESET_TEMPLATES.some(preset => preset.label === label);

const SignatureForm = ({
  formType,
  initialFormValues,
  submitHandler,
}: CRUDFormProps<SignatureTemplate>) => {
  const { copy, recipient, profile } = useContext(SignatureManagerContext);
  const [label, setLabel] = useState(initialFormValues.label);
  const [template, setTemplate] = useState(initialFormValues.template);
  const [submitting, setSubmitting] = useState(false);
  const [formTab, setFormTab] = useState(
    initialFormValues.template &&
      !findPresetByTemplate(initialFormValues.template)
      ? FORM_TAB_CUSTOM
      : FORM_TAB_PRESET,
  );

  const selectedPresetId = findPresetByTemplate(template)?.id;

  const selectPreset = (preset: SignatureTemplate) => {
    setTemplate(preset.template);
    if (!label.trim() || isPresetLabel(label)) setLabel(preset.label);
  };

  // The owner reports failures (e.g. a toast); keeping the dialog open lets
  // the user retry without retyping.
  const submit = async () => {
    setSubmitting(true);
    try {
      await submitHandler({ ...initialFormValues, label, template }, formType);
    } catch {
      setSubmitting(false);
    }
  };

  const previewContent = template.trim() ? (
    <SignaturePreview
      template={template}
      recipient={recipient}
      profile={profile}
    />
  ) : (
    <Text size="1" color="gray">
      {copy.previewEmpty}
    </Text>
  );

  // Desktop splits the dialog: the form on the left half and the live preview
  // centered in the right half. On mobile the preview is a third tab instead.
  return (
    <div className="mt-3 flex flex-col gap-3 md:min-h-0 md:flex-1">
      <div className="flex flex-col md:min-h-0 md:flex-1 md:flex-row md:gap-6">
        <div className="flex flex-col gap-3 md:min-h-0 md:w-1/2">
          <div>
            <Text size="1" weight="medium" as="p" mb="1">
              {copy.labelField}
            </Text>
            <Input
              placeholder={copy.labelField}
              value={label}
              onChange={e => setLabel(e.target.value)}
            />
          </div>
          <Tabs
            value={formTab}
            onValueChange={setFormTab}
            className="flex flex-col gap-2 md:min-h-0 md:flex-1"
          >
            <TabsList className="w-full">
              <TabsTrigger className="flex-1 gap-2" value={FORM_TAB_PRESET}>
                <LayoutTemplate size={TAB_ICON_SIZE} />
                {copy.presetTab}
              </TabsTrigger>
              <TabsTrigger className="flex-1 gap-2" value={FORM_TAB_CUSTOM}>
                <Code size={TAB_ICON_SIZE} />
                {copy.customTab}
              </TabsTrigger>
              <TabsTrigger
                className="flex-1 gap-2 md:hidden"
                value={FORM_TAB_PREVIEW}
              >
                <Eye size={TAB_ICON_SIZE} />
                {copy.preview}
              </TabsTrigger>
            </TabsList>
            <TabsContent
              value={FORM_TAB_PRESET}
              className="md:min-h-0 md:flex-1 md:data-[state=active]:flex md:data-[state=active]:flex-col"
            >
              <div className="flex flex-col gap-2 max-h-64 overflow-y-auto pr-1 md:max-h-none md:min-h-0 md:flex-1">
                {PRESET_TEMPLATES.map(preset => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => selectPreset(preset)}
                    className={`flex items-center justify-between gap-3 text-left border rounded-md p-3 transition-colors cursor-pointer ${
                      preset.id === selectedPresetId
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-950'
                        : 'border-gray-200 hover:border-gray-400 dark:border-gray-700'
                    }`}
                  >
                    <SignaturePreview
                      className="min-w-0 flex-1 overflow-hidden"
                      template={preset.template}
                      recipient={recipient}
                      profile={profile}
                    />
                    <Text size="1" weight="medium" className="shrink-0">
                      {preset.label}
                    </Text>
                  </button>
                ))}
              </div>
            </TabsContent>
            <TabsContent
              value={FORM_TAB_CUSTOM}
              className="md:min-h-0 md:flex-1 md:data-[state=active]:flex md:data-[state=active]:flex-col"
            >
              <Textarea
                placeholder={copy.templatePlaceholder}
                value={template}
                onChange={e => setTemplate(e.target.value)}
                rows={8}
                className="md:min-h-0 md:flex-1 md:resize-none"
              />
            </TabsContent>
            <TabsContent value={FORM_TAB_PREVIEW} className="md:hidden">
              <div className="min-h-16 py-4">{previewContent}</div>
            </TabsContent>
          </Tabs>
        </div>
        <div className="hidden min-w-0 items-center justify-center overflow-y-auto p-6 md:flex md:w-1/2">
          {previewContent}
        </div>
      </div>
      <div className="flex justify-end">
        <Button
          loading={submitting}
          disabled={!label.trim() || !template.trim()}
          onClick={submit}
        >
          {formType === FORM_TYPE.UPDATE ? copy.save : copy.add}
        </Button>
      </div>
    </div>
  );
};

const SignatureListItem = ({ item }: { item: SignatureTemplate }) => {
  const { copy, recipient, profile, selectedId } = useContext(
    SignatureManagerContext,
  );
  return (
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-2 mb-2">
        <Text weight="bold" size="2">
          {item.label}
        </Text>
        {item.id === selectedId && (
          <Badge color="green" size="1">
            {copy.selectedBadge}
          </Badge>
        )}
      </div>
      <SignaturePreview
        template={item.template}
        recipient={recipient}
        profile={profile}
      />
    </div>
  );
};

export type SignatureManagerProps = {
  templates: SignatureTemplate[];
  setTemplates: Dispatch<SetStateAction<SignatureTemplate[]>>;
  selectedId: string;
  // Clicking a card selects it; the owner applies the selection (e.g. pushes
  // it to the mail provider) and reports success or failure itself.
  selectTemplate: (template: SignatureTemplate) => Promise<void>;
  createTemplate: (form: SignatureTemplate) => Promise<SignatureTemplate>;
  updateTemplate: (
    item: SignatureTemplate,
  ) => Promise<SignatureTemplate | void>;
  deleteTemplate: (id: string) => Promise<void>;
  // Fills `{{name}}` and `{{email}}` in previews.
  recipient?: SignatureRecipient;
  // Contact details that fill `{{phone}}`, `{{website}}` and the other profile
  // placeholders in previews; `SignatureProfileForm` edits them.
  profile?: SignatureProfile;
  copy?: Partial<SignatureManagerCopy>;
};

export const SignatureManager = ({
  templates,
  setTemplates,
  selectedId,
  selectTemplate,
  createTemplate,
  updateTemplate,
  deleteTemplate,
  recipient = DEMO_RECIPIENT,
  profile,
  copy,
}: SignatureManagerProps) => {
  const mergedCopy = useMemo(
    () => ({ ...DEFAULT_SIGNATURE_MANAGER_COPY, ...copy }),
    [copy],
  );
  const context = useMemo(
    () => ({ copy: mergedCopy, recipient, profile, selectedId }),
    [mergedCopy, recipient, profile, selectedId],
  );
  const listCopy = {
    LIST: {
      TITLE: mergedCopy.listTitle,
      EMPTY_MESSAGE: mergedCopy.emptyMessage,
    },
    [FORM_TYPE.CREATE]: {
      TITLE: mergedCopy.createTitle,
      DESCRIPTION: mergedCopy.createDescription,
    },
    [FORM_TYPE.UPDATE]: {
      TITLE: mergedCopy.updateTitle,
      DESCRIPTION: mergedCopy.updateDescription,
    },
  };

  // CRUDItemList appends the resolved item, so the placeholder row is always
  // removed here, on success and on failure alike.
  const optimisticCreate = async (form: SignatureTemplate) => {
    const pendingId = `${PENDING_ID_PREFIX}${Date.now()}`;
    setTemplates(prev => [...prev, { ...form, id: pendingId }]);
    try {
      return await createTemplate(form);
    } finally {
      setTemplates(prev => prev.filter(item => item.id !== pendingId));
    }
  };

  const optimisticUpdate = async (next: SignatureTemplate) => {
    const previous = templates.find(item => item.id === next.id);
    setTemplates(prev => prev.map(item => (item.id === next.id ? next : item)));
    try {
      return await updateTemplate(next);
    } catch (error) {
      if (previous)
        setTemplates(prev =>
          prev.map(item => (item.id === next.id ? previous : item)),
        );
      throw error;
    }
  };

  const optimisticDelete = async (id: string | number) => {
    const index = templates.findIndex(item => item.id === id);
    const previous = templates[index];
    setTemplates(prev => prev.filter(item => item.id !== id));
    try {
      await deleteTemplate(String(id));
    } catch (error) {
      if (previous)
        setTemplates(prev =>
          prev.some(item => item.id === id)
            ? prev
            : [...prev.slice(0, index), previous, ...prev.slice(index)],
        );
      throw error;
    }
  };

  return (
    <SignatureManagerContext.Provider value={context}>
      <CRUDItemList<SignatureTemplate>
        items={templates}
        setItems={setTemplates}
        createItem={optimisticCreate}
        createItemFormDefaultValues={DEFAULT_FORM}
        updateItem={optimisticUpdate}
        deleteItem={optimisticDelete}
        FormComponent={SignatureForm}
        ListItemComponent={SignatureListItem}
        copy={listCopy}
        isCards
        dialogClassName={DIALOG_DESKTOP_CLASS}
        showDialogCloseButton
        canShowEllipsis={item => !item.id.startsWith(PENDING_ID_PREFIX)}
        onItemClick={item => {
          if (item.id !== selectedId && !item.id.startsWith(PENDING_ID_PREFIX))
            void selectTemplate(item);
        }}
      />
    </SignatureManagerContext.Provider>
  );
};
