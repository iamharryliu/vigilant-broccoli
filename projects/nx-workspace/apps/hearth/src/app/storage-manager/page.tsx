'use client';

import {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useState,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import {
  DoorOpen,
  Eye,
  Package,
  Settings,
  Share2,
  StickyNote,
} from 'lucide-react';
import {
  Text,
  Badge,
  Skeleton,
  Tabs,
  TabsContent,
  IconTabList,
  cn,
} from '@vigilant-broccoli/react-lib';
import { CRUDItemList } from '@vigilant-broccoli/react-lib-crud-list';
import { FORM_TYPE } from '@vigilant-broccoli/common-js';
import { useTranslation } from '../i18n';
import { useAuth } from '../providers/auth-provider';
import { useHome } from '../providers/home-provider';
import { WhereIsItem, WhereIsNoteCategory, WhereIsRoom } from '../../lib/types';
import { SimpleListSkeleton } from '../components/SimpleListSkeleton';
import {
  WHERE_IS_TAB,
  WHERE_IS_TAB_PARAM,
  WHERE_IS_TABS,
} from '../../lib/where-is-tabs';
import { WhereIsSettings } from './where-is-settings';
import { WhereIsShareDialog } from './where-is-share-dialog';
import {
  WhereIsAddNoteDialog,
  WhereIsNoteBadges,
  createWhereIsNote,
  deleteWhereIsNote,
} from './where-is-notes';
import { useRememberedTab } from '../hooks/use-remembered-tab';
import {
  ROUTES,
  WHERE_IS_ENDPOINT,
  WHERE_IS_ITEM_PARAM,
} from '../../lib/routes';
import {
  WhereIsFormComponent,
  WhereIsFormValues,
  PreviewImage,
} from './where-is-form';
import { throwIfNotOk, uploadPreviewImages } from './upload-images';
import { sortTags } from './where-is-tags';
import { saveWhereIsUpdate, toWhereIsFormValues } from './save-where-is';
import { WhereIsDetailPanel } from './where-is-detail-panel';
import { useMobileReady } from '../../lib/use-mobile-view';
import { WhereIsDetailPageContent } from './WhereIsDetailPageContent';
import { PAGE_TITLES, usePageTitle } from '../../lib/page-title';
import { PAGE_PADDING_CLASS } from '../../lib/page-layout';
import {
  ManageRooms,
  WhereIsRoomsContext,
  useWhereIsRooms,
  fetchWhereIsRooms,
  findRoomName,
  sortRooms,
} from './where-is-rooms';

const DEFAULT_FORM: WhereIsFormValues = {
  id: '',
  title: '',
  description: '',
  tags: [],
  roomId: null,
  images: [],
};

const TAB = WHERE_IS_TAB;
const TABS = WHERE_IS_TABS;
const TAB_STORAGE_KEY = 'storage-manager:active-tab';
type Translate = ReturnType<typeof useTranslation>['t'];

const getCopy = (t: Translate) => ({
  LIST: {
    TITLE: t('TABS.STORAGE_AREAS'),
    EMPTY_MESSAGE: t('WHERE_IS.EMPTY'),
  },
  [FORM_TYPE.CREATE]: {
    TITLE: t('WHERE_IS.FORM_CREATE_TITLE'),
    DESCRIPTION: t('WHERE_IS.FORM_CREATE_DESCRIPTION'),
  },
  [FORM_TYPE.UPDATE]: {
    TITLE: t('WHERE_IS.FORM_UPDATE_TITLE'),
    DESCRIPTION: '',
  },
});

const fuzzyMatch = (
  query: string,
  item: WhereIsItem,
  roomName: string | null,
): boolean => {
  if (!query.trim()) return true;
  const q = query.toLowerCase();
  const searchText = [item.title, item.description, ...item.tags, roomName]
    .join(' ')
    .toLowerCase();
  return q.split(' ').every(word => searchText.includes(word));
};

const DeleteNoteContext = createContext<
  (itemId: string, noteId: string) => void
>(() => undefined);

const WhereIsListItem = ({ item }: { item: WhereIsFormValues }) => {
  const onDeleteNote = useContext(DeleteNoteContext);
  const roomName = findRoomName(useWhereIsRooms()?.rooms ?? [], item.roomId);
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-2">
        <Text weight="bold" size="2" as="p">
          {item.title}
        </Text>
        {roomName && (
          <Badge variant="outline" size="1">
            {roomName}
          </Badge>
        )}
        <WhereIsNoteBadges
          itemTitle={item.title}
          notes={item.notes ?? []}
          onDelete={noteId => onDeleteNote(item.id, noteId)}
        />
      </div>
      <div className="flex flex-wrap gap-1 mt-1">
        {sortTags(item.tags).map(tag => (
          <Badge key={tag} variant="soft" size="1">
            {tag}
          </Badge>
        ))}
      </div>
    </div>
  );
};

