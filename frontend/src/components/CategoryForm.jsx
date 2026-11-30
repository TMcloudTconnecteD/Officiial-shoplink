import {
  CATEGORY_ICON_COLORS,
  CATEGORY_ICON_MAP,
  CATEGORY_ICON_OPTIONS,
} from "../utils/categoryIcons";

const CategoryForm = ({
  value,
  setValue,
  iconValue = "FaBox",
  setIconValue = () => {},
  handleSubmit,
  buttonText = "Create category",
}) => {
  const SelectedIcon = CATEGORY_ICON_MAP[iconValue] || CATEGORY_ICON_MAP.FaBox;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(14rem,0.8fr)_auto] sm:items-end">
        <label className="grid gap-1.5 text-sm font-semibold text-slate-700">
          Category name
          <input
            type="text"
            className="min-h-11 w-full rounded-xl border border-slate-300 px-3"
            placeholder="e.g. Home & living"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            maxLength={32}
            required
          />
        </label>

        <label className="grid gap-1.5 text-sm font-semibold text-slate-700">
          Category icon
          <span className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 px-3">
            <span
              className="grid h-7 w-7 shrink-0 place-items-center rounded-lg"
              style={{
                color: CATEGORY_ICON_COLORS[iconValue] || CATEGORY_ICON_COLORS.FaBox,
                backgroundColor: `${CATEGORY_ICON_COLORS[iconValue] || CATEGORY_ICON_COLORS.FaBox}20`,
              }}
            >
              <SelectedIcon aria-hidden="true" />
            </span>
            <select
              className="min-w-0 flex-1 bg-transparent py-2 text-sm font-medium outline-none"
              value={iconValue}
              onChange={(event) => setIconValue(event.target.value)}
              aria-label="Choose category icon"
            >
              {CATEGORY_ICON_OPTIONS.map(({ value: icon, label }) => (
                <option key={icon} value={icon}>{label}</option>
              ))}
            </select>
          </span>
        </label>

        <button
            type="submit"
            className="min-h-11 rounded-xl bg-emerald-700 px-4 font-bold text-white transition-colors hover:bg-emerald-800"
          >
            {buttonText}
          </button>
      </form>
    </div>
  );
};

export default CategoryForm;
