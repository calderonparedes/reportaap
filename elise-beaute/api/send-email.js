// =============================================================
// /api/send-email.js
// Vercel Serverless Function — Resend integration
// Deploy this file to your project at: /api/send-email.js
//
// Required environment variable (set in Vercel dashboard):
//   RESEND_API_KEY=re_xxxxxxxxxxxx
//
// Usage: POST /api/send-email
// Body: { type: "confirmed" | "cancelled", booking: { ... } }
// =============================================================

// ─── HTML EMAIL TEMPLATES ─────────────────────────────────────

function formatDateES(dateStr) {
  if (!dateStr) return dateStr;
  const d = new Date(dateStr + "T12:00:00");
  return d.toLocaleDateString("es-CL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatCLP(n) {
  return new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0,
  }).format(n);
}

// Shared wrapper — keeps brand consistent across both email types
function wrapEmail({ accentColor, headerBg, iconSrc, preheader, body }) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <meta name="x-apple-disable-message-reformatting"/>
  <title>Élise Beauté</title>
  <!--[if mso]>
  <noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript>
  <![endif]-->
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600&family=Inter:wght@300;400;500;600&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: #F5F0EC; font-family: 'Inter', Arial, sans-serif; -webkit-font-smoothing: antialiased; }
    a { color: inherit; text-decoration: none; }
    @media (max-width: 600px) {
      .wrapper { width: 100% !important; padding: 16px !important; }
      .card { border-radius: 16px !important; }
      .detail-grid { display: block !important; }
      .detail-item { display: block !important; width: 100% !important; margin-bottom: 12px !important; }
    }
  </style>
</head>
<body style="background:#F5F0EC; margin:0; padding:0;">

<!-- Preheader (hidden preview text) -->
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${preheader}</div>

<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="background:#F5F0EC;">
  <tr>
    <td align="center" style="padding: 40px 20px;">

      <table class="wrapper" width="580" cellpadding="0" cellspacing="0" role="presentation" style="max-width:580px;width:100%;">

        <!-- LOGO / HEADER -->
        <tr>
          <td align="center" style="padding-bottom: 24px;">
            <table cellpadding="0" cellspacing="0" role="presentation">
              <tr>
                <td style="padding: 0 8px 0 0;">
                  <div style="font-family:'Cormorant Garamond',Georgia,serif;font-size:26px;font-weight:600;letter-spacing:3px;color:#3D2B2B;">
                    <span style="color:${accentColor};">◈</span> Élise Beauté
                  </div>
                </td>
              </tr>
              <tr>
                <td align="center" style="padding-top:6px;">
                  <span style="font-family:'Inter',Arial,sans-serif;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#B8A99A;">Centro de Estética Premium</span>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <!-- MAIN CARD -->
        <tr>
          <td>
            <table class="card" width="100%" cellpadding="0" cellspacing="0" role="presentation"
              style="background:#FFFFFF;border-radius:24px;overflow:hidden;box-shadow:0 8px 40px rgba(61,43,43,0.10);">

              <!-- COLOR HEADER BAND -->
              <tr>
                <td style="background:${headerBg};padding:36px 48px 28px;text-align:center;">
                  <!-- Circle icon -->
                  <div style="width:72px;height:72px;border-radius:50%;background:rgba(255,255,255,0.2);margin:0 auto 18px;display:flex;align-items:center;justify-content:center;border:2px solid rgba(255,255,255,0.35);">
                    <img src="${iconSrc}" width="36" height="36" alt="" style="display:block;margin:auto;padding-top:18px;filter:brightness(0) invert(1);"/>
                  </div>
                  ${body.headerHtml}
                </td>
              </tr>

              <!-- BODY -->
              <tr>
                <td style="padding: 40px 48px;">
                  ${body.contentHtml}
                </td>
              </tr>

              <!-- FOOTER DIVIDER -->
              <tr>
                <td style="padding: 0 48px 40px;">
                  <div style="height:1px;background:linear-gradient(90deg,transparent,#EDE0D4,transparent);margin-bottom:28px;"></div>
                  ${body.footerHtml}
                </td>
              </tr>

            </table>
          </td>
        </tr>

        <!-- BOTTOM META -->
        <tr>
          <td align="center" style="padding-top:28px;">
            <p style="font-family:'Inter',Arial,sans-serif;font-size:11px;color:#B8A99A;letter-spacing:0.5px;line-height:1.8;">
              © ${new Date().getFullYear()} Élise Beauté &nbsp;·&nbsp; Santiago, Chile<br/>
              <span style="color:#D0C4C4;">Este correo fue enviado automáticamente, por favor no responder directamente.</span>
            </p>
          </td>
        </tr>

      </table>
    </td>
  </tr>
