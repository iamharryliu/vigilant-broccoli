'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  DoorOpen,
  Pencil,
  Share2,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { Badge, Text, EllipsisCTA } from '@vigilant-broccoli/react-lib';
import {
  IMAGE_GALLERY_LAYOUT,
  ImageCarouselDialog,
  ImageGallery,
} from '@vigilant-broccoli/react-lib-media';
import { CRUDItemFormDialog } from '@vigilant-broccoli/react-lib-crud-list';
import { FORM_TYPE } from '@vigilant-broccoli/common-js';
import { useAuth } from '../providers/auth-provider';
import { WhereIsItem, WhereIsNoteCategory } from '../../lib/types';
import { ROUTES, WHERE_IS_ENDPOINT } from '../../lib/routes';
import { WhereIsFormComponent, WhereIsFormValues } from './where-is-form';
import { WhereIsShareDialog } from './where-is-share-dialog';
import {
  WhereIsAddNoteDialog,
  WhereIsNoteBadges,
  createWhereIsNote,
  deleteWhereIsNote,
} from './where-is-notes';
import { sortTags } from './where-is-tags';
import { saveWhereIsUpdate, toWhereIsFormValues } from './save-where-is';
import {
  WhereIsRoomsContext,
  findRoomName,
  useWhereIsRoomsOrFetch,
} from './where-is-rooms';

const WHERE_IS_COPY = {
  LIST: { TITLE: 'Storage Units', EMPTY_MESSAGE: '' },
  [FORM_TYPE.CREATE]: { TITLE: 'Add Storage Unit', DESCRIPTION: '' },
  [FORM_TYPE.UPDATE]: {
    TITLE: 'Update Storage Unit',
    DESCRIPTION: '',
  },
};

type Props = {
  id: string;
  variant: 'page' | 'panel';
  onUpdated?: (item: WhereIsItem) => void;
  onDeleted?: () => void;
};

export const WhereIsDetail = ({ id, variant, onUpdated, onDeleted }: Props) => {
  const session = useAuth();
  const [item, setItem] = useState<WhereIsItem | null>(null);
  const [updateOpen, setUpdateOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [carouselIndex, setCarouselIndex] = useState<number | null>(null);
  const roomsContext = useWhereIsRoomsOrFetch(item?.homeId);

  useEffect(() => {
    if (!session?.access_token) return;
    setItem(null);
    fetch(`${WHERE_IS_ENDPOINT}?id=${id}`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
      .then(r => r.json())
      .then(setItem);
  }, [id, session?.access_token]);

  const handleUpdate = async (form: WhereIsFormValues) => {
    const updated = await saveWhereIsUpdate(
      form,
      item?.imageKeys ?? [],
      session?.access_token ?? '',
    );
    setItem(updated);
    onUpdated?.(updated);
    return toWhereIsFormValues(updated);
  };

  const updateNotes = (notes: WhereIsItem['notes']) => {
    if (!item) return;
    const updated = { ...item, notes };
    setItem(updated);
    onUpdated?.(updated);
  };

  const handleAddNote = async (
    text: string,
    category: WhereIsNoteCategory | null,
  ) => {
    if (!item) return;
    const note = await createWhereIsNote(session?.access_token ?? '', {
      itemId: item.id,
      homeId: item.homeId,
      userId: session?.user.id ?? '',
      text,
      category,
    });
    updateNotes([...item.notes, note]);
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!item) return;
    await deleteWhereIsNote(session?.access_token ?? '', noteId);
    updateNotes(item.notes.filter(note => note.id !== noteId));
  };

  const handleDelete = async () => {
    if (!item || !session?.access_token) return;
    await fetch(WHERE_IS_ENDPOINT, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ id: item.id }),
    });
    onDeleted?.();
  };

  if (!item) return null;

  const formValues = toWhereIsFormValues(item);
  const roomName = findRoomName(roomsContext.rooms, item.roomId);

  return (
    <div className="space-y-6">
      <div className="print:hidden space-y-6">
        {variant === 'page' && (
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Link href={ROUTES.WHERE_IS} className="hover:text-gray-700">
              Storage Units
            </Link>
            <ChevronRight size={14} />
            <Text size="2" color="gray" className="truncate">
              {item.title}
            </Text>
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <Text size="6" weight="bold" className="truncate">
            {item.title}
          </Text>
          <div className="flex items-center gap-1 shrink-0">
            <EllipsisCTA
              actions={[
                {
                  label: 'Share',
                  icon: <Share2 size={16} />,
                  onSelect: () => setShareOpen(true),
                },
                {
                  label: 'Add note',
                  icon: <StickyNote size={16} />,
                  onSelect: () => setNoteOpen(true),
                },
                {
                  label: 'Update',
                  icon: <Pencil size={16} />,
                  onSelect: () => setUpdateOpen(true),
                },
                {
                  label: 'Delete',
                  icon: <Trash2 size={16} />,
                  color: 'red',
                  onSelect: handleDelete,
                  confirm: { confirmLabel: 'Delete' },
                },
              ]}
            />
          </div>
        </div>

        <WhereIsRoomsContext.Provider value={roomsContext}>
          <CRUDItemFormDialog
            open={updateOpen}
            onOpenChange={setUpdateOpen}
            formType={FORM_TYPE.UPDATE}
            initialFormValues={formValues}
            FormComponent={WhereIsFormComponent as never}
            submitHandler={handleUpdate as never}
            copy={WHERE_IS_COPY}
            showCloseButton
          />
        </WhereIsRoomsContext.Provider>

        {(roomName || item.notes.length > 0) && (
          <div className="flex flex-wrap items-center gap-2">
            {roomName && (
              <div className="flex items-center gap-1.5 text-[var(--gray-11)]">
                <DoorOpen size={16} aria-hidden />
                <Text size="2" color="gray">
                  {roomName}
                </Text>
              </div>
            )}
            <WhereIsNoteBadges
              itemTitle={item.title}
              notes={item.notes}
              onDelete={handleDeleteNote}
            />
          </div>
        )}

        {item.description && (
          <Text size="3" color="gray" as="p">
            {item.description}
          </Text>
        )}

        {item.imageUrls.length > 0 && (
          <>
            <ImageGallery
              layout={IMAGE_GALLERY_LAYOUT.STACK}
              items={item.imageUrls.map((url, i) => ({
                id: url,
                imageUrl: url,
                label: `${item.title} ${i + 1}`,
                onSelect: () => setCarouselIndex(i),
              }))}
            />
            <ImageCarouselDialog
              images={item.imageUrls}
              initialIndex={carouselIndex ?? 0}
              open={carouselIndex !== null}
              onOpenChange={open => !open && setCarouselIndex(null)}
              alt={item.title}
            />
          </>
        )}

        {item.tags.length > 0 && (
          <div className="flex gap-2 flex-wrap">
            {sortTags(item.tags).map(tag => (
              <Badge key={tag} variant="soft" size="2">
                {tag}
              </Badge>
            ))}
          </div>
        )}

        <Text size="1" color="gray" as="p">
          Added{' '}
          {new Date(item.createdAt).toLocaleDateString(undefined, {
            dateStyle: 'medium',
          })}
        </Text>
      </div>

      {noteOpen && (
        <WhereIsAddNoteDialog
          itemTitle={item.title}
          onSubmit={handleAddNote}
          onClose={() => setNoteOpen(false)}
        />
      )}

      <WhereIsShareDialog
        itemId={item.id}
        title={item.title}
        open={shareOpen}
        onOpenChange={setShareOpen}
      />
    </div>
  );
};
