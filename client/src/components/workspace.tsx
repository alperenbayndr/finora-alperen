import { useEffect, type ReactNode, useRef } from "react";
import { Field, useText } from "./ui";
export type Row = Record<string, any>;
// Small outlined buttons inside list rows and tables.
const smallButtons =
  "[&_button]:inline-flex [&_button]:items-center [&_button]:justify-center [&_button]:gap-[14px] [&_button]:rounded-[8px] [&_button]:bg-[#8299c316] [&_button]:px-[9px] [&_button]:py-[5px] [&_button]:text-[11px] [&_button]:font-semibold [&_button]:text-inherit [&_button]:min-h-[30px] [&_button]:[border:1px_solid_var(--line)]";
// One row of a list: label on the left, value or actions on the right.
export const lineItem =
  "flex items-center justify-between gap-[18px] py-[11px] text-[13px] [border-bottom:1px_solid_var(--line)] last:[border:0] [&_small]:block [&_small]:text-[11px] [&_small]:text-[color:var(--muted)] " +
  smallButtons;
// Scrollable bordered table.
export const tableWrap =
  "overflow-auto rounded-[9px] [border:1px_solid_var(--line)] max-[480px]:text-[12px] print:overflow-visible [&_table]:w-full [&_table]:border-collapse [&_table]:text-left [&_table]:text-[13px] [&_td]:p-[13px] [&_td]:[border-bottom:1px_solid_var(--line)] [&_th]:p-[13px] [&_th]:text-[11px] [&_th]:text-[color:var(--muted)] [&_th]:[border-bottom:1px_solid_var(--line)] print:[&_th]:text-[#555] print:[&_tr]:break-inside-avoid " +
  smallButtons;
// Row of filters and actions above a list; the primary button sits on the right.
export const toolbar =
  "my-[18px] flex flex-wrap items-center justify-start gap-[18px] [&_.primary]:ml-auto max-[760px]:[&_.primary]:ml-0 max-[480px]:[&>input]:w-full";
// Row of figures (label + large number). "metrics" stays as a test hook.
export const metricsRow =
  "metrics my-[22px] flex flex-wrap gap-0 [border-block:1px_solid_var(--line)] print:break-inside-avoid [&>div]:min-w-0 [&>div]:pb-[16px] [&>div]:pl-0 [&>div]:pr-[14px] [&>div]:pt-[16px] [&>div]:[flex:1_1_130px] max-[760px]:[&>div]:basis-[44%] [&_div]:text-[12px] [&_span]:text-[12px] [&_span]:text-[color:var(--muted)] print:[&_span]:text-[#555] [&_strong]:mt-[6px] [&_strong]:block [&_strong]:text-[length:clamp(18px,1.65vw,30px)] [&_strong]:tracking-[-0.043em] [&_strong]:[overflow-wrap:anywhere]";
// Two panels side by side; 1:1 below 1000px and stacked below 760px.
export const twoColumns =
  "grid grid-cols-[1.4fr_1fr] gap-[16px] max-[1000px]:grid-cols-[1fr_1fr] max-[760px]:grid-cols-[1fr]";
export const sum = (rows: Row[], field: string) =>
  rows.reduce((s, r) => s + Number(r[field]), 0);
export function cat(w: Row, id: string, tr: boolean) {
  return w.categories.find((c: Row) => c.id === id)?.[tr ? "tr" : "en"] ?? id;
}
export function Amount({
  name = "amount",
  value,
  label,
}: {
  name?: string;
  value?: string;
  label?: string;
}) {
  const { t } = useText();
  return (
    <Field
      name={name}
      label={label ?? t("Amount (TRY)", "Tutar (TRY)")}
      type="number"
      min=".01"
      step=".01"
      value={value}
    />
  );
}
export function Metrics({ items }: { items: [string, string][] }) {
  return (
    <div className={metricsRow}>
      {items.map(([label, val]) => (
        <div key={label}>
          <span>{label}</span>
          <strong>{val}</strong>
        </div>
      ))}
    </div>
  );
}
export function Panel({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="mx-0 mb-4 mt-0 min-w-0 rounded-[10px] border border-solid border-[color:var(--line)] bg-[var(--panel)] p-[22px] print:border-[#ccc] print:bg-white [&_.form]:my-[14px] [&_details]:py-2.5 [&_h2]:mb-[17px] [&_h2]:text-[21px] [&_h2]:tracking-[-0.035em] [&_small]:text-[color:var(--muted)] print:[&_small]:text-[#555] [&_summary]:cursor-pointer">
      <h2>{title}</h2>
      {children}
    </section>
  );
}
export function Modal({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    { t } = useText();
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      className="max-w-[min(500px,92vw)] rounded-[13px] bg-[var(--panel)] p-[24px] text-[color:var(--ink)] [border:1px_solid_var(--line)] backdrop:bg-[#02060ec9] backdrop:[backdrop-filter:blur(4px)] [&_:where(.form)]:mt-[15px] [&_:where(.form)]:grid [&_:where(.form)]:grid-cols-[1fr]"
    >
      <div className="sectionline">
        <h2 className="m-0 text-[21px]">{title}</h2>
        <button className="soft" onClick={close}>
          {t("Close", "Kapat")}
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function valuation(w: Row, markets: Row[]) {
  let value = +w.account.cash,
    complete = true;
  const allocation = [{ name: "TRY", value }];
  for (const h of w.holdings) {
    const q = markets.find((a) => a.symbol === h.symbol)?.quote;
    if (!q) {
      complete = false;
      continue;
    }
    const v = Number(h.quantity) * Number(q.price);
    value += v;
    allocation.push({ name: h.symbol, value: v });
  }
  return { value, complete, allocation };
}
