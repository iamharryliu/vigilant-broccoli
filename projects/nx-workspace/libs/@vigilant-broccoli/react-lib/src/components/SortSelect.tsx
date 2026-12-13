'use client';

import { ArrowUpDown } from 'lucide-react';
import { Select } from './Select';
import { Text } from './Text';

const DEFAULT_LABEL = 'Sort:';
const DEFAULT_PLACEHOLDER = 'Sort by...';

export const SortSelect = <T extends string>({
  value,
  onValueChange,
  options,
  labels,
  label = DEFAULT_LABEL,
  placeholder = DEFAULT_PLACEHOLDER,
  iconLabel = false,
}: {
  value: T;
  onValueChange: (value: T) => void;
  options: T[];
  labels: Record<T, string>;
  label?: string;
  placeholder?: string;
  /** Puts a sort icon left of the value inside the select in place of the text label, which becomes its accessible name. */
  iconLabel?: boolean;
}) =>
  iconLabel ? (
    <Select
      value={value}
      onValueChange={onValueChange}
      options={options}
      displayMapper={labels}
      placeholder={placeholder}
      aria-label={label}
      icon={<ArrowUpDown className="h-4 w-4 shrink-0 text-muted-foreground" />}
    />
  ) : (
    <div className="flex gap-2 items-center">
      <Text size="2" color="gray">
        {label}
      </Text>
      <Select
        value={value}
        onValueChange={onValueChange}
        options={options}
        displayMapper={labels}
        placeholder={placeholder}
      />
    </div>
  );
