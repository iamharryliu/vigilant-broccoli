import { Folders, LayoutGrid } from 'lucide-react';
import { SegmentedControl } from '@vigilant-broccoli/react-lib';
import { useTranslation } from '../i18n';
import { ALBUM_VIEW, GalleryView } from '../../lib/photography.consts';

export const ViewSwitcher = ({
  value,
  onChange,
}: {
  value: GalleryView;
  onChange: (view: GalleryView) => void;
}) => {
  const { t } = useTranslation();

  return (
    <div className="fixed bottom-4 right-4 z-30 rounded-lg border border-border bg-background p-1 shadow-md sm:bottom-6 sm:right-6">
      <SegmentedControl
        label={t('VIEW.LABEL')}
        value={value}
        onChange={onChange}
        options={[
          {
            value: ALBUM_VIEW.FLAT,
            label: t('VIEW.FLAT'),
            icon: <LayoutGrid size={16} />,
          },
          {
            value: ALBUM_VIEW.ALBUMS,
            label: t('VIEW.ALBUMS'),
            icon: <Folders size={16} />,
          },
        ]}
      />
    </div>
  );
};
