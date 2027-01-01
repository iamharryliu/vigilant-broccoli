import { useState } from 'react';
import { Button } from '@vigilant-broccoli/react-lib';
import {
  CalendarAgenda,
  CalendarEventDetails,
  type CalendarEvent,
  CreateCalendarEventDialog,
} from '@vigilant-broccoli/react-lib-calendar';

const CALENDAR_ID = 'primary';
const WORK_CALENDAR_ID = 'work';
const HOUR_MS = 60 * 60 * 1000;
const PARSE_PATH = '/api/calendar/parse';

const AGENDA_COLOR_BY_CALENDAR_ID = new Map([
  [CALENDAR_ID, '#3b82f6'],
  [WORK_CALENDAR_ID, '#10b981'],
]);
const AGENDA_NAME_BY_CALENDAR_ID = new Map([
  [CALENDAR_ID, 'Personal'],
  [WORK_CALENDAR_ID, 'Work'],
]);

// Local time `days` from today at `hour`, which may be fractional (9.5 = 9:30).
const atHour = (days: number, hour: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(Math.floor(hour), (hour % 1) * 60, 0, 0);
  return date.toISOString();
};

// All-day events arrive from Google as bare local dates.
const onDay = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

const agendaEvent = (
  id: string,
  summary: string,
  start: string,
  end: string,
  { allDay = false, calendarId = CALENDAR_ID } = {},
): CalendarEvent => ({ id, calendarId, summary, start, end, allDay });

// Covers the agenda's edge cases: an event already over today, an overnight
// event carried into tomorrow ("Until …"), a trip that began yesterday (its
// past day is dropped) and all-day events given as bare dates.
const buildAgendaEvents = (): CalendarEvent[] => [
  agendaEvent('standup', 'Standup', atHour(0, 9), atHour(0, 9.5), {
    calendarId: WORK_CALENDAR_ID,
  }),
  agendaEvent('trip', 'Ski trip', onDay(-1), onDay(2), { allDay: true }),
  agendaEvent('holiday', 'Public holiday', onDay(1), onDay(2), {
    allDay: true,
  }),
  agendaEvent('dinner', 'Dinner', atHour(0, 18), atHour(0, 19.5)),
  agendaEvent('party', 'Late party', atHour(0, 21.5), atHour(1, 0.5)),
  agendaEvent('review', 'Design review', atHour(1, 14), atHour(1, 15), {
    calendarId: WORK_CALENDAR_ID,
  }),
  agendaEvent('gym', 'Gym', atHour(3, 7), atHour(3, 8)),
];

export const CalendarAgendaDemo = () => {
  const [events] = useState(buildAgendaEvents);
  const [selected, setSelected] = useState<CalendarEvent | null>(null);
  return (
    <div className="flex h-[560px] w-full max-w-[393px] flex-col">
      <CalendarAgenda
        events={events}
        hiddenIds={new Set()}
        colorByCalendarId={AGENDA_COLOR_BY_CALENDAR_ID}
        onEventClick={setSelected}
      />
      <CalendarEventDetails
        event={selected}
        colorByCalendarId={AGENDA_COLOR_BY_CALENDAR_ID}
        nameByCalendarId={AGENDA_NAME_BY_CALENDAR_ID}
        onClose={() => setSelected(null)}
      />
    </div>
  );
};

const buildEvent = (): CalendarEvent => {
  const start = new Date(Date.now() + HOUR_MS);
  return {
    id: 'sample-event',
    calendarId: CALENDAR_ID,
    summary: 'Team sync',
    start: start.toISOString(),
    end: new Date(start.getTime() + HOUR_MS).toISOString(),
    allDay: false,
    location: 'Meeting room',
    description: 'Weekly check-in.',
  };
};

export const CalendarEventDetailsDemo = () => {
  const [event, setEvent] = useState<CalendarEvent | null>(null);
  return (
    <>
      <Button variant="outline" onClick={() => setEvent(buildEvent())}>
        Show event details
      </Button>
      <CalendarEventDetails
        event={event}
        colorByCalendarId={new Map([[CALENDAR_ID, '#3b82f6']])}
        nameByCalendarId={new Map([[CALENDAR_ID, 'Personal']])}
        onClose={() => setEvent(null)}
      />
    </>
  );
};

// Stands in for the host app's calendar API: any text parses to one sample
// event, and creating it always succeeds.
const sampleAuthFetch = async (input: RequestInfo | URL) => {
  const { summary, start, end, location, description } = buildEvent();
  const body = String(input).endsWith(PARSE_PATH)
    ? {
        events: [
          {
            summary,
            description: description ?? '',
            location: location ?? '',
            start,
            end,
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            allDay: false,
            recurrence: [],
          },
        ],
      }
    : { event: {} };
  return new Response(JSON.stringify(body));
};

export const CreateCalendarEventDialogDemo = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Create calendar event
      </Button>
      <CreateCalendarEventDialog
        open={open}
        onOpenChange={setOpen}
        authFetch={sampleAuthFetch}
      />
    </>
  );
};
