import { useState } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Input,
} from '@vigilant-broccoli/react-lib';
import { useTranslation } from '../i18n';
import { DemoSection } from './DemoSection';

const SAVE_DELAY_MS = 1200;

export const DialogActionsDemo = () => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');

  const save = () =>
    new Promise<void>(resolve => setTimeout(resolve, SAVE_DELAY_MS)).then(() =>
      setOpen(false),
    );

  return (
    <div className="flex flex-col gap-6">
      <DemoSection title={t('DEMO_SECTION.DIALOG_ACTIONS.INLINE')}>
        <div className="max-w-md rounded-lg border border-border p-4">
          <DialogActions
            onCancel={() => undefined}
            submitLabel="Save"
            onSubmit={() => undefined}
          />
        </div>
      </DemoSection>
      <DemoSection title={t('DEMO_SECTION.DIALOG_ACTIONS.DISABLED')}>
        <div className="max-w-md rounded-lg border border-border p-4">
          <DialogActions
            onCancel={() => undefined}
            submitLabel="Save"
            onSubmit={() => undefined}
            submitDisabled
          />
        </div>
      </DemoSection>
      <DemoSection title={t('DEMO_SECTION.DIALOG_ACTIONS.IN_DIALOG')}>
        <Button onClick={() => setOpen(true)}>Open dialog</Button>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent aria-describedby={undefined} className="max-w-sm">
            <DialogTitle>Rename</DialogTitle>
            <div className="mt-3 flex flex-col gap-3">
              <Input
                value={name}
                onChange={event => setName(event.target.value)}
                placeholder="Name"
              />
              <DialogActions
                onCancel={() => setOpen(false)}
                submitLabel="Save"
                onSubmit={save}
                submitDisabled={!name.trim()}
              />
            </div>
          </DialogContent>
        </Dialog>
      </DemoSection>
    </div>
  );
};
