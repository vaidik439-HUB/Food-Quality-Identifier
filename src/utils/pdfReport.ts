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

export function exportSingleDiagnosticPdf(item: PantryItem): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const dateStr = new Date().toISOString().slice(0, 10);
  const d = item.diagnostic;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Food Quality Identifier - Individual Inspection Report', 40, 48);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(90);
  doc.text(`Generated: ${dateStr} | Scanned: ${item.scannedAt.slice(0, 10)} | Engine: ${item.analysisEngine || 'gemini-vision'}`, 40, 66);

  doc.setTextColor(20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(safeAscii(d.itemName) || 'Food Sample', 40, 96);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Category: ${safeAscii(d.category)} | Verdict: ${safeAscii(d.verdict)} | Freshness Score: ${d.freshnessScore}/100`, 40, 114);
  doc.text(`Confidence: ${Math.round(d.confidence)}% | Microbial Risk (Visual Screening): ${safeAscii(d.microbialRisk)}`, 40, 130);
  doc.text(`Storage Condition: ${safeAscii(item.storageCondition)} | Shelf Life Estimate: ${safeAscii(d.shelfLifeEstimate)}`, 40, 146);

  doc.line(40, 160, 555, 160);

  let y = 182;
  const writeWrapped = (heading: string, body: string) => {
    if (!body) return;
    if (y > 720) {
      doc.addPage();
      y = 50;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(heading, 40, y);
    y += 14;
    doc.setFont('helvetica', 'normal');
    const lines = doc.splitTextToSize(safeAscii(body), 515) as string[];
    doc.text(lines, 40, y);
    y += lines.length * 13 + 10;
  };

  writeWrapped('Recommended Action', d.verdictAction);
  writeWrapped('Surface Texture', `${d.surfaceTextureScore}/100 - ${d.surfaceTextureNote}`);
  writeWrapped('Color / Browning', `${d.browningIndexScore}/100 - ${d.browningIndexNote}`);
  writeWrapped('Moisture / Firmness', `${d.moistureLevelScore}/100 - ${d.moistureLevelNote}`);
  writeWrapped('Observable Spoilage Indicators', (d.spoilageFlags || []).join(', ') || 'No visible severe defects reported.');
  writeWrapped('Visual Screening Summary', d.microbialSummary);
  writeWrapped('Storage Guidance', d.storageRecommendation);
  writeWrapped(
    'Scientific Limitation & Disclaimer',
    d.visualDisclaimer ||
      'Visual AI screening inspects external appearance only. Invisible bacteria (Salmonella, Listeria), chemical residues, and toxins require laboratory testing.'
  );

  const slug = safeAscii(d.itemName).toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32) || 'scan';
  doc.save(`food-inspection-${slug}-${dateStr}.pdf`);
}
