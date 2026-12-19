import emailjs from '@emailjs/browser'
import type { EmailDeliveryState } from '../types/friendship'

export interface RenewalEmailPayload {
  friendEmail: string
  friendName: string
  senderName: string
  ownerEmail: string
  planName: string
  planPrice: string
  paymentMethod: string
  isMiserMode: boolean
  perks: string[]
  passId: string
  activatedDate: string
  isUpgrade?: boolean
}

const PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY?.trim() || ''
const SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID?.trim() || ''
const FRIEND_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID?.trim() || ''
const OWNER_TEMPLATE_ID =
  import.meta.env.VITE_EMAILJS_OWNER_TEMPLATE_ID?.trim() || FRIEND_TEMPLATE_ID

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}

export function isEmailJsConfigured(): boolean {
  const values = [PUBLIC_KEY, SERVICE_ID, FRIEND_TEMPLATE_ID]
  return values.every(
    (v) => v.length > 0 && !v.startsWith('your_emailjs_')
  )
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function buildPerkPillsHtml(perks: string[]): string {
  const list =
    perks.length > 0 ? perks : ['✨ Unlimited Bestie Vibes']
  return list
    .map(
      (perk) => `
      <span style="display:inline-block;margin:0 6px 8px 0;padding:6px 12px;border-radius:999px;background-color:#FFF4F8;border:1px solid #FFC4D6;color:#2D1E2F;font-size:12px;font-weight:700;line-height:1.3;">
        ${escapeHtml(perk)}
      </span>`
    )
    .join('')
}

function buildFriendHtmlEmail(p: RenewalEmailPayload): string {
  const friendName = escapeHtml(p.friendName)
  const senderName = escapeHtml(p.senderName)
  const planName = escapeHtml(p.planName)
  const planPrice = escapeHtml(p.planPrice)
  const paymentMethod = escapeHtml(p.paymentMethod)
  const passId = escapeHtml(p.passId)
  const activatedDate = escapeHtml(p.activatedDate)
  const perkPills = buildPerkPillsHtml(p.perks)

  const badgeBg = p.isMiserMode ? '#FFF3CD' : '#D9FBF2'
  const badgeBorder = p.isMiserMode ? '#EA580C' : '#2B9D8F'
  const badgeColor = p.isMiserMode ? '#9A3412' : '#176E63'
  const badgeText = p.isMiserMode ? '&#10003; MISER MODE ($0)' : '&#10003; ACTIVATED'

  const heroTitle = p.isMiserMode
    ? `Renewed on Free... <span style="color:#EA580C;">Okay Cutie Miser!</span> &#129402;&#128184;`
    : p.isUpgrade
      ? `Upgrade Activated! <span style="color:#2B9D8F;">Sweet Choice!</span> &#127881;&#128150;`
      : `Yay!! BestiePass&trade; <span style="color:#2B9D8F;">Renewed!</span> &#127881;&#128150;`

  const heroSubtext = p.isMiserMode
    ? `<strong>${friendName}</strong> really looked at 1 Kinder Joy &amp; 1 Chocolate and said <em>&ldquo;bestie discount applies today, ${senderName}!&rdquo;</em> Still love you though, you adorable snack-hoarder.`
    : `Official friendship subscription between <strong>${friendName}</strong> and <strong>${senderName}</strong> is locked in! Get ready for another year of chaos, hype, and zero ghosting penalties.`

  const specialSection = p.isMiserMode
    ? `
      <tr>
        <td style="padding:0 0 18px 0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#FFF7E8;border:2px solid #FDBA74;border-radius:20px;">
            <tr>
              <td style="padding:18px 20px;">
                <div style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:#FFE4B5;color:#9A3412;font-size:11px;font-weight:800;letter-spacing:0.6px;text-transform:uppercase;margin-bottom:8px;">
                  &#128220; Official Bestie Miser Poem
                </div>
                <div style="font-size:14px;font-weight:800;color:#9A3412;margin-bottom:10px;">
                  A Little Poem for ${friendName} (From a Very Hungry ${senderName}) &#129402;
                </div>
                <div style="background-color:#FFFFFF;border:2px dashed #F7B98A;border-radius:14px;padding:14px 16px;font-size:14px;font-weight:700;font-style:italic;line-height:1.7;color:#3F2D42;">
                  Roses are red, Kinder Joys are sweet,<br/>
                  You picked the Free Tier and hid every treat.<br/>
                  No chocolate for ${senderName}, not even one bite,<br/>
                  Certified miser&hellip; yet still my bestie for life! &#128150;&#127851;
                </div>
                <div style="margin-top:10px;font-size:12px;font-weight:600;color:#7C2D12;line-height:1.5;">
                  Zero snacks paid, 100% best-friend privileges still unlocked &mdash; because you&apos;re priceless (even if your snack wallet is locked tight &#128056;&#128184;).
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>`
    : `
      <tr>
        <td style="padding:0 0 18px 0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#EAFCF7;border:2px solid #4ECDC4;border-radius:20px;">
            <tr>
              <td style="padding:16px 20px;">
                <div style="font-size:14px;font-weight:800;color:#176E63;margin-bottom:4px;">
                  &#127881; Snack Tax Approved!
                </div>
                <div style="font-size:13px;font-weight:600;color:#1F4E48;line-height:1.5;">
                  ${senderName} has been officially notified of your <strong>${planPrice}</strong> choice (${paymentMethod}). Can&apos;t wait to collect on our next hangout! &#10024;
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>`

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background-color:#FFF9F5;font-family:'Nunito','Segoe UI',Arial,sans-serif;color:#2D1E2F;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#FFF9F5;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;">
          <!-- Top Brand Pill -->
          <tr>
            <td align="center" style="padding:0 0 14px 0;">
              <span style="display:inline-block;padding:8px 16px;border-radius:999px;background-color:#FFFFFF;border:2px solid #2D1E2F;font-size:14px;font-weight:800;color:#2D1E2F;">
                &#127827; BestiePass<span style="color:#FF6B8B;">&trade;</span> Official Certificate
              </span>
            </td>
          </tr>

          <!-- Main Card -->
          <tr>
            <td style="background-color:#FFFFFF;border:3px solid #2D1E2F;border-radius:28px;padding:26px 24px;box-shadow:0 8px 0 #2D1E2F;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <!-- Header Badges -->
                <tr>
                  <td style="padding:0 0 18px 0;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td align="left">
                          <span style="display:inline-block;padding:6px 14px;border-radius:999px;background-color:#2D1E2F;color:#FFFFFF;font-size:12px;font-weight:800;">
                            For ${friendName} &bull; From ${senderName}
                          </span>
                        </td>
                        <td align="right">
                          <span style="display:inline-block;padding:6px 12px;border-radius:10px;background-color:${badgeBg};border:2px solid ${badgeBorder};color:${badgeColor};font-family:monospace;font-size:12px;font-weight:800;">
                            ${badgeText}
                          </span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <!-- Hero Heading -->
                <tr>
                  <td style="padding:0 0 10px 0;">
                    <h1 style="margin:0;font-family:'Fredoka','Segoe UI',Arial,sans-serif;font-size:28px;line-height:1.18;font-weight:800;color:#2D1E2F;">
                      ${heroTitle}
                    </h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding:0 0 20px 0;font-size:15px;line-height:1.6;font-weight:600;color:#5C495E;">
                    ${heroSubtext}
                  </td>
                </tr>

                <!-- Selected Plan Box -->
                <tr>
                  <td style="padding:0 0 18px 0;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#FFF5F8;border:2px solid #F1D4DF;border-radius:20px;">
                      <tr>
                        <td style="padding:16px 20px;">
                          <div style="font-size:11px;font-weight:800;letter-spacing:0.8px;text-transform:uppercase;color:#FF6B8B;margin-bottom:4px;">
                            Active Subscription Tier
                          </div>
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                            <tr>
                              <td align="left" style="font-size:20px;font-weight:800;color:#2D1E2F;">
                                ${planName}
                              </td>
                              <td align="right">
                                <span style="display:inline-block;padding:5px 12px;border-radius:999px;background-color:#FFFFFF;border:2px solid #2D1E2F;font-size:13px;font-weight:800;color:#2D1E2F;">
                                  ${planPrice}
                                </span>
                              </td>
                            </tr>
                          </table>
                          <div style="margin-top:4px;font-size:12px;font-weight:700;color:#2B9D8F;">
                            ${paymentMethod}
                          </div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <!-- Miser Poem or Snack Celebration -->
                ${specialSection}

                <!-- Unlocked Perks -->
                <tr>
                  <td style="padding:0 0 18px 0;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#FCFAFB;border:2px dashed #E6CFD9;border-radius:18px;">
                      <tr>
                        <td style="padding:14px 16px;">
                          <div style="font-size:11px;font-weight:800;letter-spacing:0.7px;text-transform:uppercase;color:#6E5A6F;margin-bottom:10px;">
                            Unlocked Subscription Perks
                          </div>
                          <div>${perkPills}</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <!-- Receipt Metadata Footer -->
                <tr>
                  <td style="padding:14px 0 0 0;border-top:1px solid #EEDEE6;font-family:monospace;font-size:11px;font-weight:700;color:#7D687F;line-height:1.6;">
                    PASS ID: ${passId} &nbsp;&bull;&nbsp; ACTIVATED: ${activatedDate} &nbsp;&bull;&nbsp; NEXT BILLING: NEVER (AUTO-HYPE)
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Outer Footer -->
          <tr>
            <td align="center" style="padding:16px 8px 0 8px;font-size:12px;font-weight:700;color:#8B738E;">
              Sent with good vibes from BestiePass&trade; &bull; Reply directly to chat with ${senderName} &#128150;
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`.trim()
}

function buildOwnerHtmlEmail(p: RenewalEmailPayload): string {
  const friendName = escapeHtml(p.friendName)
  const friendEmail = escapeHtml(p.friendEmail)
  const senderName = escapeHtml(p.senderName)
  const planName = escapeHtml(p.planName)
  const planPrice = escapeHtml(p.planPrice)
  const paymentMethod = escapeHtml(p.paymentMethod)
  const passId = escapeHtml(p.passId)
  const activatedDate = escapeHtml(p.activatedDate)
  const perkPills = buildPerkPillsHtml(p.perks)

  const statusPillBg = p.isMiserMode ? '#FFF3CD' : '#D9FBF2'
  const statusPillBorder = p.isMiserMode ? '#EA580C' : '#2B9D8F'
  const statusPillColor = p.isMiserMode ? '#9A3412' : '#176E63'
  const statusPillText = p.isMiserMode
    ? '&#128184; FREE MISER ALERT'
    : '&#127881; TREAT SECURED'

  const headline = p.isMiserMode
    ? `${friendName} renewed on <span style="color:#EA580C;">FREE Tier!</span> &#128557;&#128184;`
    : p.isUpgrade
      ? `${friendName} <span style="color:#2B9D8F;">upgraded</span> to ${planPrice}! &#127881;`
      : `${friendName} renewed with <span style="color:#FF6B8B;">${planPrice}</span>! &#127881;`

  const summaryNote = p.isMiserMode
    ? `She skipped both the Kinder Joy and the Chocolate bar and unlocked the <strong>Cute Bestie Miser Poem</strong> instead! At least she's still your bestie &#129402;&#128150;`
    : `Awesome news, ${senderName}! She officially renewed her BestiePass&trade; and locked in your <strong>${planPrice}</strong> snack tax (${paymentMethod}).`

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background-color:#FFF9F5;font-family:'Nunito','Segoe UI',Arial,sans-serif;color:#2D1E2F;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#FFF9F5;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;">
          <tr>
            <td align="center" style="padding:0 0 14px 0;">
              <span style="display:inline-block;padding:8px 16px;border-radius:999px;background-color:#FFFFFF;border:2px solid #2D1E2F;font-size:14px;font-weight:800;color:#2D1E2F;">
                &#128140; BestiePass<span style="color:#FF6B8B;">&trade;</span> Owner Update
              </span>
            </td>
          </tr>

          <tr>
            <td style="background-color:#FFFFFF;border:3px solid #2D1E2F;border-radius:28px;padding:26px 24px;box-shadow:0 8px 0 #2D1E2F;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding:0 0 16px 0;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td align="left">
                          <span style="display:inline-block;padding:6px 14px;border-radius:999px;background-color:#FFE8F0;border:1px solid #FFC4D6;color:#D9466A;font-size:12px;font-weight:800;">
                            Hey ${senderName} &#10024;
                          </span>
                        </td>
                        <td align="right">
                          <span style="display:inline-block;padding:6px 12px;border-radius:10px;background-color:${statusPillBg};border:2px solid ${statusPillBorder};color:${statusPillColor};font-family:monospace;font-size:12px;font-weight:800;">
                            ${statusPillText}
                          </span>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <tr>
                  <td style="padding:0 0 10px 0;">
                    <h1 style="margin:0;font-family:'Fredoka','Segoe UI',Arial,sans-serif;font-size:27px;line-height:1.2;font-weight:800;color:#2D1E2F;">
                      ${headline}
                    </h1>
                  </td>
                </tr>

                <tr>
                  <td style="padding:0 0 18px 0;font-size:15px;line-height:1.6;font-weight:600;color:#5C495E;">
                    ${summaryNote}
                  </td>
                </tr>

                <!-- Details Table -->
                <tr>
                  <td style="padding:0 0 18px 0;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#FFF5F8;border:2px solid #F1D4DF;border-radius:20px;">
                      <tr>
                        <td style="padding:16px 20px;">
                          <div style="font-size:11px;font-weight:800;letter-spacing:0.8px;text-transform:uppercase;color:#FF6B8B;margin-bottom:10px;">
                            Renewal Details
                          </div>
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:13px;line-height:1.8;">
                            <tr>
                              <td style="font-weight:700;color:#6E5A6F;width:130px;">Friend:</td>
                              <td style="font-weight:800;color:#2D1E2F;">${friendName}</td>
                            </tr>
                            <tr>
                              <td style="font-weight:700;color:#6E5A6F;">Her Email:</td>
                              <td style="font-weight:800;color:#2D1E2F;">
                                <a href="mailto:${friendEmail}" style="color:#FF6B8B;text-decoration:none;">${friendEmail}</a>
                              </td>
                            </tr>
                            <tr>
                              <td style="font-weight:700;color:#6E5A6F;">Chosen Tier:</td>
                              <td style="font-weight:800;color:#2D1E2F;">${planName} (${planPrice})</td>
                            </tr>
                            <tr>
                              <td style="font-weight:700;color:#6E5A6F;">Payment:</td>
                              <td style="font-weight:800;color:#2B9D8F;">${paymentMethod}</td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <!-- Perks -->
                <tr>
                  <td style="padding:0 0 18px 0;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#FCFAFB;border:2px dashed #E6CFD9;border-radius:18px;">
                      <tr>
                        <td style="padding:14px 16px;">
                          <div style="font-size:11px;font-weight:800;letter-spacing:0.7px;text-transform:uppercase;color:#6E5A6F;margin-bottom:10px;">
                            Perks She Picked
                          </div>
                          <div>${perkPills}</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <tr>
                  <td style="padding:14px 0 0 0;border-top:1px solid #EEDEE6;font-family:monospace;font-size:11px;font-weight:700;color:#7D687F;">
                    PASS ID: ${passId} &nbsp;&bull;&nbsp; ACTIVATED: ${activatedDate}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`.trim()
}

function buildFriendTextFallback(p: RenewalEmailPayload): string {
  const perksLine =
    p.perks.length > 0 ? p.perks.join(', ') : 'All standard bestie vibes ✨'

  if (p.isMiserMode) {
    return [
      `Hey ${p.friendName}! 💖`,
      '',
      `Your BestiePass™ with ${p.senderName} is officially renewed on the ${p.planName} (${p.planPrice})!`,
      '',
      '📜 Official Bestie Miser Poem:',
      'Roses are red, Kinder Joys are sweet,',
      'You picked the Free Tier and hid every treat.',
      `No chocolate for ${p.senderName}, not even one bite,`,
      'Certified miser… yet still my bestie for life! 💖🍫',
      '',
      `Unlocked Perks: ${perksLine}`,
      `Pass ID: ${p.passId} • Activated: ${p.activatedDate}`,
    ].join('\n')
  }

  return [
    `Yay ${p.friendName}!! 🎉💖`,
    '',
    `Your BestiePass™ with ${p.senderName} is officially ACTIVATED!`,
    `Active Tier: ${p.planName} (${p.planPrice})`,
    `Snack Tax: ${p.paymentMethod}`,
    `Unlocked Perks: ${perksLine}`,
    `Pass ID: ${p.passId} • Activated: ${p.activatedDate}`,
  ].join('\n')
}

function buildOwnerTextFallback(p: RenewalEmailPayload): string {
  const perksLine =
    p.perks.length > 0 ? p.perks.join(', ') : 'Standard bestie vibes'

  return [
    `Hey ${p.senderName}!`,
    '',
    `${p.friendName} (${p.friendEmail}) ${p.isUpgrade ? 'upgraded' : 'renewed'} her BestiePass™!`,
    `Chosen Tier: ${p.planName} (${p.planPrice})`,
    `Payment: ${p.paymentMethod}`,
    `Selected Perks: ${perksLine}`,
    `Pass ID: ${p.passId} • Activated: ${p.activatedDate}`,
  ].join('\n')
}

export function buildMailtoFallbackUrl(p: RenewalEmailPayload): string {
  const subject = p.isMiserMode
    ? `BestiePass™ Renewed on Free (Cutest Miser!) — ${p.passId}`
    : `BestiePass™ Activated: ${p.planName} (${p.planPrice}) — ${p.passId}`
  const body = buildOwnerTextFallback(p)
  const params = new URLSearchParams({
    cc: p.friendEmail,
    subject,
    body,
  })
  return `mailto:${encodeURIComponent(p.ownerEmail)}?${params.toString()}`
}

export async function sendRenewalEmails(
  payload: RenewalEmailPayload
): Promise<EmailDeliveryState> {
  if (!isEmailJsConfigured()) {
    return {
      status: 'not_configured',
      message:
        'EmailJS keys are not configured in .env yet — add them to send automatically, or use the Email App button below.',
    }
  }

  const perksText =
    payload.perks.length > 0
      ? payload.perks.join(', ')
      : 'All standard Bestie vibes'

  const friendSubject = payload.isMiserMode
    ? `BestiePass™ Renewed on Free (Cutest Miser Award 💸) — ${payload.passId}`
    : payload.isUpgrade
      ? `BestiePass™ Upgraded to ${payload.planPrice}! 🎉`
      : `Your BestiePass™ is Activated! (${payload.planName}) 🎉`

  const ownerSubject = payload.isMiserMode
    ? `💸 ${payload.friendName} renewed on FREE (Miser Mode!)`
    : payload.isUpgrade
      ? `🍫 ${payload.friendName} upgraded BestiePass™ to ${payload.planPrice}!`
      : `🎉 ${payload.friendName} renewed BestiePass™ (${payload.planPrice})!`

  const friendParams = {
    to_email: payload.friendEmail.trim(),
    to_name: payload.friendName,
    from_name: payload.senderName,
    reply_to: payload.ownerEmail.trim(),
    friend_email: payload.friendEmail.trim(),
    friend_name: payload.friendName,
    owner_email: payload.ownerEmail.trim(),
    subject: friendSubject,
    plan_name: payload.planName,
    plan_price: payload.planPrice,
    payment_method: payload.paymentMethod,
    perks: perksText,
    pass_id: payload.passId,
    activated_date: payload.activatedDate,
    message: buildFriendTextFallback(payload),
    html_content: buildFriendHtmlEmail(payload),
  }

  const ownerParams = {
    to_email: payload.ownerEmail.trim(),
    to_name: payload.senderName,
    from_name: payload.friendName,
    reply_to: payload.friendEmail.trim(),
    friend_email: payload.friendEmail.trim(),
    friend_name: payload.friendName,
    owner_email: payload.ownerEmail.trim(),
    subject: ownerSubject,
    plan_name: payload.planName,
    plan_price: payload.planPrice,
    payment_method: payload.paymentMethod,
    perks: perksText,
    pass_id: payload.passId,
    activated_date: payload.activatedDate,
    message: buildOwnerTextFallback(payload),
    html_content: buildOwnerHtmlEmail(payload),
  }

  try {
    const [friendRes, ownerRes] = await Promise.allSettled([
      emailjs.send(SERVICE_ID, FRIEND_TEMPLATE_ID, friendParams, {
        publicKey: PUBLIC_KEY,
      }),
      emailjs.send(SERVICE_ID, OWNER_TEMPLATE_ID, ownerParams, {
        publicKey: PUBLIC_KEY,
      }),
    ])

    const friendOk = friendRes.status === 'fulfilled'
    const ownerOk = ownerRes.status === 'fulfilled'

    if (friendOk && ownerOk) {
      return {
        status: 'sent',
        message: `Confirmation emails sent to ${payload.friendEmail} & ${payload.ownerEmail}!`,
      }
    }

    if (friendOk || ownerOk) {
      const targetOk = friendOk ? payload.friendEmail : payload.ownerEmail
      const targetFail = friendOk ? payload.ownerEmail : payload.friendEmail
      return {
        status: 'error',
        message: `Sent to ${targetOk}, but failed sending to ${targetFail}. Please check your EmailJS template settings.`,
      }
    }

    return {
      status: 'error',
      message:
        'Could not deliver emails via EmailJS. Check your Service ID, Template ID, and Public Key.',
    }
  } catch {
    return {
      status: 'error',
      message:
        'Network error while sending emails. You can retry or open a draft in your email app.',
    }
  }
}