</table>

</body>
</html>`;
}

// ─── TEMPLATE: CONFIRMACIÓN ───────────────────────────────────
function buildConfirmedEmailToClient(booking) {
  const firstName = booking.client.split(" ")[0];
  const dateFormatted = formatDateES(booking.date);

  const headerHtml = `
    <h1 style="font-family:'Cormorant Garamond',Georgia,serif;font-size:30px;font-weight:500;color:#FFFFFF;margin:0 0 8px;letter-spacing:0.5px;">
      ¡Tu cita está confirmada!
    </h1>
    <p style="font-family:'Inter',Arial,sans-serif;font-size:14px;color:rgba(255,255,255,0.85);margin:0;line-height:1.5;">
      Todo está listo para recibirte, ${firstName} ✨
    </p>
  `;

  const contentHtml = `
    <!-- Greeting -->
    <p style="font-family:'Inter',Arial,sans-serif;font-size:16px;color:#3D2B2B;margin:0 0 8px;font-weight:500;">
      Hola, <strong>${booking.client}</strong>
    </p>
    <p style="font-family:'Inter',Arial,sans-serif;font-size:15px;color:#7A5C5C;margin:0 0 32px;line-height:1.6;">
      Tu reserva ha sido <strong style="color:#C8818A;">confirmada con éxito</strong>. 
      Estamos muy contentas de tenerte con nosotras.
    </p>

    <!-- Details card -->
    <div style="background:#FBF7F4;border-radius:16px;padding:28px;border:1px solid #EDE0D4;margin-bottom:28px;">
      <p style="font-family:'Inter',Arial,sans-serif;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#B8A99A;margin:0 0 20px;font-weight:600;">
        Detalles de la cita
      </p>

      <!-- Service row -->
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin-bottom:16px;">
        <tr>
          <td width="36">
            <div style="width:36px;height:36px;background:#F5E6E8;border-radius:10px;display:flex;align-items:center;justify-content:center;">
              <span style="font-size:18px;line-height:36px;text-align:center;display:block;padding-top:9px;">✂️</span>
            </div>
          </td>
          <td style="padding-left:14px;">
            <p style="font-family:'Inter',Arial,sans-serif;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#B8A99A;margin:0 0 3px;">Servicio</p>
            <p style="font-family:'Cormorant Garamond',Georgia,serif;font-size:19px;color:#3D2B2B;margin:0;font-weight:500;">${booking.service}</p>
          </td>
          ${booking.price ? `<td align="right" style="vertical-align:top;padding-top:6px;">
            <span style="font-family:'Inter',Arial,sans-serif;font-size:14px;font-weight:700;color:#C8818A;">${formatCLP(booking.price)}</span>
          </td>` : ""}
        </tr>
      </table>

      <div style="height:1px;background:#EDE0D4;margin:4px 0 16px;"></div>

      <!-- Date row -->
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin-bottom:16px;">
        <tr>
          <td width="36">
            <div style="width:36px;height:36px;background:#F5E6E8;border-radius:10px;display:flex;align-items:center;justify-content:center;">
              <span style="font-size:18px;line-height:36px;text-align:center;display:block;padding-top:9px;">📅</span>
            </div>
          </td>
          <td style="padding-left:14px;">
            <p style="font-family:'Inter',Arial,sans-serif;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#B8A99A;margin:0 0 3px;">Fecha</p>
            <p style="font-family:'Inter',Arial,sans-serif;font-size:15px;color:#3D2B2B;margin:0;font-weight:500;text-transform:capitalize;">${dateFormatted}</p>
          </td>
        </tr>
      </table>

      <div style="height:1px;background:#EDE0D4;margin:4px 0 16px;"></div>

      <!-- Time row -->
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin-bottom:${booking.duration ? "16px" : "0"};">
        <tr>
          <td width="36">
            <div style="width:36px;height:36px;background:#F5E6E8;border-radius:10px;display:flex;align-items:center;justify-content:center;">
              <span style="font-size:18px;line-height:36px;text-align:center;display:block;padding-top:9px;">🕐</span>
            </div>
          </td>
          <td style="padding-left:14px;">
            <p style="font-family:'Inter',Arial,sans-serif;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#B8A99A;margin:0 0 3px;">Hora</p>
            <p style="font-family:'Inter',Arial,sans-serif;font-size:15px;color:#3D2B2B;margin:0;font-weight:500;">${booking.time} hrs</p>
          </td>
        </tr>
      </table>

      ${booking.duration ? `
      <div style="height:1px;background:#EDE0D4;margin:4px 0 16px;"></div>
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
        <tr>
          <td width="36">
            <div style="width:36px;height:36px;background:#F5E6E8;border-radius:10px;">
              <span style="font-size:18px;line-height:36px;text-align:center;display:block;padding-top:9px;">⏱️</span>
            </div>
          </td>
          <td style="padding-left:14px;">
            <p style="font-family:'Inter',Arial,sans-serif;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#B8A99A;margin:0 0 3px;">Duración estimada</p>
            <p style="font-family:'Inter',Arial,sans-serif;font-size:15px;color:#3D2B2B;margin:0;font-weight:500;">${booking.duration} minutos</p>
          </td>
        </tr>
      </table>
      ` : ""}
    </div>

    <!-- Farewell -->
    <p style="font-family:'Cormorant Garamond',Georgia,serif;font-size:22px;color:#3D2B2B;margin:0 0 6px;font-weight:400;font-style:italic;">
      Te esperamos con mucho cariño 🌸
    </p>
    <p style="font-family:'Inter',Arial,sans-serif;font-size:14px;color:#7A5C5C;margin:0;line-height:1.6;">
      Si necesitas modificar o cancelar tu cita, no dudes en contactarnos con anticipación.
    </p>
  `;

  const footerHtml = `
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
      <tr>
        <td style="padding-right:20px;vertical-align:top;">
          <p style="font-family:'Inter',Arial,sans-serif;font-size:12px;color:#B8A99A;margin:0 0 4px;font-weight:600;">📍 Ubicación</p>
          <p style="font-family:'Inter',Arial,sans-serif;font-size:13px;color:#7A5C5C;margin:0;">Santiago, Chile</p>
        </td>
        <td style="padding-right:20px;vertical-align:top;">
          <p style="font-family:'Inter',Arial,sans-serif;font-size:12px;color:#B8A99A;margin:0 0 4px;font-weight:600;">📱 WhatsApp</p>
          <p style="font-family:'Inter',Arial,sans-serif;font-size:13px;color:#7A5C5C;margin:0;">+56 9 1234 5678</p>
        </td>
        <td style="vertical-align:top;">
          <p style="font-family:'Inter',Arial,sans-serif;font-size:12px;color:#B8A99A;margin:0 0 4px;font-weight:600;">✉️ Email</p>
          <p style="font-family:'Inter',Arial,sans-serif;font-size:13px;color:#7A5C5C;margin:0;">hola@elisebeaute.cl</p>
        </td>
      </tr>
    </table>
  `;

  return wrapEmail({
    accentColor: "#C8818A",
    headerBg: "linear-gradient(135deg, #C8818A 0%, #A86070 100%)",
    iconSrc: "https://img.icons8.com/ios/50/ffffff/checkmark--v1.png",
    preheader: `¡Confirmada! Tu cita para ${booking.service} el ${booking.date} a las ${booking.time} está lista.`,
    body: { headerHtml, contentHtml, footerHtml },
  });
}

// ─── TEMPLATE: CANCELACIÓN ────────────────────────────────────
function buildCancelledEmailToClient(booking) {
  const firstName = booking.client.split(" ")[0];
  const dateFormatted = formatDateES(booking.date);

  const headerHtml = `
    <h1 style="font-family:'Cormorant Garamond',Georgia,serif;font-size:30px;font-weight:500;color:#FFFFFF;margin:0 0 8px;letter-spacing:0.5px;">
      Tu reserva ha sido cancelada
    </h1>
    <p style="font-family:'Inter',Arial,sans-serif;font-size:14px;color:rgba(255,255,255,0.85);margin:0;line-height:1.5;">
      Lamentamos los inconvenientes, ${firstName}
    </p>
  `;

  const contentHtml = `
    <!-- Greeting -->
    <p style="font-family:'Inter',Arial,sans-serif;font-size:16px;color:#3D2B2B;margin:0 0 8px;font-weight:500;">
      Hola, <strong>${booking.client}</strong>
    </p>
    <p style="font-family:'Inter',Arial,sans-serif;font-size:15px;color:#7A5C5C;margin:0 0 32px;line-height:1.6;">
      Tu reserva ha sido <strong style="color:#D97706;">cancelada</strong>. 
      Sentimos mucho no poder atenderte en esta ocasión.
    </p>

    <!-- Details card -->
    <div style="background:#FBF7F4;border-radius:16px;padding:28px;border:1px solid #EDE0D4;margin-bottom:28px;">
      <p style="font-family:'Inter',Arial,sans-serif;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#B8A99A;margin:0 0 20px;font-weight:600;">
        Detalles de la cita cancelada
      </p>

      <!-- Service -->
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin-bottom:16px;">
        <tr>
          <td width="36">
            <div style="width:36px;height:36px;background:#FEF3C7;border-radius:10px;">
              <span style="font-size:18px;line-height:36px;text-align:center;display:block;padding-top:9px;">✂️</span>
            </div>
          </td>
          <td style="padding-left:14px;">
            <p style="font-family:'Inter',Arial,sans-serif;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#B8A99A;margin:0 0 3px;">Servicio</p>
            <p style="font-family:'Cormorant Garamond',Georgia,serif;font-size:19px;color:#3D2B2B;margin:0;font-weight:500;text-decoration:line-through;opacity:0.6;">${booking.service}</p>
          </td>
        </tr>
      </table>

      <div style="height:1px;background:#EDE0D4;margin:4px 0 16px;"></div>

      <!-- Date -->
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="margin-bottom:16px;">
        <tr>
          <td width="36">
            <div style="width:36px;height:36px;background:#FEF3C7;border-radius:10px;">
              <span style="font-size:18px;line-height:36px;text-align:center;display:block;padding-top:9px;">📅</span>
            </div>
          </td>
          <td style="padding-left:14px;">
            <p style="font-family:'Inter',Arial,sans-serif;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#B8A99A;margin:0 0 3px;">Fecha</p>
            <p style="font-family:'Inter',Arial,sans-serif;font-size:15px;color:#3D2B2B;margin:0;font-weight:500;text-transform:capitalize;opacity:0.6;">${dateFormatted}</p>
          </td>
        </tr>
      </table>

      <div style="height:1px;background:#EDE0D4;margin:4px 0 16px;"></div>

      <!-- Time -->
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
        <tr>
          <td width="36">
            <div style="width:36px;height:36px;background:#FEF3C7;border-radius:10px;">
              <span style="font-size:18px;line-height:36px;text-align:center;display:block;padding-top:9px;">🕐</span>
            </div>
          </td>
          <td style="padding-left:14px;">
            <p style="font-family:'Inter',Arial,sans-serif;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#B8A99A;margin:0 0 3px;">Hora</p>
            <p style="font-family:'Inter',Arial,sans-serif;font-size:15px;color:#3D2B2B;margin:0;font-weight:500;opacity:0.6;">${booking.time} hrs</p>
          </td>
        </tr>
      </table>
    </div>

    <!-- CTA block -->
    <div style="background:linear-gradient(135deg,#FBF7F4,#F5E6E8);border-radius:16px;padding:24px;border:1px solid #E8B4B8;margin-bottom:28px;text-align:center;">
      <p style="font-family:'Cormorant Garamond',Georgia,serif;font-size:20px;color:#3D2B2B;margin:0 0 10px;font-weight:500;">
        ¿Quieres agendar una nueva cita?
      </p>
      <p style="font-family:'Inter',Arial,sans-serif;font-size:13px;color:#7A5C5C;margin:0 0 18px;line-height:1.6;">
        Contáctanos y con gusto te reservamos otro horario.
      </p>
      <a href="https://wa.me/56912345678?text=Hola%2C%20necesito%20hacer%20una%20reserva"
        style="display:inline-block;background:linear-gradient(135deg,#C8818A,#A86070);color:#ffffff;font-family:'Inter',Arial,sans-serif;font-size:13px;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;padding:14px 32px;border-radius:50px;text-decoration:none;box-shadow:0 4px 16px rgba(200,129,138,0.35);">
        Contactar por WhatsApp
      </a>
    </div>

    <p style="font-family:'Inter',Arial,sans-serif;font-size:14px;color:#7A5C5C;margin:0;line-height:1.6;">
      Estaremos felices de atenderte nuevamente. ¡Hasta pronto! 🌸
    </p>
  `;

  const footerHtml = `
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
      <tr>
        <td style="padding-right:20px;vertical-align:top;">
          <p style="font-family:'Inter',Arial,sans-serif;font-size:12px;color:#B8A99A;margin:0 0 4px;font-weight:600;">📍 Ubicación</p>
          <p style="font-family:'Inter',Arial,sans-serif;font-size:13px;color:#7A5C5C;margin:0;">Santiago, Chile</p>
        </td>
        <td style="padding-right:20px;vertical-align:top;">
          <p style="font-family:'Inter',Arial,sans-serif;font-size:12px;color:#B8A99A;margin:0 0 4px;font-weight:600;">📱 WhatsApp</p>
          <p style="font-family:'Inter',Arial,sans-serif;font-size:13px;color:#7A5C5C;margin:0;">+56 9 1234 5678</p>
        </td>
        <td style="vertical-align:top;">
          <p style="font-family:'Inter',Arial,sans-serif;font-size:12px;color:#B8A99A;margin:0 0 4px;font-weight:600;">✉️ Email</p>
          <p style="font-family:'Inter',Arial,sans-serif;font-size:13px;color:#7A5C5C;margin:0;">hola@elisebeaute.cl</p>
        </td>
      </tr>
    </table>
  `;

  return wrapEmail({
    accentColor: "#C8818A",
    headerBg: "linear-gradient(135deg, #D97706 0%, #B45309 100%)",
    iconSrc: "https://img.icons8.com/ios/50/ffffff/cancel--v1.png",
    preheader: `Tu cita para ${booking.service} el ${booking.date} a las ${booking.time} ha sido cancelada.`,
    body: { headerHtml, contentHtml, footerHtml },
  });
}

// ─── TEMPLATE: NOTIFICACIÓN AL NEGOCIO ───────────────────────
function buildBusinessNotificationEmail(booking, type) {
  const isConfirmed = type === "confirmed";
  const emoji       = isConfirmed ? "✅" : "❌";
  const label       = isConfirmed ? "CONFIRMADA" : "CANCELADA";
  const bgColor     = isConfirmed ? "#ECFDF5" : "#FEF3C7";
  const borderColor = isConfirmed ? "#A7F3D0" : "#FDE68A";
  const labelColor  = isConfirmed ? "#065F46" : "#92400E";
  const dateFormatted = formatDateES(booking.date);

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>Reserva ${label} — Élise Beauté Admin</title>
  <style>
    body { font-family: 'Inter', Arial, sans-serif; background: #F0F2F7; margin: 0; padding: 0; }
  </style>
</head>
<body style="background:#F0F2F7;margin:0;padding:0;">
<table width="100%" cellpadding="0" cellspacing="0">
  <tr>
    <td align="center" style="padding:32px 20px;">
      <table width="540" cellpadding="0" cellspacing="0" style="max-width:540px;width:100%;">

        <!-- Header -->
        <tr>
          <td align="center" style="padding-bottom:20px;">
            <span style="font-family:'Inter',Arial,sans-serif;font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#6B7280;">Panel de Administración · Élise Beauté</span>
          </td>
        </tr>

        <!-- Card -->
        <tr>
          <td style="background:#FFFFFF;border-radius:18px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">

            <!-- Banner -->
            <div style="background:${isConfirmed?"linear-gradient(135deg,#059669,#047857)":"linear-gradient(135deg,#D97706,#B45309)"};padding:24px 32px;text-align:center;">
              <p style="font-family:'Inter',Arial,sans-serif;font-size:28px;margin:0 0 6px;">${emoji}</p>
              <p style="font-family:'Inter',Arial,sans-serif;font-size:18px;font-weight:700;color:#fff;margin:0;letter-spacing:1px;">RESERVA ${label}</p>
            </div>

            <!-- Content -->
            <div style="padding:32px;">
              <!-- Status badge -->
              <div style="background:${bgColor};border:1px solid ${borderColor};border-radius:10px;padding:14px 18px;margin-bottom:24px;display:inline-block;width:100%;">
                <p style="font-family:'Inter',Arial,sans-serif;font-size:13px;font-weight:700;color:${labelColor};margin:0;">
                  ${emoji} Reserva ${isConfirmed?"confirmada y activa":"cancelada"} — ${new Date().toLocaleString("es-CL",{dateStyle:"medium",timeStyle:"short"})}
                </p>
              </div>

              <!-- Client info -->
              <p style="font-family:'Inter',Arial,sans-serif;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#6B7280;margin:0 0 14px;font-weight:700;">CLIENTE</p>
              <table width="100%" cellpadding="0" cellspacing="0" style="background:#F8F9FC;border-radius:12px;margin-bottom:24px;">
                <tr>
                  <td style="padding:18px 20px;">
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding-bottom:10px;">
                          <span style="font-family:'Inter',Arial,sans-serif;font-size:12px;color:#9CA3AF;font-weight:600;">NOMBRE</span><br/>
                          <span style="font-family:'Inter',Arial,sans-serif;font-size:15px;color:#1A1F36;font-weight:700;">${booking.client}</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="padding-bottom:10px;">
                          <span style="font-family:'Inter',Arial,sans-serif;font-size:12px;color:#9CA3AF;font-weight:600;">EMAIL</span><br/>
                          <span style="font-family:'Inter',Arial,sans-serif;font-size:14px;color:#1A1F36;">📧 ${booking.email || "—"}</span>
                        </td>
                      </tr>
                      <tr>
                        <td>
                          <span style="font-family:'Inter',Arial,sans-serif;font-size:12px;color:#9CA3AF;font-weight:600;">TELÉFONO</span><br/>
                          <span style="font-family:'Inter',Arial,sans-serif;font-size:14px;color:#1A1F36;">📱 ${booking.phone || "—"}</span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Booking details -->
              <p style="font-family:'Inter',Arial,sans-serif;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#6B7280;margin:0 0 14px;font-weight:700;">DETALLES DE LA CITA</p>
              <table width="100%" cellpadding="0" cellspacing="0" style="background:#F8F9FC;border-radius:12px;margin-bottom:${booking.comment?"24px":"0"};">
                <tr>
                  <td style="padding:18px 20px;">
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding-bottom:12px;padding-right:10px;width:50%;vertical-align:top;">
                          <span style="font-family:'Inter',Arial,sans-serif;font-size:12px;color:#9CA3AF;font-weight:600;">SERVICIO</span><br/>
                          <span style="font-family:'Inter',Arial,sans-serif;font-size:15px;color:#1A1F36;font-weight:700;">${booking.service}</span>
                        </td>
                        <td style="padding-bottom:12px;vertical-align:top;">
                          <span style="font-family:'Inter',Arial,sans-serif;font-size:12px;color:#9CA3AF;font-weight:600;">DURACIÓN</span><br/>
                          <span style="font-family:'Inter',Arial,sans-serif;font-size:15px;color:#1A1F36;font-weight:700;">${booking.duration || "—"} min</span>
                        </td>
                      </tr>
                      <tr>
                        <td style="vertical-align:top;padding-right:10px;">
                          <span style="font-family:'Inter',Arial,sans-serif;font-size:12px;color:#9CA3AF;font-weight:600;">FECHA</span><br/>
                          <span style="font-family:'Inter',Arial,sans-serif;font-size:14px;color:#1A1F36;font-weight:600;text-transform:capitalize;">${dateFormatted}</span>
                        </td>
                        <td style="vertical-align:top;">
                          <span style="font-family:'Inter',Arial,sans-serif;font-size:12px;color:#9CA3AF;font-weight:600;">HORA</span><br/>
                          <span style="font-family:'Inter',Arial,sans-serif;font-size:14px;color:#1A1F36;font-weight:600;">${booking.time} hrs</span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              ${booking.comment ? `
              <p style="font-family:'Inter',Arial,sans-serif;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#6B7280;margin:0 0 10px;font-weight:700;">COMENTARIO DEL CLIENTE</p>
              <div style="background:#FFFBEB;border:1px solid #FDE68A;border-radius:10px;padding:14px 18px;margin-bottom:0;">
                <p style="font-family:'Inter',Arial,sans-serif;font-size:14px;color:#92400E;margin:0;line-height:1.6;">💬 "${booking.comment}"</p>
              </div>
              ` : ""}
            </div>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td align="center" style="padding-top:20px;">
            <p style="font-family:'Inter',Arial,sans-serif;font-size:11px;color:#9CA3AF;">
              Notificación automática del sistema · Élise Beauté Admin
            </p>
          </td>
        </tr>

      </table>
    </td>
  </tr>
</table>
</body>
</html>`;
}

