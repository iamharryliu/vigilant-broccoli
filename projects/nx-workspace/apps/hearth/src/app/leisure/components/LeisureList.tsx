'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Draggable } from '@fullcalendar/interaction';
import {
  DndContext,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import {
  Badge,
  Button,
  FULL_SCREEN_ON_MOBILE_DIALOG_CLASS,
  Text,
  Dialog,
  DialogContent,
  DialogTitle,
  cn,
  EllipsisAction,
  EllipsisCTA,
} from '@vigilant-broccoli/react-lib';
import { CalendarEvent, LeisureActivity } from '../../../lib/types';
import { useTranslation } from '../../i18n';
import {
  CalendarEventForm,
  CalendarEventFormData,
} from '../../calendar/components/CalendarEventForm';
import {
  LeisureActivityForm,
  LeisureActivityFormData,
} from './LeisureActivityForm';

const CATEGORY_COLORS: Record<string, string> = {
  Movies: 'blue',
  Shows: 'purple',
  Crafts: 'orange',
  Games: 'green',
  Outdoors: 'teal',
  Music: 'pink',
  Books: 'yellow',
  Other: 'gray',
};

const EVENT_DEFAULT_DURATION_MS = 60 * 60 * 1000;

type ModalState =
  { type: 'create' } | { type: 'edit'; activity: LeisureActivity } | null;

interface Props {
  activities: LeisureActivity[];
  calendarEvents: CalendarEvent[];
  onAdd: (data: LeisureActivityFormData) => Promise<void>;
  onEdit: (id: string, data: LeisureActivityFormData) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onReorder?: (activities: LeisureActivity[]) => Promise<void>;
  onAddToCalendar?: (
    activityId: string,
    data: CalendarEventFormData,
  ) => Promise<void>;
  hideDragHint?: boolean;
  hideTitle?: boolean;
  addSignal?: number;
  onItemClick?: (activity: LeisureActivity) => void;
}

export function LeisureList({
  activities,
  calendarEvents,
  onAdd,
  onEdit,
  onDelete,
  onReorder,
  onAddToCalendar,
  hideDragHint,
  hideTitle,
  addSignal,
  onItemClick,
}: Props) {
  const { t } = useTranslation();
  const linkedEventCount = (activityId: string) =>
    calendarEvents.filter(e => e.leisureActivityId === activityId).length;
  const listRef = useRef<HTMLDivElement>(null);
  const [modal, setModal] = useState<ModalState>(null);
  const [infoActivity, setInfoActivity] = useState<LeisureActivity | null>(
    null,
  );
  const [calendarActivity, setCalendarActivity] =
    useState<LeisureActivity | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 150, tolerance: 8 },
    }),
  );

  useEffect(() => {
    if (addSignal) setModal({ type: 'create' });
  }, [addSignal]);

  useEffect(() => {
    if (!listRef.current) return;
    const draggable = new Draggable(listRef.current, {
      itemSelector: '[data-leisure-id]',
      eventData: el => ({
        title: el.dataset.title ?? '',
        duration: { hours: 2 },
        extendedProps: {
          leisureId: el.dataset.leisureId,
          description: el.dataset.description ?? '',
          category: el.dataset.category ?? '',
        },
      }),
    });
    return () => draggable.destroy();
  }, []);

  const handleAdd = async (data: LeisureActivityFormData) => {
    await onAdd(data);
    setModal(null);
  };

  const handleEdit = async (data: LeisureActivityFormData) => {
    if (modal?.type !== 'edit') return;
    await onEdit(modal.activity.id, data);
    setModal(null);
  };

  const handleDelete = async () => {
    if (modal?.type !== 'edit') return;
    await onDelete(modal.activity.id);
    setModal(null);
  };

  const handleAddToCalendar = async (data: CalendarEventFormData) => {
    if (!calendarActivity || !onAddToCalendar) return;
    await onAddToCalendar(calendarActivity.id, data);
    setCalendarActivity(null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = activities.findIndex(item => item.id === active.id);
    const newIndex = activities.findIndex(item => item.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    onReorder?.(arrayMove(activities, oldIndex, newIndex));
  };

  const rowActions = (activity: LeisureActivity): EllipsisAction[] =>
    [
      {
        label: t('LEISURE.MORE_INFO'),
        onSelect: () => setInfoActivity(activity),
      },
      onAddToCalendar && {
        label: t('LEISURE.ADD_TO_CALENDAR'),
        onSelect: () => setCalendarActivity(activity),
      },
      {
        label: t('COMMON.EDIT'),
        onSelect: () => setModal({ type: 'edit', activity }),
      },
      {
        label: t('COMMON.DELETE'),
        color: 'red' as const,
        onSelect: () => onDelete(activity.id),
        confirm: {
          title: t('LEISURE.DELETE_CONFIRM_TITLE'),
          description: t('LEISURE.DELETE_CONFIRM_DESCRIPTION'),
          confirmLabel: t('COMMON.DELETE'),
        },
      },
    ].filter(Boolean) as EllipsisAction[];

  return (
    <div className="flex flex-col gap-3">
      {!hideTitle && (
        <div className="flex justify-between items-center">
          <Text size="4" weight="bold">
            {t('LEISURE.TITLE')}
          </Text>
          <Button
            onClick={() => setModal({ type: 'create' })}
            className="cursor-pointer"
          >
            {t('ACTIVITY_PLANNER.ADD')}
          </Button>
        </div>
      )}

      {!hideDragHint && (
        <Text size="1" color="gray">
          {t('LEISURE.DRAG_HINT')}
        </Text>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <div ref={listRef} className="flex flex-col">
          {activities.length === 0 && (
            <div className="py-4">
              <Text align="center" color="gray" size="3">
                {t('LEISURE.EMPTY')}
              </Text>
            </div>
          )}
          <SortableContext
            items={activities.map(activity => activity.id)}
            strategy={verticalListSortingStrategy}
          >
            {activities.map(activity => {
              const count = linkedEventCount(activity.id);
              return (
                <SortableActivityRow
                  key={activity.id}
                  id={activity.id}
                  title={activity.title}
                  reorderEnabled={!!onReorder}
                  onItemClick={
                    onItemClick ? () => onItemClick(activity) : undefined
                  }
                >
                  <div
                    data-leisure-id={activity.id}
                    data-title={activity.title}
                    data-description={activity.description ?? ''}
                    data-category={activity.category}
                    className={`flex min-w-0 grow items-center gap-3 ${onItemClick ? 'cursor-pointer' : ''}`}
                  >
                    <Badge
                      color={CATEGORY_COLORS[activity.category] as never}
                      variant="soft"
                      size="1"
                      className="shrink-0"
                    >
                      {activity.category}
                    </Badge>
                    <Text size="3" weight="medium" className="grow truncate">
                      {activity.title}
                    </Text>
                    {count > 0 && (
                      <Badge
                        color="gray"
                        variant="surface"
                        size="1"
                        className="shrink-0"
                      >
                        {t('LEISURE.SCHEDULED', { count })}
                      </Badge>
                    )}
                  </div>
                  <div onClick={e => e.stopPropagation()}>
                    <EllipsisCTA actions={rowActions(activity)} />
                  </div>
                </SortableActivityRow>
              );
            })}
          </SortableContext>
        </div>
      </DndContext>

      <Dialog
        open={modal !== null}
        onOpenChange={open => {
          if (!open) setModal(null);
        }}
      >
        <DialogContent
          aria-describedby={undefined}
          showCloseButton={false}
          className={cn(
            'block w-[calc(100%-2rem)] max-w-[600px] max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto',
            FULL_SCREEN_ON_MOBILE_DIALOG_CLASS,
          )}
          style={{ maxWidth: 440 }}
        >
          <DialogTitle className="mb-3 text-xl font-bold leading-7 tracking-normal">
            {modal?.type === 'edit'
              ? t('LEISURE.EDIT_TITLE')
              : t('LEISURE.ADD_TITLE')}
          </DialogTitle>

          {modal?.type === 'create' && (
            <LeisureActivityForm
              onSubmit={handleAdd}
              onCancel={() => setModal(null)}
            />
          )}

          {modal?.type === 'edit' && (
            <LeisureActivityForm
              initialData={{
                title: modal.activity.title,
                description: modal.activity.description ?? '',
                category: modal.activity.category,
              }}
              onSubmit={handleEdit}
              onDelete={handleDelete}
              onCancel={() => setModal(null)}
              isEdit
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={infoActivity !== null}
        onOpenChange={open => {
          if (!open) setInfoActivity(null);
        }}
      >
        <DialogContent
          fullScreenOnMobile
          className="block w-[calc(100%-2rem)] max-w-[600px] max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto"
          aria-describedby={undefined}
          showCloseButton={false}
          style={{ maxWidth: 440 }}
        >
          <DialogTitle className="mb-3 text-xl font-bold leading-7 tracking-normal">
            {infoActivity?.title}
          </DialogTitle>
          {infoActivity && (
            <div className="flex flex-col gap-3">
              <Badge
                color={CATEGORY_COLORS[infoActivity.category] as never}
                variant="soft"
                size="1"
                className="w-fit"
              >
                {infoActivity.category}
              </Badge>
              {infoActivity.description && (
                <Text size="2" color="gray" as="p">
                  {infoActivity.description}
                </Text>
              )}
              {infoActivity.createdByEmail && (
                <Text size="1" color="gray" as="p">
                  {t('LEISURE.ADDED_BY', {
                    email: infoActivity.createdByEmail,
                  })}
                </Text>
              )}
              <Text size="1" color="gray" as="p">
                {t('LEISURE.SCHEDULED', {
                  count: linkedEventCount(infoActivity.id),
                })}
              </Text>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={calendarActivity !== null}
        onOpenChange={open => {
          if (!open) setCalendarActivity(null);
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
          {calendarActivity && (
            <CalendarEventForm
              initialData={{
                title: calendarActivity.title,
                description: calendarActivity.description ?? '',
                start: new Date().toISOString(),
                end: new Date(
                  Date.now() + EVENT_DEFAULT_DURATION_MS,
                ).toISOString(),
                allDay: false,
                color: '',
              }}
              onSubmit={handleAddToCalendar}
              onCancel={() => setCalendarActivity(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SortableActivityRow({
  id,
  title,
  reorderEnabled,
  onItemClick,
  children,
}: {
  id: string;
  title: string;
  reorderEnabled: boolean;
  onItemClick?: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled: !reorderEnabled });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
      }}
      className="flex items-center gap-2 py-1.5 border-b border-[var(--gray-a4)] last:border-b-0"
      onClick={onItemClick}
    >
      {reorderEnabled && (
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={t('LEISURE.REORDER', { title })}
          className="shrink-0 cursor-grab touch-none opacity-50 hover:opacity-100 active:cursor-grabbing"
          onPointerDown={event => event.stopPropagation()}
          onClick={event => event.stopPropagation()}
        >
          <GripVertical size={15} />
        </button>
      )}
      {children}
    </div>
  );
}
