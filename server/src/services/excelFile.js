import crypto from 'node:crypto';
import ExcelJS from 'exceljs';
import { getGridFsBucket } from '../config/database.js';

export function validateWorkbookBuffer(buffer) {
  if (buffer.length < 4) throw Object.assign(new Error('File is too small or malformed'), { statusCode: 400, code: 'INVALID_EXCEL' });
  if (buffer.subarray(0, 4).toString('hex') !== '504b0304') {
    throw Object.assign(new Error('Only XLSX files are supported'), { statusCode: 400, code: 'INVALID_EXCEL_FORMAT' });
  }
  if (buffer.includes(Buffer.from('[Content_Types].xml'))) return;
  throw Object.assign(new Error('Not a valid XLSX workbook'), { statusCode: 400, code: 'INVALID_EXCEL' });
}

export function hashBuffer(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

export async function storeInGridFs(buffer, metadata) {
  const bucket = getGridFsBucket();
  return new Promise((resolve, reject) => {
    const upload = bucket.openUploadStream(metadata.originalFileName, { metadata });
    upload.on('error', reject);
    upload.on('finish', () => resolve(upload.id));
    upload.end(buffer);
  });
}

export async function readGridFsBuffer(fileId) {
  const bucket = getGridFsBucket();
  return new Promise((resolve, reject) => {
    const chunks = [];
    const stream = bucket.openDownloadStream(fileId);
    stream.on('data', (chunk) => chunks.push(chunk));
    stream.on('error', reject);
    stream.on('end', () => resolve(Buffer.concat(chunks)));
  });
}

export async function parseWorkbookPreview(buffer) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const maxRows = 5000;
  const maxCols = 200;
  const maxSheets = 50;
  if (workbook.worksheets.length > maxSheets) {
    throw Object.assign(new Error('Workbook exceeds worksheet limit'), { statusCode: 400, code: 'EXCEL_LIMIT_EXCEEDED' });
  }
  const worksheets = workbook.worksheets.map((sheet) => {
    const rows = [];
    const rowCount = Math.min(sheet.rowCount, maxRows);
    const columnCount = Math.min(sheet.columnCount, maxCols);
    for (let rowNumber = 1; rowNumber <= rowCount; rowNumber += 1) {
      const row = sheet.getRow(rowNumber);
      const cells = [];
      for (let columnNumber = 1; columnNumber <= columnCount; columnNumber += 1) {
        const cell = row.getCell(columnNumber);
        let value = cell.value;
        if (value && typeof value === 'object') {
          if (Object.prototype.hasOwnProperty.call(value, 'result')) value = value.result;
          else if (Object.prototype.hasOwnProperty.call(value, 'text')) value = value.text;
          else value = String(value);
        }
        cells.push({
          value: value == null ? '' : String(value),
          style: {
            bold: Boolean(cell.font?.bold),
            italic: Boolean(cell.font?.italic),
            align: cell.alignment?.horizontal || 'left'
          }
        });
      }
      rows.push({ number: rowNumber, cells });
    }
    return { name: sheet.name, rowCount: rowCount, columnCount, rows };
  });
  return { name: workbook.title || 'Workbook', worksheets };
}
