import {
  columnFilteringFeature,
  createFilteredRowModel,
  createSortedRowModel,
  globalFilteringFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnDef,
  type Row,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { memo, useEffect, useMemo, useRef, useState, type ComponentType, type MouseEvent, type ReactNode } from "react";
import { useLocation, useNavigate, useNavigationType, useSearchParams } from "react-router";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type TableRecord = { id: number; name: string };

export type RecordColumn<T> = {
  id: string;
  header: string;
  /** What the column sorts by. For a searched column, also the text to search. */
  value: (record: T) => string | number | null;
  searched?: boolean;
  /** What's shown, when that isn't the value. */
  cell?: (record: T) => ReactNode;
  align?: "right";
  className?: string;
};

/** Narrows the records down, with a control shown above the table. */
export type TableFilter<T> = {
  /** Its name in the address. */
  name: string;
  Control: ComponentType<{ found: T[]; picked: string | null; onPick: (value: string | null) => void }>;
  includes: (record: T, picked: string | null) => boolean;
};

type Props<T extends TableRecord> = {
  /** Such as "Contacts". */
  title: string;
  /** Such as "contact". */
  kind: string;
  /** Every record, in the table's first order. Rows with the same value in the sorted column keep this order. */
  records: T[];
  columns: RecordColumn<T>[];
  /** The column it's sorted by at first. */
  firstSort: string;
  emptyMessage: string;
  onAdd: () => void;
  onEdit: (record: T) => void;
  onDelete: (record: T) => void;
  filter?: TableFilter<T>;
};

const features = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
});
type Features = typeof features;

const collator = new Intl.Collator("en-US", { sensitivity: "base", numeric: true });
const compare = (a: unknown, b: unknown): number =>
  typeof a === "number" && typeof b === "number" ? a - b : collator.compare(String(a), String(b));

/** Whether a record has the text in one of its searched columns, ignoring upper and lower case (L2). */
const matches = <T,>(record: T, columns: RecordColumn<T>[], text: string): boolean => {
  const wanted = text.trim().toLowerCase();
  return (
    !wanted ||
    columns.some(
      ({ searched, value }) =>
        searched &&
        String(value(record) ?? "")
          .toLowerCase()
          .includes(wanted),
    )
  );
};

