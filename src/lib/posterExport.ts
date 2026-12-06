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

    // Subtle gold outer frame
    ctx.strokeStyle = '#C89D4C';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 40, 40, 880, 1200, 28);
    ctx.stroke();

    // Header text
    ctx.fillStyle = '#C89D4C';
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(event.collegeName.toUpperCase(), 480, 120);

    ctx.fillStyle = '#F8F4EC';
    ctx.font = '600 54px Georgia, serif';
    ctx.fillText(event.eventTitle.slice(0, 36), 480, 195);

    ctx.fillStyle = '#B8B0A4';
    ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(
      `${event.courseName}  ·  Batch ${event.academicYear}  ·  ${event.eventDate}`,
      480,
      250
    );

    // Cream card container for QR
    ctx.fillStyle = '#F8F4EC';
    drawRoundedRect(ctx, 210, 320, 540, 540, 28);
    ctx.fill();

    ctx.drawImage(img, 260, 370, 440, 440);

    ctx.fillStyle = '#E2BE74';
    ctx.font = '600 28px Georgia, serif';
    ctx.fillText('Scan to Enter Your Name & Unlock Invitation', 480, 935);

    ctx.fillStyle = '#B8B0A4';
    ctx.font = '400 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`Dress Code: ${event.dressCodeTitle}`, 480, 995);
    ctx.fillText(`${event.eventTime}  ·  ${event.venue}`, 480, 1040);
    ctx.fillStyle = '#C89D4C';
    ctx.fillText(`Hosted by ${event.hostName}`, 480, 1110);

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

    ctx.fillStyle = '#0C0B0A';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#C89D4C';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, 36, 36, 828, 1108, 28);
    ctx.stroke();

    ctx.fillStyle = '#C89D4C';
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VIP FRESHER ENTRY PASS', 450, 108);

    ctx.fillStyle = '#F8F4EC';
    ctx.font = '600 44px Georgia, serif';
    ctx.fillText(event.collegeName, 450, 165);

    ctx.fillStyle = '#E2BE74';
    ctx.font = '600 50px Georgia, serif';
    ctx.fillText(rsvp.guestName, 450, 250);

    ctx.fillStyle = '#B8B0A4';
    ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`${rsvp.semester}  ·  ${rsvp.course}  ·  ${rsvp.batchYear}`, 450, 300);

    ctx.fillStyle = '#F8F4EC';
    drawRoundedRect(ctx, 230, 355, 440, 440, 24);
    ctx.fill();
    ctx.drawImage(img, 270, 395, 360, 360);

    ctx.fillStyle = '#C89D4C';
    ctx.font = '600 28px "JetBrains Mono", monospace';
    ctx.fillText(rsvp.passCode, 450, 865);

    ctx.fillStyle = '#F8F4EC';
    ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`${event.eventDate}  ·  ${event.eventTime}`, 450, 935);

    ctx.fillStyle = '#A89F92';
    ctx.font = '400 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(event.venue, 450, 980);
    ctx.fillText(`Dress Code: ${event.dressCodeTitle}`, 450, 1025);

    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = `${rsvp.passCode}.png`;
    a.click();
    URL.revokeObjectURL(url);
  };
  img.src = url;
}
