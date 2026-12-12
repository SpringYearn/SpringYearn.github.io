"use client";

import { DropdownMenu } from "radix-ui";
import { Check, ChevronDown } from "lucide-react";
import { Localized } from "./localized";

export function SortSelect<T extends string>({ id, label, description, value, options, onChange }: {
  id: string;
  label: string;
  description?: string;
  value: T;
  options: Record<T, string>;
  onChange: (value: T) => void;
}) {
  return <Localized>{<div className="lab-sort-field">
    <label htmlFor={id}>{label}</label>
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger className="sort-select-trigger" id={id} data-sort-key={value} title={description} aria-description={description}>
        <span>{options[value]}</span>
        <ChevronDown aria-hidden="true" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className="language-menu sort-select-menu" collisionPadding={12} loop sideOffset={7} align="start">
          <DropdownMenu.RadioGroup value={value} onValueChange={key => onChange(key as T)}>
            {(Object.keys(options) as T[]).map(key => (
              <DropdownMenu.RadioItem className="language-menu-option" key={key} value={key}>
                <span>{options[key]}</span>
                <DropdownMenu.ItemIndicator><Check aria-hidden="true" /></DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  </div>}</Localized>;
}
