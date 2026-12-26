import { ComponentProps, Dispatch, ReactNode, SetStateAction } from 'react';
import { FORM_TYPE, FormType } from '@vigilant-broccoli/common-js';
import {
  Button,
  cn,
  type EllipsisAction,
  EllipsisCTA,
  Heading,
  SEARCH_INPUT_SIZE,
  SearchInput,
  Table,
  type TableRootProps,
} from '@vigilant-broccoli/react-lib';
import {
  type CreateItem,
  type CRUDFormComponent,
  type CRUDItem,
  CRUDItemFormDialog,
  DEFAULT_COPY,
  type DeleteConfirmation,
  type DeleteItem,
  EllipsisOptions,
  type ListManagementCopy,
  type ListSearch,
  type UpdateItem,
} from './CRUDListManagement';

export type CRUDTableColumn<T> = {
  key: string;
  header: ReactNode;
  cell: (item: T) => ReactNode;
  className?: string;
};

const ACTIONS_LABEL = 'Actions';

export const CRUDItemTable = <T extends CRUDItem>({
  items,
  setItems,
  columns,
  HeaderComponent,
  FooterComponent,
  FormComponent,
  createItem,
  createItemFormDefaultValues,
  updateItem,
  deleteItem,
  onItemClick,
  copy = DEFAULT_COPY,
  showEllipsis = true,
  canShowEllipsis,
  itemActions,
  leadingItemActions,
  updateLabel,
  deleteConfirmation,
  showDialogCloseButton,
  dialogClassName,
  search,
  createLabel,
  createButtonVariant,
  createButtonSize,
  createButtonClassName,
  size,
  variant = 'surface',
}: {
  items: T[];
  setItems: Dispatch<SetStateAction<T[]>>;
  columns: CRUDTableColumn<T>[];
  HeaderComponent?: ReactNode;
  FooterComponent?: ReactNode;
  FormComponent?: CRUDFormComponent<T>;
  createItem?: CreateItem<T>;
  createItemFormDefaultValues?: T;
  updateItem?: UpdateItem<T>;
  deleteItem?: DeleteItem;
  onItemClick?: (item: T) => void;
  copy?: ListManagementCopy;
  showEllipsis?: boolean;
  canShowEllipsis?: (item: T) => boolean;
  itemActions?: (item: T) => EllipsisAction[];
  leadingItemActions?: (item: T) => EllipsisAction[];
  updateLabel?: string;
  deleteConfirmation?: DeleteConfirmation;
  showDialogCloseButton?: boolean;
  dialogClassName?: string;
  search?: ListSearch;
  createLabel?: string;
  createButtonVariant?: ComponentProps<typeof Button>['variant'];
  createButtonSize?: ComponentProps<typeof Button>['size'];
  createButtonClassName?: string;
  size?: TableRootProps['size'];
  variant?: TableRootProps['variant'];
}) => {
  async function submitHandler(item: T, formType: FormType) {
    if (formType === FORM_TYPE.CREATE && createItem) {
      const newItem = await createItem(item);
      setItems(prev => [...prev, newItem]);
    }
    if (formType === FORM_TYPE.UPDATE && updateItem) {
      const saved = (await updateItem(item)) ?? item;
      setItems(prev => prev.map(x => (x.id === item.id ? saved : x)));
      return saved;
    }
  }
  async function handleDelete(id: string | number) {
    if (!deleteItem) return;
    await deleteItem(id);
    setItems(prev => prev.filter(item => item.id !== id));
  }

  const hasActionsColumn =
    showEllipsis && Boolean(FormComponent || itemActions);

  const renderEllipsis = (item: T) => {
    if (canShowEllipsis && !canShowEllipsis(item)) return null;
    if (FormComponent) {
      return (
        <EllipsisOptions
          item={item}
          FormComponent={FormComponent}
          deleteItem={handleDelete}
          copy={copy}
          submitHandler={submitHandler}
          extraActions={itemActions?.(item)}
          leadingActions={leadingItemActions?.(item)}
          updateLabel={updateLabel}
          deleteConfirmation={deleteConfirmation}
          showDialogCloseButton={showDialogCloseButton}
          dialogClassName={dialogClassName}
        />
      );
    }
    return itemActions ? <EllipsisCTA actions={itemActions(item)} /> : null;
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center gap-2">
        {search ? (
          <div className="flex-1 min-w-0">
            <SearchInput
              inputSize={SEARCH_INPUT_SIZE.DEFAULT}
              value={search.value}
              placeholder={search.placeholder}
              onChange={e => search.onChange(e.target.value)}
              onClear={() => search.onChange('')}
            />
          </div>
        ) : (
          <Heading>{copy.LIST.TITLE}</Heading>
        )}
        {createItem && createItemFormDefaultValues && FormComponent && (
          <CRUDItemFormDialog
            formType={FORM_TYPE.CREATE}
            initialFormValues={createItemFormDefaultValues}
            FormComponent={FormComponent}
            submitHandler={submitHandler}
            copy={copy}
            showCloseButton={showDialogCloseButton}
            dialogClassName={dialogClassName}
            createLabel={createLabel}
            triggerVariant={createButtonVariant}
            triggerSize={createButtonSize}
            triggerClassName={createButtonClassName}
          />
        )}
      </div>
      {items.length ? (
        <>
          {HeaderComponent}
          <Table.Root size={size} variant={variant}>
            <Table.Header>
              <Table.Row>
                {columns.map(column => (
                  <Table.ColumnHeaderCell
                    key={column.key}
                    className={column.className}
                  >
                    {column.header}
                  </Table.ColumnHeaderCell>
                ))}
                {hasActionsColumn && (
                  <Table.ColumnHeaderCell className="w-px">
                    <span className="sr-only">{ACTIONS_LABEL}</span>
                  </Table.ColumnHeaderCell>
                )}
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {items.map(item => (
                <Table.Row
                  key={item.id}
                  onClick={onItemClick && (() => onItemClick(item))}
                  className={cn(
                    'hover:bg-muted transition-colors',
                    onItemClick && 'cursor-pointer',
                  )}
                >
                  {columns.map(column => (
                    <Table.Cell
                      key={column.key}
                      className={cn('align-middle', column.className)}
                    >
                      {column.cell(item)}
                    </Table.Cell>
                  ))}
                  {hasActionsColumn && (
                    <Table.Cell
                      className="w-px align-middle"
                      onClick={e => e.stopPropagation()}
                    >
                      {renderEllipsis(item)}
                    </Table.Cell>
                  )}
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
          {FooterComponent}
        </>
      ) : (
        <p>{copy.LIST.EMPTY_MESSAGE}</p>
      )}
    </div>
  );
};