const SKELETON_ROW_COUNT = 4;

const ListSkeleton = () => (
  <div className="space-y-2" aria-busy="true">
    {Array.from({ length: SKELETON_ROW_COUNT }).map((_, i) => (
      <div key={i} className="flex items-center gap-3 p-2">
        <Skeleton className="h-16 w-16 shrink-0" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-3 w-2/3" />
        </div>
      </div>
    ))}
  </div>
);

function WhereIsPageContent() {
  const { t } = useTranslation();
  const COPY = getCopy(t);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const session = useAuth();
  const { selectedHomeId } = useHome();
  const [items, setItems] = useState<WhereIsItem[]>([]);
  const [rooms, setRooms] = useState<WhereIsRoom[]>([]);
  const [tab, setTab] = useRememberedTab(TAB_STORAGE_KEY, TABS);
  const tabParam = searchParams.get(WHERE_IS_TAB_PARAM);

  // A `?tab=` link (sidebar search) wins over the remembered tab, including
  // when the search navigates while this page is already mounted.
  useEffect(() => {
    if (tabParam && TABS.includes(tabParam)) setTab(tabParam);
  }, [tabParam, setTab]);

  // Drop the link's param so searching for the same tab again is a URL
  // change and re-applies it.
  const handleTabChange = (value: string) => {
    setTab(value);
    if (tabParam) router.replace(pathname);
  };
  // Room of each item whose form is open, so a room change keeps its row (and dialog) mounted.
  const [pinnedRoomIds, setPinnedRoomIds] = useState<
    Map<string, string | null>
  >(new Map());
  const [query, setQuery] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [shareItemId, setShareItemId] = useState<string | null>(null);
  const [noteItemId, setNoteItemId] = useState<string | null>(null);

  const selectedItemId = searchParams.get(WHERE_IS_ITEM_PARAM);

  useEffect(() => {
    if (selectedHomeId === null) return;
    const accessToken = session?.access_token ?? '';
    setLoaded(false);
    Promise.all([
      fetch(`${WHERE_IS_ENDPOINT}?homeId=${selectedHomeId}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      }).then(r => r.json()),
      fetchWhereIsRooms(selectedHomeId, accessToken),
    ]).then(([data, homeRooms]) => {
      setItems(data);
      setRooms(sortRooms(homeRooms));
      setLoaded(true);
    });
  }, [selectedHomeId, session?.access_token]);

  const itemsRef = useRef(items);
  itemsRef.current = items;
  const onEditStart = useCallback((itemId: string) => {
    const roomId = itemsRef.current.find(i => i.id === itemId)?.roomId ?? null;
    setPinnedRoomIds(prev =>
      prev.has(itemId) ? prev : new Map(prev).set(itemId, roomId),
    );
  }, []);
  const onEditEnd = useCallback(
    (itemId: string) =>
      setPinnedRoomIds(prev => {
        const next = new Map(prev);
        next.delete(itemId);
        return next;
      }),
    [],
  );
  const onRoomCreated = useCallback(
    (room: WhereIsRoom) => setRooms(prev => sortRooms([...prev, room])),
    [],
  );
  const roomsContext = useMemo(
    () => ({
      rooms,
      homeId: selectedHomeId ?? undefined,
      onRoomCreated,
      onEditStart,
      onEditEnd,
    }),
    [rooms, selectedHomeId, onRoomCreated, onEditStart, onEditEnd],
  );

  const createItem = async (
    form: WhereIsFormValues,
  ): Promise<WhereIsFormValues> => {
    const { description, tags, roomId } = form;
    const accessToken = session?.access_token ?? '';
    const images = await uploadPreviewImages(form.images, accessToken);

    const saveRes = await fetch(WHERE_IS_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        title: form.title,
        description,
        tags,
        roomId,
        homeId: selectedHomeId,
        userId: session?.user.id,
        images,
      }),
    });
    await throwIfNotOk(saveRes);
    const { id } = (await saveRes.json()) as { id: string };

    const res = await fetch(`${WHERE_IS_ENDPOINT}?id=${id}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    await throwIfNotOk(res);
    const newItem: WhereIsItem = await res.json();

    return {
      ...toWhereIsFormValues(newItem),
      thumbnailUrl: newItem.thumbnailUrl,
    };
  };

  const updateItem = async (
    form: WhereIsFormValues,
  ): Promise<WhereIsFormValues> => {
    const updated = await saveWhereIsUpdate(
      form,
      items.find(i => i.id === form.id)?.imageKeys ?? [],
      session?.access_token ?? '',
    );
    return {
      ...form,
      ...toWhereIsFormValues(updated),
      thumbnailUrl: updated.thumbnailUrl,
    };
  };

  const deleteItem = async (id: string | number) => {
    await fetch(WHERE_IS_ENDPOINT, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session?.access_token ?? ''}`,
      },
      body: JSON.stringify({ id }),
    });
  };

  const openItemInPanel = (id: string) => {
    const params = new URLSearchParams(searchParams);
    params.set(WHERE_IS_ITEM_PARAM, id);
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const closeItemPanel = () => {
    const params = new URLSearchParams(searchParams);
    params.delete(WHERE_IS_ITEM_PARAM);
    const queryString = params.toString();
    router.push(queryString ? `${pathname}?${queryString}` : pathname, {
      scroll: false,
    });
  };

  if (selectedHomeId === null) return null;

  const filtered = items.filter(item => {
    // An open form keeps its row matched by the room it opened with, so a room change does not unmount the dialog.
    const roomId = pinnedRoomIds.has(item.id)
      ? pinnedRoomIds.get(item.id)
      : item.roomId;
    return fuzzyMatch(query, item, findRoomName(rooms, roomId ?? null));
  });

  const toFormItem = (item: WhereIsItem) => ({
    id: item.id,
    title: item.title,
    description: item.description,
    tags: item.tags,
    roomId: item.roomId,
    images: [] as PreviewImage[],
    imageUrls: item.imageUrls,
    imageKeys: item.imageKeys,
    thumbnailUrl: item.thumbnailUrl,
    notes: item.notes,
    createdAt: item.createdAt,
  });

  const handleRoomDeleted = (roomId: string) => {
    setItems(prev =>
      prev.map(item =>
        item.roomId === roomId ? { ...item, roomId: null } : item,
      ),
    );
  };

  const shareItem = items.find(i => i.id === shareItemId);
  const noteItem = items.find(i => i.id === noteItemId);

  const addNote = async (
    item: WhereIsItem,
    text: string,
    category: WhereIsNoteCategory | null,
  ) => {
    const note = await createWhereIsNote(session?.access_token ?? '', {
      itemId: item.id,
      homeId: item.homeId,
      userId: session?.user.id ?? '',
      text,
      category,
    });
    setItems(prev =>
      prev.map(i =>
        i.id === item.id ? { ...i, notes: [...i.notes, note] } : i,
      ),
    );
  };

  const removeNote = async (itemId: string, noteId: string) => {
    await deleteWhereIsNote(session?.access_token ?? '', noteId);
    setItems(prev =>
      prev.map(i =>
        i.id === itemId
          ? { ...i, notes: i.notes.filter(note => note.id !== noteId) }
          : i,
      ),
    );
  };

  const renderList = (onItemClick: (item: { id: string }) => void) => (
    <Tabs value={tab} onValueChange={handleTabChange}>
      <div className="flex items-center justify-between gap-2">
        <IconTabList
          tabs={[
            {
              value: TAB.STORAGE_AREAS,
              Icon: Package,
              label: t('TABS.STORAGE_AREAS'),
            },
            { value: TAB.ROOMS, Icon: DoorOpen, label: t('TABS.ROOMS') },
            { value: TAB.SETTINGS, Icon: Settings, label: t('TABS.SETTINGS') },
          ]}
        />
      </div>

      <TabsContent value={TAB.STORAGE_AREAS} className="mt-3 space-y-6">
        {!loaded ? (
          <ListSkeleton />
        ) : (
          <CRUDItemList
            items={filtered.map(toFormItem) as never}
            setItems={setItems as never}
            updateItem={updateItem as never}
            deleteItem={deleteItem}
            FormComponent={WhereIsFormComponent as never}
            ListItemComponent={WhereIsListItem as never}
            compact
            outlined
            createItem={createItem as never}
            createItemFormDefaultValues={DEFAULT_FORM as never}
            createLabel={t('WHERE_IS.CREATE')}
            createButtonVariant="outline"
            createButtonSize="lg"
            createButtonClassName="px-3"
            copy={COPY}
            search={{
              value: query,
              onChange: setQuery,
              placeholder: t('WHERE_IS.SEARCH_PLACEHOLDER'),
            }}
            getItemImages={(item: WhereIsFormValues) =>
              item.thumbnailUrl ? [item.thumbnailUrl] : []
            }
            getItemTitle={(item: { title: string }) => item.title}
            onItemClick={onItemClick}
            leadingItemActions={item => [
              {
                label: t('WHERE_IS.VIEW_DETAILS'),
                icon: <Eye size={16} />,
                onSelect: () => onItemClick(item),
              },
              {
                label: t('WHERE_IS.SHARE'),
                icon: <Share2 size={16} />,
                onSelect: () => setShareItemId(item.id),
              },
              {
                label: t('WHERE_IS.ADD_NOTE'),
                icon: <StickyNote size={16} />,
                onSelect: () => setNoteItemId(item.id),
              },
            ]}
            showDialogCloseButton
          />
        )}
      </TabsContent>

      <TabsContent value={TAB.ROOMS} className="mt-3">
        {!loaded ? (
          <SimpleListSkeleton />
        ) : (
          <ManageRooms
            homeId={selectedHomeId}
            rooms={rooms}
            setRooms={setRooms}
            items={items}
            onItemClick={id => onItemClick({ id })}
            onRoomDeleted={handleRoomDeleted}
          />
        )}
      </TabsContent>

      <TabsContent value={TAB.SETTINGS} className="mt-3">
        <WhereIsSettings items={items} />
      </TabsContent>
    </Tabs>
  );

  return (
    <WhereIsRoomsContext.Provider value={roomsContext}>
      <DeleteNoteContext.Provider value={removeNote}>
        {noteItem && (
          <WhereIsAddNoteDialog
            itemTitle={noteItem.title}
            onSubmit={(text, category) => addNote(noteItem, text, category)}
            onClose={() => setNoteItemId(null)}
          />
        )}
        {shareItem && (
          <WhereIsShareDialog
            itemId={shareItem.id}
            title={shareItem.title}
            open
            onOpenChange={() => setShareItemId(null)}
          />
        )}
        {/* Mobile: unchanged page-to-page navigation */}
        <div
          className={cn(
            'md:hidden max-w-5xl mx-auto space-y-6',
            PAGE_PADDING_CLASS,
          )}
        >
          {renderList(item => router.push(ROUTES.WHERE_IS_DETAIL(item.id)))}
        </div>

        {/* Desktop: dashboard with Finder-style slide-over preview */}
        <div className="hidden md:block">
          <div
            className={cn(
              'space-y-6 transition-[padding] duration-300',
              PAGE_PADDING_CLASS,
              selectedItemId && 'md:pr-[29rem]',
            )}
          >
            {renderList(item => openItemInPanel(item.id))}
          </div>

          <WhereIsDetailPanel
            itemId={selectedItemId}
            onClose={closeItemPanel}
            onUpdated={updated =>
              setItems(prev =>
                prev.map(i => (i.id === updated.id ? updated : i)),
              )
            }
            onDeleted={id => {
              closeItemPanel();
              setItems(prev => prev.filter(i => i.id !== id));
            }}
          />
        </div>
      </DeleteNoteContext.Provider>
    </WhereIsRoomsContext.Provider>
  );
}

function WhereIsMobileGate() {
  const itemId = useSearchParams().get(WHERE_IS_ITEM_PARAM);
  const { ready, isMobile } = useMobileReady();
  if (!ready) return null;
  if (isMobile && itemId) return <WhereIsDetailPageContent id={itemId} />;
  return <WhereIsPageContent />;
}

export default function WhereIsPage() {
  usePageTitle(PAGE_TITLES.WHERE_IS);
  return (
    <Suspense fallback={null}>
      <WhereIsMobileGate />
    </Suspense>
  );
}
