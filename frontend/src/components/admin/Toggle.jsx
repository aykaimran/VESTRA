/**
 * The on/off switch used by the discounts screen and its editor.
 */

export default function Toggle({ checked, onChange, label, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={(event) => {
        event.stopPropagation();
        onChange(!checked);
      }}
      className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        checked
          ? "border-emerald-400/40 bg-emerald-500/80"
          : "border-white/10 bg-white/10"
      }`}
    >
      <span
        aria-hidden="true"
        className={`absolute left-[2px] top-[2px] h-[18px] w-[18px] rounded-full bg-cream transition-transform ${
          checked ? "translate-x-[20px]" : "translate-x-0"
        }`}
      />
    </button>
  );
}
