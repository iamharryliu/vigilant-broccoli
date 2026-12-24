const DATE_FORMAT = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

export const AlbumCaption = ({
  title,
  updatedAt,
}: {
  title: string;
  updatedAt?: string;
}) => (
  <div className="flex flex-col">
    <span className="text-sm font-medium">{title}</span>
    {updatedAt && (
      <time dateTime={updatedAt} className="text-xs text-muted-foreground">
        {DATE_FORMAT.format(new Date(updatedAt))}
      </time>
    )}
  </div>
);
