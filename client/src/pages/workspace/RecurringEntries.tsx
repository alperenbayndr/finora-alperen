import { useState } from "react";
import { Empty, Field, Form, today, useText } from "../../components/ui";
import {
  Amount,
  cat,
  Modal,
  type Row,
  lineItem,
} from "../../components/workspace";
import { entryService } from "../../services/entries";

export function RecurringEntries({ w }: { w: Row }) {
  const { t, tr, date, money } = useText();
  const [remove, setRemove] = useState<Row | null>(null);
  const rules: Row[] = w.recurringEntries ?? [];
  return (
    <>
      <p>
        {t(
          "Finora adds due transactions when you open the workspace. Short months use the last calendar day.",
          "Finora, çalışma alanını açtığında tarihi gelen işlemleri ekler. Kısa aylarda ayın son günü kullanılır.",
        )}
      </p>
      <Form
        save={entryService.createRecurring}
        label={t("Add monthly transaction", "Aylık işlem ekle")}
      >
        <Field name="kind" label={t("Type", "Tür")} value="expense">
          <option value="expense">{t("Expense", "Gider")}</option>
          <option value="income">{t("Income", "Gelir")}</option>
        </Field>
        <Amount />
        <Field name="categoryId" label={t("Category", "Kategori")}>
          {w.categories.map((c: Row) => (
            <option key={c.id} value={c.id}>
              {c[tr ? "tr" : "en"]}
            </option>
          ))}
        </Field>
        <Field
          type="date"
          name="date"
          min={today()}
          value={today()}
          label={t("First date", "İlk tarih")}
        />
        <Field
          name="note"
          label={t("Description", "Açıklama")}
          maxLength={256}
          required={false}
        />
      </Form>
      {rules.length ? (
        rules.map((r) => (
          <div className={lineItem} key={r.id}>
            <span>
              {r.note || cat(w, r.categoryId, tr)}
              <small>
                {date(r.nextDate)} · {money(r.amount)}
              </small>
            </span>
            <button className="soft" onClick={() => setRemove(r)}>
              {t("Stop", "Durdur")}
            </button>
          </div>
        ))
      ) : (
        <Empty />
      )}
      {remove && (
        <Modal
          title={t("Stop monthly transaction?", "Aylık işlem durdurulsun mu?")}
          close={() => setRemove(null)}
        >
          <p>
            {t(
              "Previously recorded transactions are kept.",
              "Daha önce eklenen işlemler korunur.",
            )}
          </p>
          <Form
            save={() => entryService.removeRecurring(remove.id)}
            after={() => setRemove(null)}
            label={t("Stop monthly transaction", "Aylık işlemi durdur")}
          >
            {null}
          </Form>
        </Modal>
      )}
    </>
  );
}
