import { useState } from "react";
import { Field, Form, Empty, today, useText } from "../../components/ui";
import {
  type Row,
  sum,
  cat,
  Amount,
  Panel,
  Modal,
} from "../../components/workspace";
import { budgetService, goalService } from "../../services/planning";
export function BudgetRows({
  w,
  month,
  edit,
  remove,
}: {
  w: Row;
  month: string;
  edit?: (b: Row) => void;
  remove?: (b: Row) => void;
}) {
  const { t, tr, money, num } = useText(),
    rows = w.budgets.filter((b: Row) => b.month === month);
  const prior = new Date(month + "-01T12:00:00Z");
  prior.setUTCMonth(prior.getUTCMonth() - 1);
  return rows.length ? (
    rows.map((b: Row) => {
      const amounts = (m: string) =>
          sum(
            w.entries.filter(
              (v: Row) =>
                v.categoryId === b.categoryId &&
                v.kind === "expense" &&
                v.date.startsWith(m),
            ),
            "amount",
          ),
        spent = amounts(month),
        pct = (spent / Number(b.amount)) * 100;
      return (
        <div className="my-[18px] [&_.sectionline]:text-[13px]" key={b.id}>
          <div className="sectionline">
            <b>{cat(w, b.categoryId, tr)}</b>
            <span>
              {money(spent)} / {money(b.amount)}
            </span>
          </div>
          <progress max="100" value={Math.min(100, pct)} />
          <small>
            {num(Number(pct.toFixed(1)))}% · {t("Previous month", "Önceki ay")}{" "}
            {money(amounts(prior.toISOString().slice(0, 7)))}{" "}
            {pct > 100
              ? t(" · Budget exceeded", " · Bütçe aşıldı")
              : pct === 100
                ? t(" · Limit reached", " · Limite ulaşıldı")
                : pct >= 80
                  ? t(" · Near limit", " · Limite yaklaşıldı")
                  : ""}
          </small>
          {edit && remove && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button className="soft" onClick={() => edit(b)}>
                {t("Edit", "Düzenle")}
              </button>
              <button className="soft" onClick={() => remove(b)}>
                {t("Delete", "Sil")}
              </button>
            </div>
          )}
        </div>
      );
    })
  ) : (
    <Empty />
  );
}
export function Budgets({ w }: { w: Row }) {
  const { t, tr, money } = useText(),
    [month, m] = useState(today().slice(0, 7)),
    [editing, edit] = useState<Row | null>(null),
    [removing, remove] = useState<Row | null>(null);
  return (
    <>
      <label>
        {t("Month", "Ay")}
        <input
          type="month"
          value={month}
          onChange={(e) => e.target.value && m(e.target.value)}
        />
      </label>
      <Panel title={t("Monthly limits", "Aylık limitler")}>
        <BudgetRows w={w} month={month} edit={edit} remove={remove} />
      </Panel>
      <Panel title={t("Set a category limit", "Kategori limiti belirle")}>
        <Form save={(v) => budgetService.set(month, v)}>
          <Field name="categoryId" label={t("Category", "Kategori")}>
            {w.categories.map((c: Row) => (
              <option value={c.id} key={c.id}>
                {c[tr ? "tr" : "en"]}
              </option>
            ))}
          </Field>
          <Amount />
        </Form>
      </Panel>
      {editing && (
        <Modal
          title={
            t("Edit limit", "Limiti düzenle") +
            " · " +
            cat(w, editing.categoryId, tr)
          }
          close={() => edit(null)}
        >
          <Form
            save={(v) => budgetService.update(editing.id, v)}
            after={() => edit(null)}
            label={t("Confirm changes", "Değişiklikleri onayla")}
          >
            <Amount value={editing.amount} />
          </Form>
        </Modal>
      )}
      {removing && (
        <Modal
          title={t("Delete this limit?", "Bu limit silinsin mi?")}
          close={() => remove(null)}
        >
          <p>
            {cat(w, removing.categoryId, tr)} · {removing.month} ·{" "}
            {money(removing.amount)}
          </p>
          <Form
            save={() => budgetService.remove(removing.id)}
            after={() => remove(null)}
            label={t("Confirm deletion", "Silmeyi onayla")}
          >
            {null}
          </Form>
        </Modal>
      )}
    </>
  );
}
export function Goals({ w }: { w: Row }) {
  const { t, money, date } = useText(),
    [editing, edit] = useState<Row | null>(null),
    [removing, remove] = useState<Row | null>(null);
  return (
    <>
      <Panel title={t("Create a goal", "Hedef oluştur")}>
        <Form save={goalService.create}>
          <Field name="name" label={t("Goal name", "Hedef adı")} />
          <Amount name="target" label={t("Target (TRY)", "Hedef (TRY)")} />
          <Field
            name="date"
            type="date"
            min={today()}
            label={t("Target date", "Hedef tarihi")}
          />
        </Form>
      </Panel>
      {w.goals.map((g: Row) => (
        <Panel key={g.id} title={g.name}>
          <p>
            {money(sum(g.contributions, "amount"))} / {money(g.target)} ·{" "}
            {date(g.date)}
          </p>
          <progress max={+g.target} value={sum(g.contributions, "amount")} />
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="soft" onClick={() => edit(g)}>
              {t("Edit", "Düzenle")}
            </button>
            <button className="soft" onClick={() => remove(g)}>
              {t("Delete", "Sil")}
            </button>
          </div>
          <Form
            label={t("Add contribution", "Katkı ekle")}
            save={(v) => goalService.contribute(g.id, v)}
          >
            <Amount />
          </Form>
          <details>
            <summary>{t("Contribution history", "Katkı geçmişi")}</summary>
            {g.contributions.map((v: Row) => (
              <p key={v.id}>
                {date(v.createdAt)} · {money(v.amount)}
              </p>
            ))}
          </details>
        </Panel>
      ))}
      {editing && (
        <Modal
          title={t("Edit goal", "Hedefi düzenle")}
          close={() => edit(null)}
        >
          <Form
            save={(v) => goalService.update(editing.id, v)}
            after={() => edit(null)}
            label={t("Confirm changes", "Değişiklikleri onayla")}
          >
            <Field
              name="name"
              label={t("Goal name", "Hedef adı")}
              value={editing.name}
              maxLength={80}
            />
            <Amount
              name="target"
              label={t("Target (TRY)", "Hedef (TRY)")}
              value={editing.target}
            />
            <Field
              name="date"
              type="date"
              label={t("Target date", "Hedef tarihi")}
              value={editing.date.slice(0, 10)}
            />
          </Form>
        </Modal>
      )}
      {removing && (
        <Modal
          title={t("Delete this goal?", "Bu hedef silinsin mi?")}
          close={() => remove(null)}
        >
          <p>
            {removing.name} · {money(removing.target)}
          </p>
          <p>
            {t(
              "Its contribution history will be deleted too.",
              "Katkı geçmişi de silinecek.",
            )}
          </p>
          <Form
            save={() => goalService.remove(removing.id)}
            after={() => remove(null)}
            label={t("Confirm deletion", "Silmeyi onayla")}
          >
            {null}
          </Form>
        </Modal>
      )}
    </>
  );
}
