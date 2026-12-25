import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { formatCurrency, formatNumber } from './formatters';

export const formatReportCell = (value, type) => {
  if (value === null || value === undefined || value === '') return '—';
  if (type === 'currency') return formatCurrency(value);
  if (type === 'number') return formatNumber(value);
  if (type === 'percent') return `${Number(value).toFixed(1)}%`;
  return String(value);
};

export const exportReportToPDF = (report, companyName = 'SmartStock AI') => {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const generated = new Date(report.generatedAt || Date.now()).toLocaleString();

  // Brand Header
  doc.setFillColor(11, 21, 40);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 64, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text(`SmartStock AI — ${report.title}`, 36, 30);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(203, 213, 225);
  doc.text(`${companyName} · Generated: ${generated}`, 36, 48);

  // Summary KPIs
  let y = 88;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('Summary Statistics', 36, y);
  y += 10;

  autoTable(doc, {
    startY: y,
    margin: { left: 36, right: 36 },
    head: [report.summary.map((s) => s.label)],
    body: [report.summary.map((s) => formatReportCell(s.value, s.type))],
    theme: 'grid',
    headStyles: { fillColor: [37, 99, 235], textColor: 255, fontSize: 9 },
    bodyStyles: { fontSize: 10, fontStyle: 'bold', textColor: [15, 23, 42] },
  });

  // Main Report Table
  const tableStartY = doc.lastAutoTable.finalY + 20;
  autoTable(doc, {
    startY: tableStartY,
    margin: { left: 36, right: 36 },
    head: [report.columns.map((c) => c.label)],
    body: report.rows.map((row) =>
      report.columns.map((col) => formatReportCell(row[col.key], col.type))
    ),
    theme: 'striped',
    headStyles: { fillColor: [15, 23, 42], textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: report.columns.reduce((acc, col, idx) => {
      if (col.align === 'right') acc[idx] = { halign: 'right' };
      return acc;
    }, {}),
  });

  const fileSlug = `${report.reportType}-${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(`smartstock-${fileSlug}`);
};

export const exportReportToExcel = (report, companyName = 'SmartStock AI') => {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Summary
  const summaryRows = [
    ['Report', report.title],
    ['Company', companyName],
    ['Generated At', new Date(report.generatedAt || Date.now()).toLocaleString()],
    [],
    ['Metric', 'Value'],
    ...report.summary.map((item) => [item.label, item.value]),
  ];
  const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows);
  summarySheet['!cols'] = [{ wch: 26 }, { wch: 24 }];
  XLSX.utils.book_append_sheet(wb, summarySheet, 'Summary');

  // Sheet 2: Full Report Data
  const header = report.columns.map((c) => c.label);
  const body = report.rows.map((row) => report.columns.map((col) => row[col.key] ?? ''));
  const dataSheet = XLSX.utils.aoa_to_sheet([header, ...body]);
  dataSheet['!cols'] = report.columns.map((col) => ({
    wch: Math.max(col.label.length + 4, 14),
  }));
  XLSX.utils.book_append_sheet(wb, dataSheet, 'Report Data');

  const fileSlug = `${report.reportType}-${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(wb, `smartstock-${fileSlug}`);
};

export const printCurrentReport = () => {
  window.print();
};

