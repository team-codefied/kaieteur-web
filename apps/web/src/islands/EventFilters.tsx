// Filter sidebar for Trips & Events. It is a plain GET form (works without JavaScript);
// the island adds destination search, "show more", a dual price slider and date validation.
import { createSignal, For, Show } from 'solid-js';
import { ChevronDown, Search, CalendarDays, RotateCcw } from '@lucide/solid';
import { EVENT_TYPES, validateDateRange } from '@kaieteur/shared';

interface Props {
  countries: { country: string; count: number }[];
  initial: { types: string[]; countries: string[]; from: string; to: string; min: number; max: number; q: string; sort: string };
  priceCeiling: number;
}

const FLAGS: Record<string, string> = {
  Guyana: '🇬🇾', Canada: '🇨🇦', 'United Kingdom': '🇬🇧', 'United States': '🇺🇸', Indonesia: '🇮🇩', Japan: '🇯🇵', Brazil: '🇧🇷',
  'New Zealand': '🇳🇿', Thailand: '🇹🇭', 'Costa Rica': '🇨🇷', Australia: '🇦🇺', Online: '💻',
};

export default function EventFilters(props: Props) {
  const ceiling = props.priceCeiling;
  const [typesOpen, setTypesOpen] = createSignal(true);
  const [mobileOpen, setMobileOpen] = createSignal(false);
  const activeCount = props.initial.types.length + props.initial.countries.length + (props.initial.from || props.initial.to ? 1 : 0) + (props.initial.min > 0 || props.initial.max < props.priceCeiling ? 1 : 0);
  const [destQuery, setDestQuery] = createSignal('');
  const [showAll, setShowAll] = createSignal(false);
  const [min, setMin] = createSignal(props.initial.min);
  const [max, setMax] = createSignal(props.initial.max);
  const [from, setFrom] = createSignal(props.initial.from);
  const [to, setTo] = createSignal(props.initial.to);
  const [dateError, setDateError] = createSignal('');
  const [allTypes, setAllTypes] = createSignal(props.initial.types.length === 0);
  const [allCountries, setAllCountries] = createSignal(props.initial.countries.length === 0);

  const visibleCountries = () => {
    const q = destQuery().trim().toLowerCase();
    const list = props.countries.filter((c) => !q || c.country.toLowerCase().includes(q));
    return showAll() || q ? list : list.slice(0, 6);
  };

  const onSubmit = (e: SubmitEvent) => {
    const errs = validateDateRange({ from: from(), to: to() });
    if (errs.to) {
      e.preventDefault();
      setDateError(errs.to);
      return;
    }
    // Don't send the default price range, keeping URLs short.
    const form = e.currentTarget as HTMLFormElement;
    if (min() <= 0) form.querySelector<HTMLInputElement>('[name=minPrice]')!.disabled = true;
    if (max() >= ceiling) form.querySelector<HTMLInputElement>('[name=maxPrice]')!.disabled = true;
  };

  const uncheck = (selector: string) =>
    document.querySelectorAll<HTMLInputElement>(selector).forEach((i) => (i.checked = false));

  const label = 'text-[0.95rem] font-semibold text-ink-900';
  const money = (n: number) => (n >= ceiling ? `£${ceiling}+` : `£${n}`);

  return (
    <form method="get" action="/trips-events#results" onSubmit={onSubmit} class="card overflow-hidden" aria-label="Filter events">
      <h2 class="bg-forest-900 text-xl text-white">
        <span class="hidden px-5 py-4 lg:block">Filter Events</span>
        <button type="button" class="flex w-full items-center justify-between px-5 py-4 lg:hidden" aria-expanded={mobileOpen() ? 'true' : 'false'} aria-controls="event-filter-body" onClick={() => setMobileOpen(!mobileOpen())}>
          <span>Filter Events{activeCount ? ` (${activeCount})` : ''}</span>
          <ChevronDown size={20} class={`transition ${mobileOpen() ? 'rotate-180' : ''}`} />
        </button>
      </h2>
      <input type="hidden" name="q" value={props.initial.q} />
      <input type="hidden" name="sort" value={props.initial.sort} />
      <div id="event-filter-body" class={`space-y-6 p-5 lg:block ${mobileOpen() ? '' : 'hidden'}`}>
        <fieldset>
          <legend class="w-full">
            <button type="button" class={`flex w-full items-center justify-between ${label}`} aria-expanded={(typesOpen()) ? 'true' : 'false'} onClick={() => setTypesOpen(!typesOpen())}>
              Event Type <ChevronDown size={18} class={`transition ${typesOpen() ? 'rotate-180' : ''}`} />
            </button>
          </legend>
          <div class={`mt-3 space-y-2.5 ${typesOpen() ? '' : 'hidden'}`}>
            <label class="flex items-center gap-3 text-sm text-ink-700">
              <input type="checkbox" class="size-4 accent-forest-900" checked={allTypes()} onChange={(e) => { setAllTypes(e.currentTarget.checked); if (e.currentTarget.checked) uncheck('input[name=types]'); }} />
              All Events
            </label>
            <For each={EVENT_TYPES}>
              {(t) => (
                <label class="flex items-center gap-3 text-sm text-ink-700">
                  <input type="checkbox" name="types" value={t.id} class="size-4 accent-forest-900"
                    checked={props.initial.types.includes(t.id)} onChange={(e) => e.currentTarget.checked && setAllTypes(false)} />
                  {t.label}
                </label>
              )}
            </For>
          </div>
        </fieldset>

        <fieldset>
          <legend class={label}>Destination</legend>
          <label class="relative mt-3 block">
            <span class="sr-only">Search destinations</span>
            <Search size={16} class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-500" />
            <input type="search" placeholder="Search destinations…" class="field py-2.5 pl-9" value={destQuery()} onInput={(e) => setDestQuery(e.currentTarget.value)} />
          </label>
          <div class="mt-3 space-y-2.5">
            <label class="flex items-center gap-3 text-sm text-ink-700">
              <input type="checkbox" class="size-4 accent-forest-900" checked={allCountries()} onChange={(e) => { setAllCountries(e.currentTarget.checked); if (e.currentTarget.checked) uncheck('input[name=country]'); }} />
              All Destinations
            </label>
            {/* All countries stay in the DOM so checked ones are submitted even when filtered out of view. */}
            <For each={props.countries}>
              {(c) => (
                <label class={`flex items-center gap-3 text-sm text-ink-700 ${visibleCountries().includes(c) ? '' : 'hidden'}`}>
                  <input type="checkbox" name="country" value={c.country} class="size-4 accent-forest-900"
                    checked={props.initial.countries.includes(c.country)} onChange={(e) => e.currentTarget.checked && setAllCountries(false)} />
                  <span aria-hidden="true">{FLAGS[c.country] ?? '🌍'}</span>
                  <span class="flex-1">{c.country}</span>
                  <span class="text-xs text-ink-500">{c.count}</span>
                </label>
              )}
            </For>
            <Show when={visibleCountries().length === 0}>
              <p class="text-xs text-ink-500">No destinations match “{destQuery()}”.</p>
            </Show>
            <Show when={!destQuery() && props.countries.length > 6}>
              <button type="button" class="text-xs font-medium text-forest-700 hover:underline" onClick={() => setShowAll(!showAll())}>
                {showAll() ? 'Show less' : `Show ${props.countries.length - 6} more`}
              </button>
            </Show>
          </div>
        </fieldset>

        <fieldset>
          <legend class={label}>Date</legend>
          <div class="mt-3 space-y-3">
            <label class="block">
              <span class="mb-1 flex items-center gap-1.5 text-xs text-ink-500"><CalendarDays size={13} /> From date</span>
              <input type="date" name="from" class="field py-2.5" value={from()} onInput={(e) => { setFrom(e.currentTarget.value); setDateError(''); }} />
            </label>
            <label class="block">
              <span class="mb-1 flex items-center gap-1.5 text-xs text-ink-500"><CalendarDays size={13} /> To date</span>
              <input type="date" name="to" class="field py-2.5" value={to()} min={from() || undefined} aria-invalid={(!!dateError()) ? 'true' : 'false'}
                onInput={(e) => { setTo(e.currentTarget.value); setDateError(''); }} />
            </label>
            <Show when={dateError()}><p class="field-error" role="alert">{dateError()}</p></Show>
          </div>
        </fieldset>

        <fieldset>
          <legend class={label}>Price Range</legend>
          <div class="relative mt-4 h-5">
            <div class="absolute top-1/2 h-1.5 w-full -translate-y-1/2 rounded-full bg-line" />
            <div class="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-forest-900"
              style={{ left: `${(min() / ceiling) * 100}%`, right: `${100 - (max() / ceiling) * 100}%` }} />
            <input type="range" name="minPrice" min="0" max={ceiling} step="10" value={min()} aria-label="Minimum price"
              class="range-thumb pointer-events-none absolute inset-0 w-full appearance-none bg-transparent"
              onInput={(e) => setMin(Math.min(Number(e.currentTarget.value), max() - 10))} />
            <input type="range" name="maxPrice" min="0" max={ceiling} step="10" value={max()} aria-label="Maximum price"
              class="range-thumb pointer-events-none absolute inset-0 w-full appearance-none bg-transparent"
              onInput={(e) => setMax(Math.max(Number(e.currentTarget.value), min() + 10))} />
          </div>
          <p class="mt-2 text-sm text-ink-700">{money(min())} – {money(max())}</p>
        </fieldset>

        <div class="space-y-2">
          <button type="submit" class="btn-primary w-full">Apply Filters</button>
          <a href="/trips-events#results" class="btn w-full text-ink-500 hover:text-forest-900"><RotateCcw size={14} /> Reset filters</a>
        </div>
      </div>
    </form>
  );
}
