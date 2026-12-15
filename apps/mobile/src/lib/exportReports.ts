import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import * as Print from "expo-print";
import { reportHtml, toCsv } from "@cowly/shared";

/** Real export: writes the file, then opens the OS share sheet.
 * Throws honestly when sharing is unavailable on the device. */
export async function exportCsv(filename: string, headers: string[],
  rows: (readonly unknown[])[]): Promise<string> {
  if (!rows.length) throw new Error("لا توجد بيانات لتصديرها في هذه الفترة.");
  const uri = `${FileSystem.cacheDirectory}${filename}.csv`;
  // UTF-8 BOM so Excel renders Arabic correctly.
  await FileSystem.writeAsStringAsync(uri, "\uFEFF" + toCsv(headers, rows),
    { encoding: FileSystem.EncodingType.UTF8 });
  if (!(await Sharing.isAvailableAsync()))
    throw new Error(`حُفظ الملف محلياً (${uri}) لكن المشاركة غير متاحة على هذا الجهاز.`);
  await Sharing.shareAsync(uri, { mimeType: "text/csv", dialogTitle: filename });
  return uri;
}

export async function exportPdf(title: string, headers: string[],
  rows: (readonly unknown[])[]): Promise<string> {
  if (!rows.length) throw new Error("لا توجد بيانات لتصديرها في هذه الفترة.");
  const { uri } = await Print.printToFileAsync({ html: reportHtml(title, headers, rows) });
  if (!(await Sharing.isAvailableAsync()))
    throw new Error(`أُنشئ ملف PDF محلياً (${uri}) لكن المشاركة غير متاحة على هذا الجهاز.`);
  await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle: title });
  return uri;
}
