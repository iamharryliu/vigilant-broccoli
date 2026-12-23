'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Badge,
  Button,
  FULL_SCREEN_ON_MOBILE_DIALOG_CLASS,
  SEARCH_INPUT_SIZE,
  SearchInput,
  Text,
  Dialog,
  DialogContent,
  DialogTitle,
  cn,
  EllipsisCTA,
} from '@vigilant-broccoli/react-lib';
import { useAuth } from '../providers/auth-provider';
import { useHome } from '../providers/home-provider';
import { DOC_CATEGORIES, DocCategory, HomeDoc } from '../../lib/types';
import { HomeDocForm, HomeDocFormData } from './components/HomeDocForm';
import { uploadFormFiles } from './upload-files';
import { ROUTES } from '../../lib/routes';
import { PAGE_TITLES, usePageTitle } from '../../lib/page-title';
import { useAuthHeader, useJsonAuthHeaders } from '../hooks/use-auth-headers';

const CATEGORY_COLORS: Record<DocCategory, string> = {
  Insurance: 'blue',
  Warranty: 'green',
  Manual: 'gray',
  Contract: 'orange',
  Receipt: 'yellow',
  Permit: 'red',
  Photo: 'pink',
  Other: 'gray',
};

const FILE_ICONS: Record<string, string> = {
  'application/pdf': '📄',
  'image/jpeg': '🖼️',
  'image/png': '🖼️',
  'image/webp': '🖼️',
};

