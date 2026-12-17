type Props = {
  action: string;
  defaultQ?: string;
  hidden?: Record<string, string>;
};

export function AdminRegistrationSearchBar({ action, defaultQ = "", hidden = {} }: Props) {
  return (
    <form action={action} method="get" className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center">
      {Object.entries(hidden).map(([k, v]) =>
        v ? <input key={k} type="hidden" name={k} value={v} /> : null,
      )}
      <input
        type="search"
        name="q"
        defaultValue={defaultQ}
        placeholder="Search by name, phone, or lottery ticket number…"
        className="input-field flex-1"
        autoComplete="off"
      />
      <button type="submit" className="btn-secondary shrink-0">
        Search
      </button>
    </form>
  );
}