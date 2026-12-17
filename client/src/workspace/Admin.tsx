import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, Field, Form, query, useText, useError } from "../ui";
import { type Row, Metrics, Panel } from "./shared";
export function Admin({ w }: { w: Row }) {
  const { t, tr } = useText(),
    err = useError(),
    [msg, s] = useState("");
  const { data } = useQuery({
    queryKey: ["admin"],
    queryFn: () => api("/admin"),
  });
  async function update(path: string, v: Row) {
    try {
      await api("/admin/" + path, "PATCH", v);
      await query.invalidateQueries();
      s(t("Saved.", "Kaydedildi."));
    } catch (x) {
      s(err(x));
    }
  }
  if (!data) return <p>…</p>;
  return (
    <>
      <Metrics
        items={[
          [t("Users", "Kullanıcılar"), String(data.users.length)],
          [t("Transactions", "İşlemler"), String(data.transactions)],
          [t("Trades", "Sanal işlemler"), String(data.trades)],
        ]}
      />
      <output>{msg}</output>
      <Panel title={t("Users", "Kullanıcılar")}>
        {data.users.map((u: Row) => (
          <div className="lineitem" key={u.id}>
            <span>
              {u.name}
              <small>{u.email}</small>
            </span>
            <select
              disabled={w.account.email === u.email}
              aria-label={t("Role", "Rol")}
              value={u.role}
              onChange={(e) =>
                update("users/" + u.id, { role: e.target.value })
              }
            >
              <option value="user">{t("User", "Kullanıcı")}</option>
              <option value="admin">{t("Admin", "Yönetici")}</option>
            </select>
            <button
              disabled={w.account.email === u.email}
              onClick={() => update("users/" + u.id, { active: !u.active })}
            >
              {u.active
                ? t("Disable", "Devre dışı bırak")
                : t("Enable", "Etkinleştir")}
            </button>
          </div>
        ))}
      </Panel>
      <Panel title={t("Available assets", "Kullanılabilir varlıklar")}>
        {data.assets.map((a: Row) => (
          <label className="check" key={a.symbol}>
            <input
              type="checkbox"
              checked={a.enabled}
              onChange={(e) =>
                update("assets/" + a.symbol, { enabled: e.target.checked })
              }
            />
            {a[tr ? "tr" : "en"]}
          </label>
        ))}
      </Panel>
      <Panel title={t("Default categories", "Varsayılan kategoriler")}>
        <p>{w.categories.map((c: Row) => c.id).join(" · ")}</p>
        <Form save={(v) => api("/admin/categories", "POST", v)}>
          <Field
            name="id"
            label={t(
              "Category ID (new or existing)",
              "Kategori kodu (yeni veya mevcut)",
            )}
          />
          <Field name="en" label="English" />
          <Field name="tr" label="Türkçe" />
        </Form>
      </Panel>
    </>
  );
}
