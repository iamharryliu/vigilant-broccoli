'use client';

import { useEffect, useState } from 'react';
import { Heading, Text } from '@vigilant-broccoli/react-lib';
import { authFetch } from '../../../libs/auth';
import { API_ENDPOINTS } from '../constants/api-endpoints';

type AgendaEvent = {
  summary: string;
  location?: string;
  start: { dateTime: string };
};

const DATE_FORMAT: Intl.DateTimeFormatOptions = {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
};

// Stands in for the Google Calendar embed, which would show a real calendar.
export const DemoAgenda = ({ className }: { className?: string }) => {
  const [events, setEvents] = useState<AgendaEvent[]>([]);

  useEffect(() => {
    authFetch(API_ENDPOINTS.CALENDAR_EVENTS)
      .then(response => (response.ok ? response.json() : null))
      .then(
        data =>
          data && setEvents([...data.todayEvents, ...data.upcomingEvents]),
      )
      .catch(() => undefined);
  }, []);

  return (
    <div className={`overflow-y-auto p-4 ${className ?? ''}`}>
      <Heading as="h3" size="4" mb="3">
        Agenda
      </Heading>
      <ul className="flex flex-col gap-3">
        {events.map(event => (
          <li
            key={`${event.summary}-${event.start.dateTime}`}
            className="border-l-4 border-blue-500 pl-3"
          >
            <Text as="p" weight="medium">
              {event.summary}
            </Text>
            <Text as="p" size="1" color="gray">
              {new Date(event.start.dateTime).toLocaleString(
                undefined,
                DATE_FORMAT,
              )}
              {event.location && ` · ${event.location}`}
            </Text>
          </li>
        ))}
      </ul>
    </div>
  );
};
