'use client';

import { ReactNode } from 'react';
import {
  AUTHORIZATION_HEADER,
  BEARER_PREFIX,
  CONTENT_TYPE_HEADER,
  HTTP_METHOD,
  JSON_CONTENT_TYPE,
} from '@vigilant-broccoli/common-js';
import {
  DocumentAssistantDialog,
  type DocumentAssistantMessage,
  type DocumentAssistantTurn,
} from '@vigilant-broccoli/react-lib';

const ASSISTANT_ENDPOINT = '/api/whiteboard/assistant';

interface WhiteboardAssistantDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  homeId: number | null;
  boardKey: string;
  token: string;
  content: string;
  setContent: (content: string) => void;
  editor: ReactNode;
}

export function WhiteboardAssistantDialog({
  homeId,
  boardKey,
  token,
  ...dialogProps
}: WhiteboardAssistantDialogProps) {
  const ask = async (
    document: string,
    messages: DocumentAssistantMessage[],
  ): Promise<DocumentAssistantTurn | null> => {
    const res = await fetch(ASSISTANT_ENDPOINT, {
      method: HTTP_METHOD.POST,
      headers: {
        [AUTHORIZATION_HEADER]: `${BEARER_PREFIX}${token}`,
        [CONTENT_TYPE_HEADER]: JSON_CONTENT_TYPE,
      },
      body: JSON.stringify({ homeId, boardKey, document, messages }),
    }).catch(() => null);
    return res?.ok ? await res.json().catch(() => null) : null;
  };

  return (
    <DocumentAssistantDialog
      {...dialogProps}
      ask={ask}
      canAsk={Boolean(homeId && token)}
      resetKey={`${homeId}:${boardKey}`}
    />
  );
}
