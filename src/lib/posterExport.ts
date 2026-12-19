import { GuestRsvp, InvitationEvent } from '../types/event';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function downloadSvgQrPoster(
  svgElement: SVGSVGElement | null,
  event: InvitationEvent,
  filename: string
) {
  if (!svgElement) return;
  const svgData = new XMLSerializer().serializeToString(svgElement);
  const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 1280;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Obsidian background
    ctx.fillStyle = '#0C0B0A';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle crisp frame
    ctx.strokeStyle = '#3B82F6';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 40, 40, 880, 1200, 28);
    ctx.stroke();

    // Header text
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(event.collegeName.toUpperCase(), 480, 110);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 52px Georgia, serif';
    ctx.fillText(event.eventTitle.slice(0, 36), 480, 180);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      `${event.courseName}  ·  ${event.eventDate}  ·  ${event.eventTime}`,
      480,
      235
    );

    // Cream card container for QR
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, 220, 290, 520, 520, 28);
    ctx.fill();

    ctx.drawImage(img, 265, 335, 430, 430);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 26px Georgia, serif';
    ctx.fillText('Scan to Open Your Farewell Invitation', 480, 885);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`Special Guests: ${event.specialGuests.join(' · ')}`, 480, 955);
    ctx.fillText(`Venue: ${event.venue}`, 480, 1005);
    ctx.fillText(`Dress Code: ${event.dressCodeTitle}`, 480, 1050);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`Organised by ${event.organisedBy}`, 480, 1115);

    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };
  img.src = url;
}

