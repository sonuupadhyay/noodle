import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

/**
 * Enterprise PDF Report Generator for Pavitra Jain Meals Super Admin ERP
 * Supports: Executive KPI summaries, formatted data tables, and embedded 3D chart snapshots
 */
export function exportReportToPDF({
  reportTitle = 'Analytics & Audit Report',
  reportSubtitle = 'Executive Intelligence Summary',
  dateRangeLabel = 'Last 30 Days',
  filters = {},
  kpis = [],
  columns = [],
  rows = [],
  chartCanvasElement = null,
  filename = 'pavitra_jain_meals_report.pdf'
}) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const brandBlue = [29, 78, 216]; // #1d4ed8
  const textDark = [15, 23, 42]; // Slate-900
  const slateMuted = [100, 116, 139]; // Slate-500

  // 1. Top Brand Banner
  doc.setFillColor(...brandBlue);
  doc.rect(0, 0, pageWidth, 18, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('PAVITRA JAIN MEALS • SUPER ADMIN ERP', 14, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('100% Pure Satvik Ahimsa Meal Audit System', pageWidth - 14, 11, { align: 'right' });

  // 2. Report Title & Generation Metadata
  let currentY = 28;
  doc.setTextColor(...textDark);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(reportTitle, 14, currentY);

  currentY += 5;
  doc.setTextColor(...slateMuted);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(reportSubtitle, 14, currentY);

  currentY += 6;
  doc.setFontSize(8);
  const nowStr = new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'medium'
  });
  doc.text(`Generated: ${nowStr} (IST)  |  Period: ${dateRangeLabel}`, 14, currentY);

  // Active filters info line
  const activeFilters = Object.entries(filters)
    .filter(([_, v]) => v && v !== 'ALL')
    .map(([k, v]) => `${k}: ${v}`)
    .join('  •  ');
  if (activeFilters) {
    currentY += 4;
    doc.text(`Filters: ${activeFilters}`, 14, currentY);
  }

  // 3. KPI Summary Metric Cards (Up to 4 across)
  if (Array.isArray(kpis) && kpis.length > 0) {
    currentY += 6;
    const cardCount = Math.min(kpis.length, 4);
    const margin = 14;
    const gap = 3;
    const cardWidth = (pageWidth - margin * 2 - (cardCount - 1) * gap) / cardCount;
    const cardHeight = 15;

    kpis.slice(0, 4).forEach((kpi, idx) => {
      const cardX = margin + idx * (cardWidth + gap);
      doc.setFillColor(248, 250, 252); // Slate-50
      doc.setDrawColor(226, 232, 240); // Slate-200
      doc.roundedRect(cardX, currentY, cardWidth, cardHeight, 2, 2, 'FD');

      doc.setTextColor(...slateMuted);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7);
      doc.text(String(kpi.label || '').toUpperCase().slice(0, 20), cardX + 3, currentY + 5);

      doc.setTextColor(...textDark);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text(String(kpi.value || ''), cardX + 3, currentY + 12);
    });

    currentY += cardHeight + 6;
  } else {
    currentY += 6;
  }

  // 4. Optional Embedded 3D Chart Snapshot
  if (chartCanvasElement) {
    try {
      const imgData = chartCanvasElement.toDataURL('image/png');
      const imgWidth = pageWidth - 28;
      const imgHeight = 55;
      doc.addImage(imgData, 'PNG', 14, currentY, imgWidth, imgHeight);
      currentY += imgHeight + 6;
    } catch (e) {
      console.warn('Could not snapshot chart canvas for PDF', e);
    }
  }

  // 5. Data Table via autoTable
  if (Array.isArray(columns) && columns.length > 0 && Array.isArray(rows) && rows.length > 0) {
    const tableHeaders = columns.map((col) => col.label || col.header || col.key);
    const tableRows = rows.map((row) =>
      columns.map((col) => {
        const val = row[col.key];
        return val !== undefined && val !== null ? String(val) : '';
      })
    );

    autoTable(doc, {
      startY: currentY,
      head: [tableHeaders],
      body: tableRows,
      theme: 'grid',
      headStyles: {
        fillColor: brandBlue,
        textColor: 255,
        fontStyle: 'bold',
        fontSize: 8,
        cellPadding: 2.5
      },
      bodyStyles: {
        fontSize: 7.5,
        textColor: textDark,
        cellPadding: 2
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252]
      },
      margin: { left: 14, right: 14, bottom: 20 },
      didDrawPage: (data) => {
        // Footer on every page
        const str = `Page ${doc.internal.getNumberOfPages()}`;
        doc.setFontSize(7);
        doc.setTextColor(...slateMuted);
        doc.text(
          'Official IRCTC & Satvik Ahimsa Compliant Audit Trail  •  Pavitra Jain Meals Platform',
          14,
          pageHeight - 8
        );
        doc.text(str, pageWidth - 14, pageHeight - 8, { align: 'right' });
      }
    });
  }

  // 6. Download File
  doc.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
}

