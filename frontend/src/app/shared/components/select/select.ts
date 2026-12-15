import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  forwardRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/** One entry of an <app-select>. */
export interface SelectOption<T = unknown> {
  value: T;
  label: string;
  /** Muted text shown on the right, e.g. the state of a city or "Inactive". */
  hint?: string;
  /** Options with the same group are listed under a group heading (keep them next to each other). */
  group?: string;
  /** Indent the option, e.g. a sub-category under its parent. */
  indent?: boolean;
  disabled?: boolean;
}

type Row =
  | { kind: 'group'; key: string; label: string }
  | { kind: 'option'; key: string; option: SelectOption; index: number };

let nextId = 0;

/** null, undefined and '' all mean "nothing selected". */
const isEmpty = (v: unknown) => v === null || v === undefined || v === '';
const sameValue = (a: unknown, b: unknown) => (isEmpty(a) && isEmpty(b)) || a === b;

/**
 * Styled replacement for the native <select>. Works with ngModel and reactive forms:
 *
 *   <label class="form-label" for="f-city">City</label>
 *   <app-select inputId="f-city" formControlName="cityId" [options]="cityOptions()"
 *               placeholder="Select a city" emptyLabel="All cities" />
 *
 * - `emptyLabel` adds a first option that clears the value (emits null), like <option value="">.
 * - A search box appears automatically for lists longer than 10 (override with `searchable`).
 * - Keyboard: arrows / Home / End / Enter / Space / Escape / Tab, and type-to-jump.
 */
@Component({
  selector: 'app-select',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SelectField), multi: true }],
  host: {
    class: 'relative block',
    '(focusout)': 'onFocusOut($event)',
    '(document:pointerdown)': 'onDocumentPointerDown($event)',
  },
  template: `
    <button
      #trigger
      type="button"
      role="combobox"
      aria-haspopup="listbox"
      [id]="inputId() ?? triggerId"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-expanded]="open()"
      [attr.aria-controls]="listId"
      [attr.aria-activedescendant]="open() && !isSearchable() ? optionId(activeIndex()) : null"
      [attr.aria-invalid]="invalid() || null"
      [disabled]="disabled()"
      [class]="triggerClass()"
      (click)="toggle()"
      (keydown)="onKeydown($event, true)"
    >
      @if (selected(); as option) {
        <span class="min-w-0 flex-1 truncate">
          {{ option.label }}
          @if (option.hint) {
            <span class="text-slate-400">· {{ option.hint }}</span>
          }
        </span>
      } @else {
        <span class="min-w-0 flex-1 truncate text-slate-400">{{ placeholder() }}</span>
      }
      <svg
        class="size-4 shrink-0 text-slate-400 transition-transform duration-200"
        [class.rotate-180]="open()"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path stroke-linecap="round" stroke-linejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
      </svg>
    </button>

    @if (open()) {
      <div
        class="absolute left-0 z-40 w-max min-w-full max-w-[min(22rem,90vw)] overflow-hidden rounded-xl border border-slate-200 bg-white text-sm text-slate-700 shadow-xl shadow-slate-900/10"
        [class]="dropUp() ? 'bottom-full mb-1.5' : 'top-full mt-1.5'"
      >
        @if (isSearchable()) {
          <div class="border-b border-slate-100 p-2">
            <div class="relative">
              <svg class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-slate-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
              </svg>
              <input
                #search
                type="text"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded="true"
                aria-label="Search options"
                autocomplete="off"
                placeholder="Search…"
                class="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-2.5 pl-8 text-sm placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/20 focus:outline-none"
                [attr.aria-controls]="listId"
                [attr.aria-activedescendant]="optionId(activeIndex())"
                [value]="query()"
                (input)="onQuery($event)"
                (keydown)="onKeydown($event, false)"
              />
            </div>
          </div>
        }

        <ul #list role="listbox" class="max-h-72 overflow-y-auto overscroll-contain p-1" [id]="listId" (mousedown)="$event.preventDefault()">
          @for (row of rows(); track row.key) {
            @if (row.kind === 'group') {
              <li role="presentation" class="px-3 pt-2.5 pb-1 text-xs font-semibold tracking-wide text-slate-400 uppercase">{{ row.label }}</li>
            } @else {
              <li
                role="option"
                [id]="optionId(row.index)"
                [attr.aria-selected]="isSelected(row.option)"
                [attr.aria-disabled]="row.option.disabled || null"
                [class]="optionClass(row.option, row.index)"
                (mousemove)="hover(row.index)"
                (click)="choose(row.option)"
              >
                <span class="min-w-0 flex-1 truncate">{{ row.option.label }}</span>
                @if (row.option.hint) {
                  <span class="shrink-0 text-xs text-slate-400">{{ row.option.hint }}</span>
                }
                <svg class="size-4 shrink-0 text-brand-600" [class.invisible]="!isSelected(row.option)" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                </svg>
              </li>
            }
          } @empty {
            <li role="presentation" class="px-3 py-6 text-center text-slate-400">No matches found</li>
          }
        </ul>
      </div>
    }
  `,
})
export class SelectField implements ControlValueAccessor {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  readonly options = input<readonly SelectOption[]>([]);
  /** Text shown (muted) when nothing is selected. */
  readonly placeholder = input('Select…');
  /** When set, adds a first option with this label that clears the value. */
  readonly emptyLabel = input<string | null>(null);
  /** Show a search box. Defaults to true for lists longer than 10. */
  readonly searchable = input<boolean | undefined>(undefined);
  /** id of the trigger button, so <label for="…"> works. */
  readonly inputId = input<string | null>(null);
  readonly ariaLabel = input<string | null>(null);
  readonly invalid = input(false);

