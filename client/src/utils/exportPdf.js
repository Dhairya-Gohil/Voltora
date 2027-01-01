import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getDeviceTypeMeta } from './deviceTypes.js';
import {
  formatDateLong,
  formatDateShort,
  formatTime12Hour,
} from './formatters.js';

function getBatteryCellColors(val) {
  if (val === null || val === undefined || Number.isNaN(Number(val))) {
    return { fill: [248, 250, 252], text: [148, 163, 184] };
  }
  const num = Number(val);
  if (num <= 20) return { fill: [255, 241, 242], text: [190, 18, 60] }; // rose
  if (num <= 50) return { fill: [255, 251, 235], text: [180, 83, 9] }; // amber
  return { fill: [236, 253, 245], text: [4, 120, 87] }; // emerald
}

function getImageFormat(dataUrl) {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) return null;
  if (dataUrl.startsWith('data:image/png')) return 'PNG';
  if (dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')) {
    return 'JPEG';
  }
  if (dataUrl.startsWith('data:image/webp')) return 'WEBP';
  return null;
}

export function exportDevicePdf(device) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  const typeMeta = getDeviceTypeMeta(device.type);
  const isBuds = typeMeta.multiBattery;
  const charges = Array.isArray(device.charges) ? device.charges : [];
  const lastCharge = charges.length > 0 ? charges[charges.length - 1] : null;

  // ==========================================
  // SECTION 1: Device Hero Profile + KPI Strip
  // ==========================================
  const cardTop = 14;
  const cardHeight = 52;

  // Outer rounded card
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.35);
  doc.roundedRect(margin, cardTop, contentWidth, cardHeight, 4, 4, 'FD');

  // Top soft accent strip
  doc.setFillColor(125, 211, 252);
  doc.roundedRect(margin, cardTop, contentWidth, 2.2, 1.1, 1.1, 'F');

  // Divider between hero header & KPI strip
  const headerBottom = cardTop + 31;
  doc.setDrawColor(241, 245, 249);
  doc.line(margin, headerBottom, margin + contentWidth, headerBottom);

  // Device photo (if base64 data URL) or clean monogram badge
  let textStartX = margin + 7;
  const imgFormat = getImageFormat(device.image);
  if (imgFormat) {
    try {
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(margin + 6, cardTop + 7, 19, 19, 3, 3, 'FD');
      doc.addImage(device.image, imgFormat, margin + 6.5, cardTop + 7.5, 18, 18);
      textStartX = margin + 30;
    } catch {
      textStartX = margin + 7;
    }
  } else {
    doc.setFillColor(238, 242, 255);
    doc.setDrawColor(199, 210, 254);
    doc.roundedRect(margin + 6, cardTop + 7, 19, 19, 3, 3, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(79, 70, 229);
    doc.text(
      (typeMeta.label || 'D').charAt(0).toUpperCase(),
      margin + 15.5,
      cardTop + 18.8,
      { align: 'center' }
    );
    textStartX = margin + 30;
  }

  // Device type pill
  doc.setFillColor(238, 242, 255);
  doc.setDrawColor(199, 210, 254);
  const badgeText = typeMeta.label;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  const badgeW = Math.max(16, doc.getTextWidth(badgeText) + 7);
  doc.roundedRect(textStartX, cardTop + 7, badgeW, 5.5, 2.75, 2.75, 'FD');
  doc.setTextColor(67, 56, 202);
  doc.text(badgeText, textStartX + badgeW / 2, cardTop + 10.9, { align: 'center' });

  // Device name
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 42);
  doc.text(String(device.name || 'Device'), textStartX, cardTop + 19.5);

  // Purchase date
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Purchase Date: ${formatDateLong(device.purchaseDate)}`,
    textStartX,
    cardTop + 25.5
  );

  // Brand label (top right inside hero)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text('VOLTORA', margin + contentWidth - 6, cardTop + 11, {
    align: 'right',
  });

  // 3 KPI Columns
  const colW = contentWidth / 3;
  const kpis = [
    {
      label: 'AVG SINGLE CHARGE',
      value: device.averageDurability ? device.averageDurability.label : '—',
    },
    {
      label: 'CHARGE LOGS',
      value: `${device.chargeCount} ${device.chargeCount === 1 ? 'cycle' : 'cycles'}`,
    },
    {
      label: 'LAST CHARGE LOGGED',
      value: lastCharge
        ? `${formatDateShort(lastCharge.date)} · ${formatTime12Hour(lastCharge.time)}`
        : '—',
    },
  ];

  kpis.forEach((kpi, idx) => {
    const x = margin + idx * colW;
    if (idx > 0) {
      doc.setDrawColor(241, 245, 249);
      doc.line(x, headerBottom + 2, x, cardTop + cardHeight - 2);
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(kpi.label, x + 6, headerBottom + 8.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(kpi.value, x + 6, headerBottom + 15.5);
  });

  // ==========================================
  // SECTION 2: Charge History & Durability Log
  // ==========================================
  const section2Top = cardTop + cardHeight + 9;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('Charge History & Durability Log', margin, section2Top);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    isBuds
      ? 'Grouped by charge details, battery % (C / L / R), and single-charge durability'
      : 'Grouped by charge details, battery %, and single-charge durability',
    margin,
    section2Top + 4.8
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `${device.chargeCount} ${device.chargeCount === 1 ? 'row' : 'rows'}`,
    margin + contentWidth,
    section2Top,
    { align: 'right' }
  );

  const head = isBuds
    ? [
        [
          { content: 'SR. NO.', rowSpan: 2, styles: { valign: 'middle' } },
          {
            content: 'CHARGE DETAILS',
            colSpan: 2,
            styles: { fillColor: [238, 242, 255], textColor: [55, 48, 163] },
          },
          {
            content: 'BATTERY %',
            colSpan: 3,
            styles: { fillColor: [240, 249, 255], textColor: [7, 89, 133] },
          },
          { content: 'DURABILITY', rowSpan: 2, styles: { valign: 'middle' } },
        ],
        ['Date', 'Time', 'C', 'L', 'R'],
      ]
    : [
        [
          { content: 'SR. NO.', rowSpan: 2, styles: { valign: 'middle' } },
          {
            content: 'CHARGE DETAILS',
            colSpan: 2,
            styles: { fillColor: [238, 242, 255], textColor: [55, 48, 163] },
          },
          {
            content: 'BATTERY %',
            rowSpan: 2,
            styles: {
              valign: 'middle',
              fillColor: [240, 249, 255],
              textColor: [7, 89, 133],
            },
          },
          { content: 'DURABILITY', rowSpan: 2, styles: { valign: 'middle' } },
        ],
        ['Date', 'Time'],
      ];

  const body =
    charges.length === 0
      ? [
          [
            {
              content: 'No charge entries recorded yet.',
              colSpan: isBuds ? 7 : 5,
              styles: {
                halign: 'center',
                textColor: [148, 163, 184],
                cellPadding: 8,
              },
            },
          ],
        ]
      : charges.map((charge) => {
          const durabilityText = charge.durability
            ? charge.durability.label
            : 'Pending next charge';
          if (isBuds) {
            return [
              charge.srNo,
              formatDateShort(charge.date),
              formatTime12Hour(charge.time),
              `${charge.caseBattery ?? '—'}%`,
              `${charge.leftBattery ?? '—'}%`,
              `${charge.rightBattery ?? '—'}%`,
              durabilityText,
            ];
          }
          return [
            charge.srNo,
            formatDateShort(charge.date),
            formatTime12Hour(charge.time),
            `${charge.battery ?? '—'}%`,
            durabilityText,
          ];
        });

  autoTable(doc, {
    startY: section2Top + 8,
    margin: { left: margin, right: margin, bottom: 16 },
    head,
    body,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 9,
      halign: 'center',
      valign: 'middle',
      cellPadding: 3.5,
      lineColor: [226, 232, 240],
      lineWidth: 0.25,
      textColor: [30, 41, 59],
    },
    headStyles: {
      fillColor: [248, 250, 252],
      textColor: [71, 85, 105],
      fontStyle: 'bold',
      fontSize: 8,
    },
    alternateRowStyles: {
      fillColor: [250, 252, 255],
    },
    didParseCell(data) {
      if (data.section !== 'body' || charges.length === 0) return;
      const charge = charges[data.row.index];
      if (!charge) return;

      if (isBuds) {
        if (data.column.index === 3) {
          const c = getBatteryCellColors(charge.caseBattery);
          data.cell.styles.fillColor = c.fill;
          data.cell.styles.textColor = c.text;
          data.cell.styles.fontStyle = 'bold';
        } else if (data.column.index === 4) {
          const c = getBatteryCellColors(charge.leftBattery);
          data.cell.styles.fillColor = c.fill;
          data.cell.styles.textColor = c.text;
          data.cell.styles.fontStyle = 'bold';
        } else if (data.column.index === 5) {
          const c = getBatteryCellColors(charge.rightBattery);
          data.cell.styles.fillColor = c.fill;
          data.cell.styles.textColor = c.text;
          data.cell.styles.fontStyle = 'bold';
        } else if (data.column.index === 6) {
          if (charge.durability) {
            data.cell.styles.fillColor = [238, 242, 255];
            data.cell.styles.textColor = [67, 56, 202];
            data.cell.styles.fontStyle = 'bold';
          } else {
            data.cell.styles.textColor = [148, 163, 184];
            data.cell.styles.fontSize = 8;
          }
        }
      } else {
        if (data.column.index === 3) {
          const c = getBatteryCellColors(charge.battery);
          data.cell.styles.fillColor = c.fill;
          data.cell.styles.textColor = c.text;
          data.cell.styles.fontStyle = 'bold';
        } else if (data.column.index === 4) {
          if (charge.durability) {
            data.cell.styles.fillColor = [238, 242, 255];
            data.cell.styles.textColor = [67, 56, 202];
            data.cell.styles.fontStyle = 'bold';
          } else {
            data.cell.styles.textColor = [148, 163, 184];
            data.cell.styles.fontSize = 8;
          }
        }
      }
    },
    didDrawPage() {
      const now = new Date();
      const exportedOn = `${String(now.getDate()).padStart(2, '0')}/${String(
        now.getMonth() + 1
      ).padStart(2, '0')}/${now.getFullYear()} · ${formatTime12Hour(
        `${String(now.getHours()).padStart(2, '0')}:${String(
          now.getMinutes()
        ).padStart(2, '0')}`
      )}`;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(
        `VOLTORA · Exported on ${exportedOn}`,
        margin,
        pageHeight - 8
      );
      doc.text(
        `Page ${doc.internal.getNumberOfPages()}`,
        margin + contentWidth,
        pageHeight - 8,
        { align: 'right' }
      );
    },
  });

  const safeSlug =
    String(device.name || 'device')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'device';

  doc.save(`${safeSlug}-durability-log.pdf`);
}