const formatBytes = (bytes: number) => {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

type ModalState = { type: 'create' } | { type: 'edit'; doc: HomeDoc } | null;

export default function DocsPage() {
  usePageTitle(PAGE_TITLES.DOCS);
  const router = useRouter();
  const session = useAuth();
  const { selectedHomeId: homeId } = useHome();
  const [docs, setDocs] = useState<HomeDoc[]>([]);
  const [modal, setModal] = useState<ModalState>(null);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<DocCategory | 'All'>(
    'All',
  );
  const [loaded, setLoaded] = useState(false);

  const token = session?.access_token ?? '';
  const authHeader = useAuthHeader();
  const jsonHeaders = useJsonAuthHeaders();

  const fetchDocs = useCallback(async () => {
    if (!homeId || !token) return;
    const res = await fetch(`/api/docs?homeId=${homeId}`, {
      headers: await authHeader(),
    });
    const data = await res.json();
    setDocs(Array.isArray(data) ? data : []);
    setLoaded(true);
  }, [homeId, token, authHeader]);

  useEffect(() => {
    fetchDocs();
  }, [fetchDocs]);

  const handleCreate = async (data: HomeDocFormData) => {
    const files = await uploadFormFiles(data.files, token);
    await fetch('/api/docs', {
      method: 'POST',
      headers: await jsonHeaders(),
      body: JSON.stringify({ ...data, files, homeId }),
    });
    setModal(null);
    fetchDocs();
  };

  const handleEdit = async (data: HomeDocFormData) => {
    if (modal?.type !== 'edit') return;
    await fetch('/api/docs', {
      method: 'PATCH',
      headers: await jsonHeaders(),
      body: JSON.stringify({
        id: modal.doc.id,
        name: data.name,
        description: data.description,
        category: data.category,
      }),
    });
    setModal(null);
    fetchDocs();
  };

  const handleDelete = async () => {
    if (modal?.type !== 'edit') return;
    await fetch('/api/docs', {
      method: 'DELETE',
      headers: await jsonHeaders(),
      body: JSON.stringify({ id: modal.doc.id }),
    });
    setModal(null);
    fetchDocs();
  };

  if (!homeId) return null;

  const filtered = docs.filter(doc => {
    const matchesQuery =
      !query.trim() ||
      [doc.name, doc.description ?? '', doc.category]
        .join(' ')
        .toLowerCase()
        .includes(query.toLowerCase());
    const matchesCategory =
      categoryFilter === 'All' || doc.category === categoryFilter;
    return matchesQuery && matchesCategory;
  });

  return (
    <div className="max-w-4xl mx-auto p-2 sm:p-6 space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-3">
        <Text size="6" weight="bold">
          Home Documents
        </Text>
        <Button
          onClick={() => setModal({ type: 'create' })}
          className="cursor-pointer"
        >
          + Add Document
        </Button>
      </div>

      <div className="flex gap-2 flex-wrap">
        <SearchInput
          inputSize={SEARCH_INPUT_SIZE.DEFAULT}
          placeholder="Search documents..."
          value={query}
          onChange={e => setQuery(e.target.value)}
          onClear={() => setQuery('')}
          containerClassName="flex-1 min-w-48"
        />
        <div className="flex gap-1 flex-wrap">
          {(['All', ...DOC_CATEGORIES] as const).map(cat => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1 rounded-full text-sm border transition-colors cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-foreground text-background border-foreground'
                  : 'bg-card text-muted-foreground border-border hover:border-muted-foreground'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loaded && filtered.length === 0 && (
        <Text color="gray" size="2">
          No documents found.
        </Text>
      )}

      <div className="flex flex-col gap-3">
        {filtered.map(doc => (
          <div
            key={doc.id}
            className="p-4 rounded-lg border border-border bg-card hover:border-muted-foreground hover:bg-muted transition-colors cursor-pointer"
            onClick={() => router.push(ROUTES.DOCS_DETAIL(doc.id))}
          >
            <div className="flex justify-between items-center gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <Text weight="bold" size="3">
                    {doc.name}
                  </Text>
                  <Badge
                    color={CATEGORY_COLORS[doc.category] as never}
                    variant="soft"
                    size="1"
                  >
                    {doc.category}
                  </Badge>
                </div>
                {doc.description && (
                  <Text size="2" color="gray" as="p" mb="2">
                    {doc.description}
                  </Text>
                )}
                {doc.files.length > 0 && (
                  <div className="flex gap-2 flex-wrap">
                    {doc.files.map(f => (
                      <a
                        key={f.id}
                        href={f.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={e => e.stopPropagation()}
                        className="flex items-center gap-1 px-2 py-1 rounded border border-border hover:border-muted-foreground text-sm text-foreground transition-colors"
                      >
                        <span>{FILE_ICONS[f.mimeType] ?? '📎'}</span>
                        <span className="max-w-32 truncate">{f.name}</span>
                        <span className="text-muted-foreground text-xs">
                          ({formatBytes(f.sizeBytes)})
                        </span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
              <div onClick={e => e.stopPropagation()}>
                <EllipsisCTA
                  onUpdate={() => setModal({ type: 'edit', doc })}
                  onDelete={async () => {
                    await fetch('/api/docs', {
                      method: 'DELETE',
                      headers: await jsonHeaders(),
                      body: JSON.stringify({ id: doc.id }),
                    });
                    fetchDocs();
                  }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <Dialog
        open={modal?.type === 'create'}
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
          style={{ maxWidth: 500 }}
        >
          <DialogTitle className="mb-3 text-xl font-bold leading-7 tracking-normal">
            Add Document
          </DialogTitle>
          <HomeDocForm
            onSubmit={handleCreate}
            onCancel={() => setModal(null)}
          />
        </DialogContent>
      </Dialog>

      <Dialog
        open={modal?.type === 'edit'}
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
          style={{ maxWidth: 500 }}
        >
          <DialogTitle className="mb-3 text-xl font-bold leading-7 tracking-normal">
            Edit Document
          </DialogTitle>
          {modal?.type === 'edit' && (
            <HomeDocForm
              initialData={{
                name: modal.doc.name,
                description: modal.doc.description ?? '',
                category: modal.doc.category,
              }}
              onSubmit={handleEdit}
              onDelete={handleDelete}
              onCancel={() => setModal(null)}
              isEdit
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
