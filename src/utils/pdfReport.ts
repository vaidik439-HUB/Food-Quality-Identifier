import { jsPDF } from 'jspdf';
import type { BusinessQcRecord, PantryItem } from '../types/bioveritas';

function safeAscii(text: string): string {
  // jsPDF core fonts render Latin/ASCII reliably; strip emojis/control chars safely
  return String(text || '')
    .replace(/[^\x20-\x7E\u00A0-\u024F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function exportPantryInsightsPdf(items: PantryItem[], avgScore: number): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const dateStr = new Date().toISOString().slice(0, 10);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Food Quality Identifier 2.0 - Pantry & Freshness Report', 40, 48);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(90);
  doc.text(`Generated: ${dateStr} | Total Items: ${items.length} | Avg Freshness Score: ${avgScore}%`, 40, 66);
  doc.text(
    'Disclaimer: Visual scores & expiry dates are screening tools only and do not verify invisible bacteria or toxins.',
    40,
    80
  );

  doc.setTextColor(20);
  let y = 110;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Food Item', 40, y);
  doc.text('Score', 240, y);
  doc.text('Status', 295, y);
  doc.text('Expiry Date', 370, y);
  doc.text('Storage', 455, y);
  doc.line(40, y + 6, 555, y + 6);
  y += 22;

  doc.setFont('helvetica', 'normal');
  for (const item of items.slice(0, 45)) {
    if (y > 760) {
      doc.addPage();
      y = 50;
    }
    const name = safeAscii(item.diagnostic.itemName).slice(0, 34) || 'Food Item';
    const score = `${item.diagnostic.freshnessScore}%`;
    const status = safeAscii(item.status).slice(0, 12);
    const expiry = item.expiryDate || '-';
    const storage = safeAscii(item.storageZone || item.storageCondition).slice(0, 18);

    doc.text(name, 40, y);
    doc.text(score, 240, y);
    doc.text(status, 295, y);
    doc.text(expiry, 370, y);
    doc.text(storage, 455, y);
    y += 18;
  }

  doc.save(`food-quality-pantry-report-${dateStr}.pdf`);
}

export function exportBusinessQcPdf(records: BusinessQcRecord[]): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const dateStr = new Date().toISOString().slice(0, 10);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Food Quality Identifier 2.0 - Business Receiving QC Log', 40, 48);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(90);
  const passCount = records.filter((r) => r.decision === 'Pass').length;
  doc.text(`Generated: ${dateStr} | Total Batches: ${records.length} | Passed: ${passCount}`, 40, 66);

  doc.setTextColor(20);
  let y = 98;
  doc.setFont('helvetica', 'bold');
  doc.text('Batch / Item', 40, y);
  doc.text('Supplier', 210, y);
  doc.text('Temp', 330, y);
  doc.text('Qty (kg)', 385, y);
  doc.text('Decision', 445, y);
  doc.text('Date', 505, y);
  doc.line(40, y + 6, 555, y + 6);
  y += 22;

  doc.setFont('helvetica', 'normal');
  for (const rec of records.slice(0, 40)) {
    if (y > 760) {
      doc.addPage();
      y = 50;
    }
    doc.text(safeAscii(`${rec.batchCode ? `[${rec.batchCode}] ` : ''}${rec.itemName}`).slice(0, 30), 40, y);
    doc.text(safeAscii(rec.supplier || '-').slice(0, 20), 210, y);
    doc.text(`${rec.receivedTempC} C`, 330, y);
    doc.text(`${rec.quantityKg}`, 385, y);
    doc.text(rec.decision, 445, y);
    doc.text(rec.createdAt.slice(0, 10), 505, y);
    y += 18;
  }

  doc.save(`food-quality-business-qc-${dateStr}.pdf`);
}
