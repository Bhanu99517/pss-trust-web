import * as XLSX from 'xlsx';

/**
 * Utility to format and trigger a download of an Excel (.xlsx) file
 * with custom column widths and sheet naming.
 */
export function exportJsonToExcel<T extends Record<string, any>>(
  data: T[],
  fileName: string,
  sheetName: string = 'Sheet1'
) {
  if (!data || data.length === 0) {
    alert('No data available to export based on current filters.');
    return;
  }

  // Create worksheet
  const worksheet = XLSX.utils.json_to_sheet(data);

  // Auto-calculate column widths
  const keys = Object.keys(data[0] || {});
  const colWidths = keys.map((key) => {
    let maxLen = key.length;
    for (let i = 0; i < Math.min(data.length, 100); i++) {
      const val = data[i][key];
      if (val !== undefined && val !== null) {
        const strVal = String(val);
        if (strVal.length > maxLen) {
          maxLen = Math.min(strVal.length, 60); // Cap at 60 to prevent enormous columns
        }
      }
    }
    return { wch: Math.max(maxLen + 3, 12) };
  });

  worksheet['!cols'] = colWidths;

  // Create workbook and append worksheet
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.substring(0, 31)); // Excel limit is 31 chars

  // Generate file and trigger download
  const safeFileName = fileName.replace(/[^a-zA-Z0-9_-]/g, '_');
  XLSX.writeFile(workbook, `${safeFileName}.xlsx`);
}

/**
 * Export multiple sheets into a single Excel workbook
 */
export function exportMultiSheetExcel(
  sheets: { name: string; data: Record<string, any>[] }[],
  fileName: string
) {
  const workbook = XLSX.utils.book_new();
  let addedAny = false;

  sheets.forEach(({ name, data }) => {
    if (data && data.length > 0) {
      const worksheet = XLSX.utils.json_to_sheet(data);

      const keys = Object.keys(data[0] || {});
      const colWidths = keys.map((key) => {
        let maxLen = key.length;
        for (let i = 0; i < Math.min(data.length, 50); i++) {
          const val = data[i][key];
          if (val !== undefined && val !== null) {
            const strVal = String(val);
            if (strVal.length > maxLen) {
              maxLen = Math.min(strVal.length, 60);
            }
          }
        }
        return { wch: Math.max(maxLen + 3, 12) };
      });

      worksheet['!cols'] = colWidths;
      XLSX.utils.book_append_sheet(workbook, worksheet, name.substring(0, 31));
      addedAny = true;
    }
  });

  if (!addedAny) {
    alert('No data available across filters to export.');
    return;
  }

  const safeFileName = fileName.replace(/[^a-zA-Z0-9_-]/g, '_');
  XLSX.writeFile(workbook, `${safeFileName}.xlsx`);
}