// ─── VERCEL SERVERLESS HANDLER ────────────────────────────────
export default async function handler(req, res) {
  // Only allow POST
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  // CORS headers (adjust origin in production)
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();

  // Read API key from environment — NEVER hardcoded
  const RESEND_API_KEY = process.env.RESEND_API_KEY;
  if (!RESEND_API_KEY) {
    console.error("[send-email] Missing RESEND_API_KEY environment variable");
    return res.status(500).json({ error: "Email service not configured" });
  }

  // Parse body
  const { type, booking, businessEmail } = req.body;

  if (!type || !booking) {
    return res.status(400).json({ error: "Missing type or booking in request body" });
  }

  if (!["confirmed", "cancelled"].includes(type)) {
    return res.status(400).json({ error: "Invalid type. Must be 'confirmed' or 'cancelled'" });
  }

  // Build email content
  const clientHtml = type === "confirmed"
    ? buildConfirmedEmailToClient(booking)
    : buildCancelledEmailToClient(booking);

  const businessHtml = buildBusinessNotificationEmail(booking, type);

  const clientSubject = type === "confirmed"
    ? `✅ Tu cita está confirmada — ${booking.service}`
    : `❌ Tu reserva ha sido cancelada — ${booking.service}`;

  const businessSubject = type === "confirmed"
    ? `✅ Nueva cita confirmada: ${booking.client} — ${booking.service}`
    : `❌ Cita cancelada: ${booking.client} — ${booking.service}`;

  const FROM_ADDRESS = "Élise Beauté <reservas@elisebeaute.cl>";
  const BUSINESS_EMAIL = businessEmail || "hola@elisebeaute.cl";

  try {
    const results = await Promise.all([
      // Email to client
      fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: FROM_ADDRESS,
          to:   [booking.email],
          subject: clientSubject,
          html: clientHtml,
        }),
      }).then(r => r.json()),

      // Notification to business
      fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: FROM_ADDRESS,
          to:   [BUSINESS_EMAIL],
          subject: businessSubject,
          html: businessHtml,
        }),
      }).then(r => r.json()),
    ]);

    const [clientResult, businessResult] = results;

    // Check for Resend errors
    if (clientResult.statusCode >= 400 || businessResult.statusCode >= 400) {
      console.error("[send-email] Resend error:", clientResult, businessResult);
      return res.status(500).json({
        error: "Failed to send one or more emails",
        details: { clientResult, businessResult },
      });
    }

    return res.status(200).json({
      success: true,
      clientEmailId:   clientResult.id,
      businessEmailId: businessResult.id,
    });

  } catch (err) {
    console.error("[send-email] Unexpected error:", err);
    return res.status(500).json({ error: "Internal server error", message: err.message });
  }
}
