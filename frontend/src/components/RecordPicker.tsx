import { ChevronsUpDown } from "lucide-react";
import { useState } from "react";
import type { ControlProps } from "@/components/FormDialog";
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export type PickerOption = { id: number; name: string; detail?: string | null };

type Props = {
  control: ControlProps;
  options: PickerOption[] | undefined;
  value: number | null;
  /** The name of the record that's picked, for when the list isn't loaded yet. */
  valueName?: string | null;
  /** Such as "No organization". */
  noneLabel: string;
  searchLabel: string;
  onChange: (id: number | null) => void;
};

const MOST_SHOWN = 100;

/** A list you can search, to pick an organization or a contact. */
export function RecordPicker({ control, options = [], value, valueName, noneLabel, searchLabel, onChange }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const picked = options.find(({ id }) => id === value)?.name ?? (value === null ? null : valueName);

  const wanted = search.trim().toLowerCase();
  const found = options.filter(({ name, detail }) => `${name} ${detail ?? ""}`.toLowerCase().includes(wanted));

  function pick(id: number | null) {
    onChange(id);
    setIsOpen(false);
  }

  return (
    <Popover
      modal
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        setSearch("");
      }}
    >
      <PopoverTrigger
        {...control}
        type="button"
        role="combobox"
        aria-expanded={isOpen}
        className="flex h-9 w-full items-center justify-between gap-2 rounded-lg border border-input bg-panel pr-2.5 pl-3 text-left text-sm aria-invalid:border-alert"
      >
        <span className={cn("truncate", !picked && "text-ink-2")}>{picked ?? noneLabel}</span>
        <ChevronsUpDown aria-hidden className="size-4 flex-none text-ink-2" />
      </PopoverTrigger>
      <PopoverContent aria-label={searchLabel} align="start" className="w-(--radix-popover-trigger-width) min-w-64 p-0">
        <Command shouldFilter={false}>
          <CommandInput aria-label={searchLabel} placeholder={searchLabel} value={search} onValueChange={setSearch} />
          <CommandList className="scroll-thin max-h-60">
            <CommandGroup>
              {!wanted && (
                <CommandItem value="none" data-checked={value === null} onSelect={() => pick(null)}>
                  {noneLabel}
                </CommandItem>
              )}
              {found.slice(0, MOST_SHOWN).map(({ id, name, detail }) => (
                <CommandItem key={id} value={String(id)} data-checked={id === value} onSelect={() => pick(id)}>
                  <span className="min-w-0 wrap-anywhere">
                    {name}
                    {detail && <span className="block text-xs text-ink-2">{detail}</span>}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
            {!found.length && <p className="px-3 pb-3 text-ink-2">Nothing matches "{search.trim()}"</p>}
            {found.length > MOST_SHOWN && (
              <p className="px-3 pb-2 text-[13px] text-ink-2">Search to see the other {found.length - MOST_SHOWN}</p>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
