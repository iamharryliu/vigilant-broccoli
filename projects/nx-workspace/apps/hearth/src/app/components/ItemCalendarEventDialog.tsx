'use client';

import {
  Dialog,
  DialogContent,
  DialogTitle,
  FULL_SCREEN_ON_MOBILE_DIALOG_CLASS,
  cn,
} from '@vigilant-broccoli/react-lib';
import { HTTP_METHOD } from '@vigilant-broccoli/common-js';
import { useTranslation } from '../i18n';
import { useHome } from '../providers/home-provider';
import { useJsonAuthHeaders } from '../hooks/use-auth-headers';
import {
  CalendarEventForm,
  CalendarEventFormData,
} from '../calendar/components/CalendarEventForm';

const CALENDAR_EVENTS_ENDPOINT = '/api/calendar/events';
const EVENT_DEFAULT_DURATION_MS = 60 * 60 * 1000;

type Props = {
  /** Title of the list item to schedule; the dialog is closed while null. */
  title: string | null;
  onClose: () => void;
  onCreated?: () => void;
};

/** Creates a kitchen calendar event pre-filled from a list item. */
export function ItemCalendarEventDialog({ title, onClose, onCreated }: Props) {
  const { t } = useTranslation();
  const { selectedHomeId: homeId } = useHome();
  const jsonHeaders = useJsonAuthHeaders();

  const handleCreateEvent = async (data: CalendarEventFormData) => {
    onClose();
    if (!homeId) return;
    await fetch(CALENDAR_EVENTS_ENDPOINT, {
      method: HTTP_METHOD.POST,
      headers: await jsonHeaders(),
      body: JSON.stringify({ ...data, homeId, kitchenEvent: true }),
    });
    onCreated?.();
  };

  return (
    <Dialog
      open={title !== null}
      onOpenChange={open => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        showCloseButton={false}
        className={cn(
          'block w-[calc(100%-2rem)] max-w-[600px] max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto',
          FULL_SCREEN_ON_MOBILE_DIALOG_CLASS,
        )}
        style={{ maxWidth: 460 }}
      >
        <DialogTitle className="mb-3 text-xl font-bold leading-7 tracking-normal">
          {t('LEISURE.ADD_TO_CALENDAR')}
        </DialogTitle>
        {title !== null && (
          <CalendarEventForm
            initialData={{
              title,
              description: '',
              start: new Date().toISOString(),
              end: new Date(
                Date.now() + EVENT_DEFAULT_DURATION_MS,
              ).toISOString(),
              allDay: false,
              color: '',
            }}
            onSubmit={handleCreateEvent}
            onCancel={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
