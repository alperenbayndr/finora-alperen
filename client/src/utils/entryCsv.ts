export const headers = ["date", "kind", "amount", "categoryId", "note"];

export function readCsv(text: string) {
  const input = text.replace(/^\uFEFF/, "").trimEnd();
  const delimiter = input.split(/\r?\n/, 1)[0].includes(";") ? ";" : ",";
  const cell =
    delimiter === ";"
      ? /(?:"((?:[^"]|"")*)"|([^;"\r\n]*))([;]|\r\n|\r|\n|$)/y
      : /(?:"((?:[^"]|"")*)"|([^,"\r\n]*))([,]|\r\n|\r|\n|$)/y;
  const lines: string[][] = [];
  let row: string[] = [];
  while (cell.lastIndex < input.length) {
    const match = cell.exec(input);
    if (!match) throw Error("csv");
    row.push((match[1]?.replaceAll('""', '"') ?? match[2]).trim());
    if (match[3] !== delimiter) {
      if (row.some(Boolean)) lines.push(row);
      row = [];
    }
  }
  if (row.length) lines.push([...row, ""]);
  if (
    lines.shift()?.join(",") !== headers.join(",") ||
    !lines.length ||
    lines.length > 200
  ) {
    throw Error("csv");
  }
  return lines.map((values) => {
    const [date, kind, rawAmount, categoryId, note] = values;
    const amount = rawAmount?.replace(",", ".");
    const parsed = new Date(date);
    if (
      values.length !== headers.length ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(+parsed) ||
      parsed.toISOString().slice(0, 10) !== date ||
      !["income", "expense"].includes(kind) ||
      !/^\d{1,12}(\.\d{1,2})?$/.test(amount) ||
      Number(amount) <= 0 ||
      note.length > 256
    ) {
      throw Error("csv");
    }
    return { date, kind, amount, categoryId, note };
  });
}
