import { useState } from "react";
import { Form, today, useText } from "../../components/ui";
import { cat, type Row, tableWrap } from "../../components/workspace";

import { headers, readCsv } from "../../utils/entryCsv";
import { entryService } from "../../services/entries";

export function ImportEntries({ w }: { w: Row }) {
  const { t, tr, money, date } = useText();
  const [rows, setRows] = useState<ReturnType<typeof readCsv>>([]);
  const [message, setMessage] = useState("");
  const [reading, setReading] = useState(false);
  return (
    <>
      <p>
        {t(
          "Use the template headers, YYYY-MM-DD dates, positive TRY amounts, and income or expense. Import up to 200 rows at a time.",
          "Şablon başlıklarını, YYYY-AA-GG tarihlerini, pozitif TL tutarlarını ve income veya expense türünü kullan. Bir seferde en fazla 200 satır aktar.",
        )}
      </p>
      <a
        className="soft"
        download="finora-import.csv"
        href={
          "data:text/csv;charset=utf-8," +
          encodeURIComponent(
            headers.join(",") +
              "\n" +
              today() +
              ",expense,100.50," +
              (w.categories[0]?.id ?? "food") +
              ",Example\n",
          )
        }
      >
        {t("Download CSV template", "CSV şablonunu indir")}
      </a>
      <details>
        <summary>{t("Category codes", "Kategori kodları")}</summary>
        <ul>
          {w.categories.map((c: Row) => (
            <li key={c.id}>
              {c[tr ? "tr" : "en"]} · <code>{c.id}</code>
            </li>
          ))}
        </ul>
      </details>
      <input
        type="file"
        accept=".csv,text/csv"
        disabled={reading}
        aria-label={t("CSV file", "CSV dosyası")}
        onChange={async (event) => {
          const file = event.target.files?.[0];
          setRows([]);
          setMessage("");
          if (!file) return;
          setReading(true);
          try {
            if (file.size > 256000) throw Error("csv");
            const parsed = readCsv(await file.text());
            if (new Blob([JSON.stringify(parsed)]).size > 90 * 1024) {
              setMessage(
                t(
                  "The upload is too large. Split it into smaller CSV files.",
                  "Dosya çok büyük. Daha küçük CSV dosyalarına böl.",
                ),
              );
              return;
            }
            if (
              parsed.some(
                (r) => !w.categories.some((c: Row) => c.id === r.categoryId),
              )
            )
              throw Error("csv");
            setRows(parsed);
          } catch {
            setMessage(
              t(
                "Check the CSV format, amounts, dates and category codes.",
                "CSV biçimini, tutarları, tarihleri ve kategori kodlarını kontrol et.",
              ),
            );
          } finally {
            setReading(false);
          }
        }}
      />
      {message && <p role="status">{message}</p>}
      {!!rows.length && (
        <Form
          label={t("Confirm import", "Aktarımı onayla")}
          save={async () => {
            const result = await entryService.importRows(rows);
            setRows([]);
            setMessage(
              t(
                `${result.imported} imported · ${result.skipped} duplicates skipped`,
                `${result.imported} satır aktarıldı · ${result.skipped} tekrar atlandı`,
              ),
            );
          }}
        >
          <div
            className={tableWrap}
            style={{ maxHeight: "40vh", overflow: "auto" }}
          >
            <table>
              <caption>{t("Import preview", "Aktarım önizlemesi")}</caption>
              <thead>
                <tr>
                  {[
                    t("Date", "Tarih"),
                    t("Category", "Kategori"),
                    t("Amount", "Tutar"),
                    t("Description", "Açıklama"),
                  ].map((label) => (
                    <th key={label}>{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, index) => (
                  <tr key={index}>
                    <td>{date(r.date)}</td>
                    <td>{cat(w, r.categoryId, tr)}</td>
                    <td>
                      {r.kind === "expense" ? "−" : "+"}
                      {money(r.amount)}
                    </td>
                    <td>{r.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Form>
      )}
    </>
  );
}
