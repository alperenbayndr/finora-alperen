import { useState } from "react";
import {
  Field,
  Form,
  Empty,
  today,
  entryNote,
  useText,
} from "../../components/ui";
import {
  type Row,
  cat,
  Amount,
  Modal,
  toolbar,
  tableWrap,
} from "../../components/workspace";
import { ImportEntries } from "./ImportEntries";
import { RecurringEntries } from "./RecurringEntries";
import { entryService } from "../../services/entries";
export function Entries({ w }: { w: Row }) {
  const { t, tr, date, money } = useText(),
    [search, q] = useState(""),
    [kind, k] = useState(""),
    [sort, s] = useState("date"),
    [page, p] = useState(0),
    [editing, edit] = useState<Row | null>(null),
    [del, d] = useState<Row | null>(null);
  const rows = w.entries
    .filter(
      (r: Row) =>
        (!kind || r.kind === kind) &&
        (r.note + " " + cat(w, r.categoryId, tr))
          .toLocaleLowerCase()
          .includes(search.toLocaleLowerCase()),
    )
    .sort((a: Row, b: Row) =>
      sort === "amount"
        ? Number(b.amount) - Number(a.amount)
        : sort === "old"
          ? a.date.localeCompare(b.date)
          : b.date.localeCompare(a.date),
    );
  const max = Math.max(0, Math.ceil(rows.length / 10) - 1),
    current = Math.min(page, max);
  const [tools, setTools] = useState<"import" | "recurring" | null>(null);
  return (
    <>
      <div className={toolbar}>
        <input
          placeholder={t("Search transactions", "İşlem ara")}
          aria-label={t("Search", "Ara")}
          value={search}
          onChange={(e) => {
            q(e.target.value);
            p(0);
          }}
        />
        <select
          aria-label={t("Type", "Tür")}
          value={kind}
          onChange={(e) => {
            k(e.target.value);
            p(0);
          }}
        >
          <option value="">{t("All types", "Tüm türler")}</option>
          <option value="income">{t("Income", "Gelir")}</option>
          <option value="expense">{t("Expense", "Gider")}</option>
        </select>
        <select
          aria-label={t("Sort", "Sırala")}
          value={sort}
          onChange={(e) => s(e.target.value)}
        >
          <option value="date">{t("Newest first", "En yeni")}</option>
          <option value="old">{t("Oldest first", "En eski")}</option>
          <option value="amount">
            {t("Highest amount", "En yüksek tutar")}
          </option>
        </select>
        <button className="primary" onClick={() => edit({})}>
          {t("Add transaction", "İşlem ekle")} +
        </button>
      </div>
      <div className={toolbar}>
        <button className="soft" onClick={() => setTools("import")}>
          {t("Import CSV", "CSV içe aktar")}
        </button>
        <button className="soft" onClick={() => setTools("recurring")}>
          {t("Monthly transactions", "Aylık işlemler")}
        </button>
      </div>
      {tools && (
        <Modal
          title={
            tools === "import"
              ? t("Import CSV", "CSV içe aktar")
              : t("Monthly transactions", "Aylık işlemler")
          }
          close={() => setTools(null)}
        >
          {tools === "import" ? (
            <ImportEntries w={w} />
          ) : (
            <RecurringEntries w={w} />
          )}
        </Modal>
      )}
      <div className={tableWrap}>
        <table>
          <thead>
            <tr>
              {[
                t("Date", "Tarih"),
                t("Description", "Açıklama"),
                t("Category", "Kategori"),
                t("Amount", "Tutar"),
                "",
              ].map((h, i) => (
                <th key={i}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(current * 10, current * 10 + 10).map((r: Row) => (
              <tr key={r.id}>
                <td>{date(r.date)}</td>
                <td>
                  {entryNote(
                    r.note,
                    w.account.email.endsWith("@demo.invalid"),
                    tr,
                  )}
                </td>
                <td>{cat(w, r.categoryId, tr)}</td>
                <td>
                  {r.kind === "income" ? "+" : "−"}
                  {money(r.amount)}
                </td>
                <td>
                  <button onClick={() => edit(r)}>
                    {t("Edit", "Düzenle")}
                  </button>{" "}
                  <button onClick={() => d(r)}>{t("Delete", "Sil")}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <Empty />}
      </div>
      <div className="my-[15px] flex items-center justify-end gap-[10px]">
        <button
          className="soft"
          disabled={!current}
          onClick={() => p(current - 1)}
        >
          ←
        </button>{" "}
        {current + 1} / {max + 1}{" "}
        <button
          className="soft"
          disabled={current === max}
          onClick={() => p(current + 1)}
        >
          →
        </button>
      </div>
      {editing && (
        <Modal
          title={
            editing.id
              ? t("Edit transaction", "İşlemi düzenle")
              : t("New transaction", "Yeni işlem")
          }
          close={() => edit(null)}
        >
          <Form
            save={(v) =>
              editing.id
                ? entryService.update(editing.id, v)
                : entryService.create(v)
            }
            after={() => edit(null)}
            label={
              editing.id
                ? t("Confirm changes", "Değişiklikleri onayla")
                : t("Save", "Kaydet")
            }
          >
            <Field
              label={t("Type", "Tür")}
              name="kind"
              value={editing.kind ?? "expense"}
            >
              <option value="expense">{t("Expense", "Gider")}</option>
              <option value="income">{t("Income", "Gelir")}</option>
            </Field>
            <Amount value={editing.amount} />
            <Field
              name="categoryId"
              label={t("Category", "Kategori")}
              value={editing.categoryId}
            >
              {w.categories.map((c: Row) => (
                <option value={c.id} key={c.id}>
                  {c[tr ? "tr" : "en"]}
                </option>
              ))}
            </Field>
            <Field
              type="date"
              name="date"
              label={t("Date", "Tarih")}
              value={editing.date?.slice(0, 10) ?? today()}
            />
            <Field
              name="note"
              label={t("Description", "Açıklama")}
              required={false}
              value={editing.note}
              maxLength={256}
            />
          </Form>
        </Modal>
      )}
      {del && (
        <Modal
          title={t("Delete this transaction?", "Bu işlem silinsin mi?")}
          close={() => d(null)}
        >
          <p>
            {del.note} · {money(del.amount)}
          </p>
          <Form
            save={() => entryService.remove(del.id)}
            label={t("Confirm deletion", "Silmeyi onayla")}
            after={() => d(null)}
          >
            {null}
          </Form>
        </Modal>
      )}
    </>
  );
}