export function downloadVipPassPng(
  svgElement: SVGSVGElement | null,
  event: InvitationEvent,
  rsvp: GuestRsvp
) {
  if (!svgElement) return;
  const svgData = new XMLSerializer().serializeToString(svgElement);
  const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 1180;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#090A0F';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#3B82F6';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 36, 36, 828, 1108, 28);
    ctx.stroke();

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VIP FAREWELL ENTRY PASS', 450, 108);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 42px Georgia, serif';
    ctx.fillText(event.collegeName, 450, 165);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 50px Georgia, serif';
    ctx.fillText(rsvp.guestName, 450, 250);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`${rsvp.semester}  ·  ${rsvp.course}  ·  ${rsvp.batchYear}`, 450, 300);

    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, 230, 355, 440, 440, 24);
    ctx.fill();
    ctx.drawImage(img, 270, 395, 360, 360);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 28px "JetBrains Mono", monospace';
    ctx.fillText(rsvp.passCode, 450, 865);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`${event.eventDate}  ·  ${event.eventTime}`, 450, 935);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '400 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(event.venue, 450, 980);
    ctx.fillText(`Organised by ${event.organisedBy}`, 450, 1025);

    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = `${rsvp.passCode}.png`;
    a.click();
    URL.revokeObjectURL(url);
  };
  img.src = url;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function downloadInvitationCardPng(
  event: InvitationEvent,
  guestName: string,
  semester: string,
  qrSvgElement?: SVGSVGElement | null,
  passCode?: string
) {
  const renderCard = (qrImage: HTMLImageElement | null) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1420;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Outer dark slate canvas
    ctx.fillStyle = '#090A0F';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle blue outer border
    ctx.strokeStyle = '#3B82F6';
    ctx.lineWidth = 4;
    drawRoundedRect(ctx, 36, 36, 1008, 1348, 34);
    ctx.stroke();

    // Crisp white invitation card surface
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, 64, 64, 952, 1244, 26);
    ctx.fill();

    // Inner classic double-line border
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.2)';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 92, 92, 896, 1188, 18);
    ctx.stroke();

    // Top institutional bar
    ctx.textAlign = 'center';
    ctx.fillStyle = '#1E293B';
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      `${event.collegeName.toUpperCase()}  ·  ${event.courseName.toUpperCase()}`,
      540,
      160
    );

    ctx.fillStyle = '#475569';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText(`${event.eventDate}  ·  ${event.eventTime}`, 540, 200);

    // Divider line
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(150, 236);
    ctx.lineTo(930, 236);
    ctx.stroke();

    // Event badge & salutation
    ctx.fillStyle = '#475569';
    ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`FAREWELL PARTY INVITATION  ·  ${semester.toUpperCase()}`, 540, 305);

    ctx.fillStyle = '#0F172A';
    ctx.font = '600 66px Georgia, serif';
    const nameLines = wrapCanvasText(ctx, `Dear ${guestName},`, 780).slice(0, 2);
    let y = 395;
    for (const line of nameLines) {
      ctx.fillText(line, 540, y);
      y += 76;
    }

    // Center accent line
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(460, y - 34);
    ctx.lineTo(620, y - 34);
    ctx.stroke();

    ctx.fillStyle = '#1E293B';
    ctx.font = 'italic 600 44px Georgia, serif';
    ctx.fillText(event.eventTitle, 540, y + 32);

    ctx.fillStyle = '#334155';
    ctx.font = '400 24px "Plus Jakarta Sans", sans-serif';
    const subLines = wrapCanvasText(ctx, event.eventSubtitle, 740).slice(0, 2);
    let subY = y + 86;
    for (const line of subLines) {
      ctx.fillText(line, 540, subY);
      subY += 36;
    }

    // Special / Chief Guests block
    const guestTop = Math.min(Math.max(subY + 24, 632), 710);
    ctx.fillStyle = '#F1F5F9';
    drawRoundedRect(ctx, 148, guestTop, 784, 148, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.1)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('CHIEF / SPECIAL GUESTS', 540, guestTop + 42);

    ctx.fillStyle = '#0F172A';
    ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(event.specialGuests.slice(0, 2).join('  ·  '), 540, guestTop + 90);
    if (event.specialGuests[2]) {
      ctx.fillText(event.specialGuests[2], 540, guestTop + 126);
    }

    // Venue & Food details
    const infoY = guestTop + 196;
    ctx.fillStyle = '#0F172A';
    ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(event.venue, 540, infoY);

    ctx.fillStyle = '#475569';
    ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Snacks, refreshments & lunch included  ·  Arrival 10:30 AM', 540, infoY + 38);
    ctx.fillText(`Dress: ${event.dressCodeTitle}`, 540, infoY + 72);

    // Bottom divider
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(148, 1024);
    ctx.lineTo(932, 1024);
    ctx.stroke();

    // Organised By (left) + Optional QR (right)
    ctx.textAlign = 'left';
    ctx.fillStyle = '#64748B';
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('ORGANISED BY', 148, 1090);

    ctx.fillStyle = '#0F172A';
    ctx.font = '700 30px Georgia, serif';
    ctx.fillText(event.organisedBy, 148, 1134);

    ctx.fillStyle = '#475569';
    ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(event.collegeName, 148, 1170);

    if (passCode) {
      ctx.fillStyle = '#1E293B';
      ctx.font = '600 20px "JetBrains Mono", monospace';
      ctx.fillText(`PASS: ${passCode}`, 148, 1216);
    }

    if (qrImage) {
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, 760, 1052, 172, 172, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.18)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.drawImage(qrImage, 774, 1066, 144, 144);
    }

    // Outer footer credits
    ctx.textAlign = 'center';
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 17px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      'Design by XIT JERRY (Pawan Kumar · B.Sc. Nursing 3rd Sem)  ·  Idea by Ravindra Singh Shekhawat',
      540,
      1352
    );

    const safeName =
      guestName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'guest';
    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = `farewell-invite-${safeName}.png`;
    a.click();
  };

  if (qrSvgElement) {
    const svgData = new XMLSerializer().serializeToString(qrSvgElement);
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      renderCard(img);
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      renderCard(null);
      URL.revokeObjectURL(url);
    };
    img.src = url;
  } else {
    renderCard(null);
  }
}
