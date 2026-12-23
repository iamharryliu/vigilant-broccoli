'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  Button,
  DangerCard,
  DeleteItemConfirmationDialog,
  SettingsRow,
} from '@vigilant-broccoli/react-lib';
import { supabase } from '../../../../libs/supabase';
import { useHome } from '../../providers/home-provider';

type Props = {
  homeId: number;
  onDeleted?: () => void;
};

const CONFIRM_DELETE_HOME =
  'Delete this home? Everything stored under it is removed too.';

const DELETE_HOME_DESCRIPTION =
  'Permanently removes this home and everything stored under it, including its members. This cannot be undone.';

const useDeleteHome = ({ homeId, onDeleted }: Props) => {
  const { refreshHomes } = useHome();
  const [isConfirming, setIsConfirming] = useState(false);

  const deleteHome = async () => {
    await supabase.from('homes').delete().eq('id', homeId);
    await refreshHomes();
    onDeleted?.();
  };

  const dialog = (
    <DeleteItemConfirmationDialog
      open={isConfirming}
      onOpenChange={setIsConfirming}
      title="Delete home"
      description={CONFIRM_DELETE_HOME}
      deleteItem={deleteHome}
    />
  );

  return { openConfirmation: () => setIsConfirming(true), dialog };
};

export const DeleteHomeCard = (props: Props) => {
  const { openConfirmation, dialog } = useDeleteHome(props);

  return (
    <DangerCard
      title="Delete this home"
      description={DELETE_HOME_DESCRIPTION}
      actionLabel="Delete home"
      actionIcon={<Trash2 size={14} />}
      onAction={openConfirmation}
    >
      {dialog}
    </DangerCard>
  );
};

// The same action as DeleteHomeCard, as a row of a SettingsGroup.
export const DeleteHomeRow = (props: Props) => {
  const { openConfirmation, dialog } = useDeleteHome(props);

  return (
    <SettingsRow label="Delete this home" description={DELETE_HOME_DESCRIPTION}>
      <Button variant="destructive" onClick={openConfirmation}>
        <Trash2 size={14} />
        Delete home
      </Button>
      {dialog}
    </SettingsRow>
  );
};