  protected readonly triggerId = `app-select-${++nextId}`;
  protected readonly listId = `${this.triggerId}-list`;

  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly searchInput = viewChild<ElementRef<HTMLInputElement>>('search');
  private readonly list = viewChild<ElementRef<HTMLUListElement>>('list');

  protected readonly value = signal<unknown>(null);
  protected readonly disabled = signal(false);
  protected readonly open = signal(false);
  protected readonly dropUp = signal(false);
  protected readonly query = signal('');
  protected readonly activeIndex = signal(-1);

  private onChange: (value: unknown) => void = () => {};
  private onTouched: () => void = () => {};
  private typeahead = { text: '', at: 0 };

  private readonly allOptions = computed<readonly SelectOption[]>(() => {
    const empty = this.emptyLabel();
    return empty === null ? this.options() : [{ value: null, label: empty }, ...this.options()];
  });

  protected readonly isSearchable = computed(() => this.searchable() ?? this.options().length > 10);

  /** Options matching the search box (all of them when it is empty). */
  private readonly visible = computed(() => {
    const q = this.query().trim().toLowerCase();
    const all = this.allOptions();
    if (!q) return all;
    return all.filter((o) => [o.label, o.hint, o.group].some((t) => t?.toLowerCase().includes(q)));
  });

  /** Visible options plus group headings, ready to render. */
  protected readonly rows = computed<Row[]>(() => {
    const rows: Row[] = [];
    let group: string | undefined;
    this.visible().forEach((option, index) => {
      if (option.group && option.group !== group) rows.push({ kind: 'group', key: `g${index}`, label: option.group });
      group = option.group;
      rows.push({ kind: 'option', key: `o${index}`, option, index });
    });
    return rows;
  });

  protected readonly selected = computed(() => {
    const value = this.value();
    return this.allOptions().find((o) => sameValue(o.value, value)) ?? null;
  });

  protected readonly triggerClass = computed(() => {
    const border = this.invalid()
      ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
      : this.open()
        ? 'border-brand-500 ring-2 ring-brand-500/20'
        : 'border-slate-300 hover:border-slate-400 focus:border-brand-500 focus:ring-brand-500/20';
    return (
      'flex w-full items-center gap-2 rounded-lg border bg-white px-3 py-2 text-left text-sm text-slate-800 shadow-sm transition ' +
      'focus:ring-2 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400 disabled:hover:border-slate-300 ' +
      border
    );
  });

  // ---- ControlValueAccessor --------------------------------------------------

  writeValue(value: unknown): void {
    this.value.set(value);
  }

  registerOnChange(fn: (value: unknown) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
    if (disabled) this.close(false);
  }

  // ---- Template helpers ------------------------------------------------------

  protected optionId(index: number): string | null {
    return index < 0 ? null : `${this.triggerId}-opt-${index}`;
  }

  protected isSelected(option: SelectOption): boolean {
    return sameValue(option.value, this.value());
  }

  protected optionClass(option: SelectOption, index: number): string {
    const selected = this.isSelected(option);
    let cls = 'flex items-center gap-2 rounded-lg py-2 pr-2.5 ';
    cls += option.group || option.indent ? 'pl-6 ' : 'pl-3 ';
    if (option.disabled) return cls + 'cursor-not-allowed text-slate-300';
    cls += 'cursor-pointer ';
    if (index === this.activeIndex()) cls += 'bg-brand-50 ';
    return cls + (selected ? 'font-medium text-brand-700' : 'text-slate-700');
  }

  // ---- Open / close / choose -------------------------------------------------

  protected toggle(): void {
    if (this.open()) this.close(true);
    else this.openPanel();
  }