/** Search, sorting, the Add button, and Edit and Delete on each row (L1 to L6). The address holds the search, sort and filter. */
export function RecordTable<T extends TableRecord>(props: Props<T>) {
  const { title, kind, records, columns, firstSort, emptyMessage, onAdd, onEdit, onDelete, filter } = props;
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigationType = useNavigationType();

  // The address takes a moment to change. Each change starts from this copy, or two quick ones would undo each other.
  const latest = useRef(params);
  // The field has its own copy of the search, so typing never waits for the address
  const [search, setSearch] = useState(params.get("q") ?? "");
  useEffect(() => {
    // The table's own changes are in the copies already. After a link, Back or Forward, the copies follow the address.
    if (navigationType === "REPLACE" && location.state?.fromTable) return;
    latest.current = new URLSearchParams(location.search);
    setSearch(latest.current.get("q") ?? "");
  }, [location, navigationType]);

  /** Replaces the address instead of adding to the browser's history, so Back leaves the page. */
  function keepInAddress(changes: Record<string, string | null>) {
    const next = new URLSearchParams(latest.current);
    for (const [name, value] of Object.entries(changes)) {
      if (value) next.set(name, value);
      else next.delete(name);
    }
    latest.current = next;
    setParams(next, { replace: true, preventScrollReset: true, state: { fromTable: true } });
  }

  function searchFor(text: string) {
    setSearch(text);
    keepInAddress({ q: text });
  }

  const sortIn = (address: URLSearchParams) => ({
    sortedBy: columns.find(({ id }) => id === address.get("sort"))?.id ?? firstSort,
    isReversed: address.get("dir") === "desc",
  });
  const { sortedBy, isReversed } = sortIn(params);

  function sortBy(id: string) {
    const current = sortIn(latest.current);
    keepInAddress({ sort: id, dir: id === current.sortedBy && !current.isReversed ? "desc" : "asc" });
  }

  const picked = filter ? params.get(filter.name) : null;
  const pick = (value: string | null) => filter && keepInAddress({ [filter.name]: value });

  const definitions = useMemo<ColumnDef<Features, T>[]>(
    () =>
      columns.map(({ id, value }) => ({
        id,
        accessorFn: (record: T) => value(record) ?? undefined,
        sortFn: (a: Row<Features, T>, b: Row<Features, T>) => compare(a.getValue(id), b.getValue(id)),
        sortUndefined: "last" as const,
      })),
    [columns],
  );
  const includes = filter?.includes;
  const shown = useMemo(
    () => (includes ? records.filter((record) => includes(record, picked)) : records),
    [records, includes, picked],
  );
  const table = useTable({
    features,
    columns: definitions,
    data: shown,
    getRowId: (record) => String(record.id),
    // One check covers all the searched columns, so only the first column needs to run it
    getColumnCanGlobalFilter: (column) => column.id === columns[0].id,
    globalFilterFn: (row, _column, text: string) => matches(row.original, columns, text),
    state: { sorting: [{ id: sortedBy, desc: isReversed }], globalFilter: search },
  });
  const rows = table.getRowModel().rows;

  return (
    <>
      <header className="mb-3.5 flex items-center gap-2.5">
        <h1 className="mr-auto text-[22px] tracking-[-0.01em]">{title}</h1>
        {records.length > 0 && (
          <>
            <div className="relative w-72">
              <Search aria-hidden className="pointer-events-none absolute top-2.5 left-3 size-4 text-ink-2" />
              <Input
                type="search"
                aria-label={`Search ${title.toLowerCase()}`}
                placeholder="Search"
                className="pl-9"
                value={search}
                onChange={(event) => searchFor(event.target.value)}
              />
            </div>
            <Button onClick={onAdd}>
              <Plus aria-hidden />
              Add {kind}
            </Button>
          </>
        )}
      </header>

      {records.length === 0 ? (
        <div className="panel">
          <EmptyState message={emptyMessage} action={`Add ${kind}`} onAction={onAdd} />
        </div>
      ) : (
        <>
          {filter && (
            <filter.Control
              found={records.filter((record) => matches(record, columns, search))}
              picked={picked}
              onPick={pick}
            />
          )}
          <div className="panel px-2 pb-2">
            {rows.length > 0 ? (
              <table className="w-full border-separate border-spacing-0">
                <thead>
                  <tr>
                    {columns.map((column) => (
                      <HeaderCell
                        key={column.id}
                        column={column}
                        sorted={column.id === sortedBy ? (isReversed ? "descending" : "ascending") : undefined}
                        onSort={() => sortBy(column.id)}
                      />
                    ))}
                    <th className="sticky top-0 z-10 w-20 bg-panel">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ id, original }) => (
                    <RecordRow key={id} record={original} columns={columns} onEdit={onEdit} onDelete={onDelete} />
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="grid justify-items-center gap-4 px-6 py-20 text-center">
                <p className="text-base font-semibold">
                  {search.trim()
                    ? `No ${title.toLowerCase()} match "${search.trim()}"`
                    : `No ${title.toLowerCase()} here`}
                </p>
                <Button variant="outline" onClick={() => (search.trim() ? searchFor("") : pick(null))}>
                  {search.trim() ? "Clear search" : "Show all"}
                </Button>
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}

type HeaderProps<T> = { column: RecordColumn<T>; sorted?: "ascending" | "descending"; onSort: () => void };

function HeaderCell<T>({ column, sorted, onSort }: HeaderProps<T>) {
  const Arrow = sorted === "descending" ? ArrowDown : ArrowUp;
  return (
    <th
      aria-sort={sorted}
      className={cn("sticky top-0 z-10 bg-panel px-1 py-1.5 text-left", column.align === "right" && "text-right")}
    >
      <button
        type="button"
        onClick={onSort}
        className={cn(
          "group inline-flex h-8 items-center gap-1 rounded-md px-2 text-[13px] whitespace-nowrap transition-colors hover:text-ink",
          sorted ? "font-semibold" : "font-medium text-ink-2",
          column.align === "right" && "flex-row-reverse",
        )}
      >
        {column.header}
        <Arrow
          aria-hidden
          className={cn("size-3.5", !sorted && "opacity-0 transition-opacity group-hover:opacity-50")}
        />
      </button>
    </th>
  );
}

type RowProps<T> = {
  record: T;
  columns: RecordColumn<T>[];
  onEdit: (record: T) => void;
  onDelete: (record: T) => void;
};

/** Only drawn again when its own record changes, which keeps long tables quick to search and sort (L6). */
const RecordRow = memo(function RecordRow<T extends TableRecord>({ record, columns, onEdit, onDelete }: RowProps<T>) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const address = `${pathname}/${record.id}`;

  function open(event: MouseEvent) {
    const onControl = (event.target as Element).closest("a, button");
    const isSelecting = window.getSelection()?.toString();
    if (!onControl && !isSelecting) navigate(address);
  }

  return (
    <tr onClick={open} className="group cursor-pointer hover:bg-page">
      {columns.map(({ id, align, className, cell, value }) => (
        <td
          key={id}
          className={cn("px-3 py-2.5 wrap-anywhere first:rounded-l-md", align === "right" && "text-right", className)}
        >
          {cell ? cell(record) : value(record)}
        </td>
      ))}
      <td className="rounded-r-md px-2 py-1 text-right whitespace-nowrap">
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-ink-2 hover:bg-secondary"
          aria-label={`Edit ${record.name}`}
          title="Edit"
          onClick={() => onEdit(record)}
        >
          <Pencil aria-hidden />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-ink-2 hover:bg-secondary hover:text-alert-ink"
          aria-label={`Delete ${record.name}`}
          title="Delete"
          onClick={() => onDelete(record)}
        >
          <Trash2 aria-hidden />
        </Button>
      </td>
    </tr>
  );
}) as <T extends TableRecord>(props: RowProps<T>) => ReactNode;
