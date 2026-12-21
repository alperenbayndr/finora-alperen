import { useEffect, type ReactNode, useRef } from "react";
import { Field, useText } from "../ui";
export type Row = Record<string, any>;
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
    <div className="metrics">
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
    <dialog ref={ref} onCancel={close}>
      <div className="sectionline">
        <h2>{title}</h2>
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