  private openPanel(initialQuery = ''): void {
    if (this.disabled() || this.open()) return;

    // Open upwards when there is not enough room below the trigger.
    const rect = this.trigger().nativeElement.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom;
    this.dropUp.set(below < 320 && rect.top > below);

    this.query.set(initialQuery);
    const selectedIndex = this.visible().findIndex((o) => this.isSelected(o));
    this.activeIndex.set(selectedIndex >= 0 ? selectedIndex : this.nextEnabled(-1, 1));
    this.open.set(true);

    afterNextRender(
      () => {
        this.searchInput()?.nativeElement.focus();
        this.scrollActiveIntoView();
      },
      { injector: this.injector },
    );
  }

  private close(focusTrigger: boolean): void {
    if (!this.open()) return;
    this.open.set(false);
    this.query.set('');
    if (focusTrigger) this.trigger().nativeElement.focus();
  }

  protected choose(option: SelectOption): void {
    if (option.disabled) return;
    const value = option.value ?? null;
    if (!sameValue(value, this.value())) {
      this.value.set(value);
      this.onChange(value);
    }
    this.onTouched();
    this.close(true);
  }

  protected hover(index: number): void {
    if (this.activeIndex() !== index && !this.visible()[index]?.disabled) this.activeIndex.set(index);
  }

  protected onQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.activeIndex.set(this.nextEnabled(-1, 1));
    this.list()?.nativeElement.scrollTo({ top: 0 });
  }

  // ---- Keyboard --------------------------------------------------------------

  protected onKeydown(event: KeyboardEvent, fromTrigger: boolean): void {
    const open = this.open();

    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        if (!open) {
          this.openPanel();
          return;
        }
        if (event.altKey) {
          this.close(true);
          return;
        }
        this.moveActive(this.nextEnabled(this.activeIndex(), event.key === 'ArrowDown' ? 1 : -1));
        return;
      }
      case 'Home':
      case 'End':
        if (open && fromTrigger) {
          event.preventDefault();
          this.moveActive(event.key === 'Home' ? this.nextEnabled(-1, 1) : this.nextEnabled(this.visible().length, -1));
        }
        return;
      case 'Enter':
        if (open) {
          event.preventDefault();
          const option = this.visible()[this.activeIndex()];
          if (option) this.choose(option);
        }
        return; // when closed, the button's own click opens the panel
      case ' ':
        if (fromTrigger) {
          event.preventDefault();
          const option = this.visible()[this.activeIndex()];
          if (open && option) this.choose(option);
          else this.openPanel();
        }
        return;
      case 'Escape':
        if (open) {
          event.preventDefault();
          event.stopPropagation(); // don't also close a surrounding modal
          this.close(true);
        }
        return;
      case 'Tab':
        this.close(false);
        return;
    }

    // Type-to-jump on the trigger (the search box handles typing itself).
    if (fromTrigger && event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      if (this.isSearchable()) {
        this.openPanel(event.key);
        return;
      }
      this.typeAhead(event.key);
    }
  }

  private typeAhead(char: string): void {
    const now = Date.now();
    this.typeahead.text = now - this.typeahead.at > 700 ? char : this.typeahead.text + char;
    this.typeahead.at = now;

    const text = this.typeahead.text.toLowerCase();
    const options = this.visible();
    const start = this.activeIndex();
    // A repeated single letter cycles through the matches; longer text matches from the current item.
    const offset = text.length === 1 ? 1 : 0;
    for (let i = 0; i < options.length; i++) {
      const index = (start + offset + i + options.length) % options.length;
      const option = options[index];
      if (!option.disabled && option.label.toLowerCase().startsWith(text)) {
        if (!this.open()) this.openPanel();
        this.moveActive(index);
        return;
      }
    }
  }

  private moveActive(index: number): void {
    if (index < 0) return;
    this.activeIndex.set(index);
    afterNextRender(() => this.scrollActiveIntoView(), { injector: this.injector });
  }

  /** Index of the next enabled option from `from` in `step` direction; stays put at the ends. */
  private nextEnabled(from: number, step: 1 | -1): number {
    const options = this.visible();
    for (let i = from + step; i >= 0 && i < options.length; i += step) {
      if (!options[i].disabled) return i;
    }
    return from >= 0 && from < options.length ? from : -1;
  }

  private scrollActiveIntoView(): void {
    const id = this.optionId(this.activeIndex());
    if (!id) return;
    this.host.nativeElement.querySelector(`#${CSS.escape(id)}`)?.scrollIntoView({ block: 'nearest' });
  }

  // ---- Outside interaction ---------------------------------------------------

  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (next && this.host.nativeElement.contains(next)) return;
    this.onTouched();
    this.close(false);
  }

  protected onDocumentPointerDown(event: PointerEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) this.close(false);
  }
}
