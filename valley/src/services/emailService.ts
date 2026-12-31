import emailjs from '@emailjs/browser'
import type { EmailDeliveryState } from '../types/friendship'

export interface SelectedPerkDetail {
  label: string
  emoji: string
  costNote: string
  description: string
}

export interface RenewalEmailPayload {
  friendEmail: string
  friendName: string
  senderName: string
  ownerEmail: string
  yearsLabel: string
  planName: string
  planTagline: string
  planPrice: string
  paymentMethod: string
  planAccentColor: string
  planFeatures: string[]
  isMiserMode: boolean
  selectedPerks: SelectedPerkDetail[]
  totalPerksCount: number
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

function buildPlanFeaturesHtml(
  features: string[],
  accentColor: string
): string {
  return features
    .map(
      (feat) => `
      <tr>
        <td style="padding:4px 0;vertical-align:top;width:22px;">
          <span style="display:inline-block;width:16px;height:16px;line-height:16px;text-align:center;border-radius:999px;background-color:${escapeHtml(accentColor)};color:#FFFFFF;font-size:10px;font-weight:800;">&#10003;</span>
        </td>
        <td style="padding:4px 0;font-size:13px;font-weight:700;color:#3F2D42;line-height:1.45;">
          ${escapeHtml(feat)}
        </td>
      </tr>`
    )
    .join('')
}

function buildSelectedPerksCardsHtml(perks: SelectedPerkDetail[]): string {
  if (perks.length === 0) {
    return `
      <div style="padding:12px 14px;border-radius:14px;background-color:#FCFAFB;border:1px solid #EFE3E9;font-size:12px;font-weight:700;color:#6E5A6F;">
        No bonus add-ons toggled — standard Bestie vibes included &#10024;
      </div>`
  }

  return perks
    .map(
      (perk) => `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:8px;background-color:#FFF3F7;border:2px solid #FF6B8B;border-radius:16px;">
        <tr>
          <td style="padding:10px 12px;vertical-align:top;width:30px;font-size:20px;line-height:1.1;">
            ${escapeHtml(perk.emoji)}
          </td>
          <td style="padding:10px 12px 10px 2px;vertical-align:top;">
            <div style="font-size:13px;font-weight:800;color:#2D1E2F;line-height:1.3;">
              ${escapeHtml(perk.label)}
              <span style="float:right;display:inline-block;width:18px;height:18px;line-height:18px;text-align:center;border-radius:999px;background-color:#FF6B8B;color:#FFFFFF;font-size:10px;font-weight:800;">&#10003;</span>
            </div>
            <div style="margin-top:2px;font-size:12px;font-weight:600;color:#6E5A6F;line-height:1.4;">
              ${escapeHtml(perk.description)}
            </div>
            <div style="margin-top:3px;font-size:11px;font-weight:800;color:#FF6B8B;">
              ${escapeHtml(perk.costNote)}
            </div>
          </td>
        </tr>
      </table>`
    )
    .join('')
}

function buildSelectedTierSectionHtml(p: RenewalEmailPayload): string {
  const planName = escapeHtml(p.planName)
  const planTagline = escapeHtml(p.planTagline)
  const planPrice = escapeHtml(p.planPrice)
  const paymentMethod = escapeHtml(p.paymentMethod)
  const tierBg = p.isMiserMode
    ? '#EEF1FF'
    : p.planAccentColor === '#3BB29D'
      ? '#EAFCF7'
      : '#FFF0F5'
  const featuresRows = buildPlanFeaturesHtml(p.planFeatures, p.planAccentColor)

  return `
    <tr>
      <td style="padding:0 0 18px 0;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${tierBg};border:2px solid #2D1E2F;border-radius:22px;box-shadow:0 4px 0 #2D1E2F;">
          <tr>
            <td style="padding:18px 20px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="left" style="vertical-align:top;">
                    <div style="font-size:11px;font-weight:800;letter-spacing:0.8px;text-transform:uppercase;color:${escapeHtml(p.planAccentColor)};margin-bottom:4px;">
                      Selected Subscription Tier
                    </div>
                    <div style="font-size:22px;font-weight:800;color:#2D1E2F;line-height:1.2;">
                      ${planName}
                    </div>
                    <div style="font-size:12px;font-weight:700;color:#6E5A6F;margin-top:2px;">
                      ${planTagline}
                    </div>
                  </td>
                  <td align="right" style="vertical-align:top;">
                    <span style="display:inline-block;padding:6px 14px;border-radius:999px;background-color:#FFFFFF;border:2px solid #2D1E2F;font-size:14px;font-weight:800;color:#2D1E2F;white-space:nowrap;">
                      ${planPrice}
                    </span>
                  </td>
                </tr>
              </table>

              <div style="margin:12px 0;padding:8px 12px;border-radius:12px;background-color:#FFFFFF;border:1px solid #EBDDE4;display:inline-block;font-size:12px;font-weight:800;color:#2D1E2F;">
                ${paymentMethod}
              </div>

              <div style="border-top:1px solid #E5D6DF;padding-top:10px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  ${featuresRows}
                </table>
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>`
}

function buildSpecialNoticeHtml(
  p: RenewalEmailPayload,
  forOwner: boolean
): string {
  const friendName = escapeHtml(p.friendName)
  const senderName = escapeHtml(p.senderName)
  const planPrice = escapeHtml(p.planPrice)
  const paymentMethod = escapeHtml(p.paymentMethod)

  if (p.isMiserMode) {
    return `
      <tr>
        <td style="padding:0 0 18px 0;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#FFF7E8;border:2px solid #FDBA74;border-radius:20px;">
            <tr>
              <td style="padding:18px 20px;">
                <div style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:#FFE4B5;color:#9A3412;font-size:11px;font-weight:800;letter-spacing:0.6px;text-transform:uppercase;margin-bottom:8px;">
                  &#128220; Official Bestie Miser Poem
                </div>
                <div style="font-size:14px;font-weight:800;color:#9A3412;margin-bottom:10px;">
                  ${
                    forOwner
                      ? `Roast Sent to ${friendName}: She Picked $0 Free Tier &#129402;`
                      : `A Little Poem for ${friendName} (From a Very Hungry ${senderName}) &#129402;`
                  }
                </div>
                <div style="background-color:#FFFFFF;border:2px dashed #F7B98A;border-radius:14px;padding:14px 16px;font-size:14px;font-weight:700;font-style:italic;line-height:1.7;color:#3F2D42;">
                  Roses are red, Kinder Joys are sweet,<br/>
                  You picked the Free Tier and hid every treat.<br/>
                  No chocolate for ${senderName}, not even one bite,<br/>
                  Certified miser&hellip; yet still my bestie for life! &#128150;&#127851;
                </div>
                <div style="margin-top:10px;font-size:12px;font-weight:600;color:#7C2D12;line-height:1.5;">
                  ${
                    forOwner
                      ? `${friendName} left your snack plate empty today, but her BestiePass&trade; is active with all the perks below!`
                      : `Zero snacks paid, 100% best-friend privileges still unlocked &mdash; because you&apos;re priceless (even if your snack wallet is locked tight &#128056;&#128184;).`
                  }
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>`
  }

  return `
    <tr>
      <td style="padding:0 0 18px 0;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#EAFCF7;border:2px solid #4ECDC4;border-radius:20px;">
          <tr>
            <td style="padding:16px 20px;">
              <div style="font-size:14px;font-weight:800;color:#176E63;margin-bottom:4px;">
                ${forOwner ? `&#127881; Snack Tax Secured: ${planPrice}!` : `&#127881; Snack Tax Approved!`}
              </div>
              <div style="font-size:13px;font-weight:600;color:#1F4E48;line-height:1.5;">
                ${
                  forOwner
                    ? `${friendName} locked in <strong>${planPrice}</strong> (${paymentMethod}). Go claim your treat on the next hangout! &#10024;`
                    : `${senderName} has been officially notified of your <strong>${planPrice}</strong> choice (${paymentMethod}). Can&apos;t wait to collect on your next hangout! &#10024;`
                }
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>`
}

function buildWrappedSummaryHtml(): string {
  return `
    <tr>
      <td style="padding:0 0 18px 0;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td width="49%" style="background-color:#FFF3CD;border:2px solid #FFE082;border-radius:16px;padding:12px 14px;vertical-align:top;">
              <div style="font-size:10px;font-weight:800;text-transform:uppercase;color:#6E5A6F;">Inside Jokes</div>
              <div style="font-size:18px;font-weight:800;color:#2D1E2F;margin-top:2px;">999+</div>
              <div style="font-size:11px;font-weight:700;color:#6E5A6F;">None explainable in public</div>
            </td>
            <td width="2%"></td>
            <td width="49%" style="background-color:#E5FAF4;border:2px solid #A3EAD7;border-radius:16px;padding:12px 14px;vertical-align:top;">
              <div style="font-size:10px;font-weight:800;text-transform:uppercase;color:#6E5A6F;">Real Baddie Energy</div>
              <div style="font-size:18px;font-weight:800;color:#2D1E2F;margin-top:2px;">100/10 &#128526;</div>
              <div style="font-size:11px;font-weight:700;color:#6E5A6F;">Sunset shades certified</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>`
}

function buildWebsiteStyledEmailHtml(
  p: RenewalEmailPayload,
  forOwner: boolean
): string {
  const friendName = escapeHtml(p.friendName)
  const friendEmail = escapeHtml(p.friendEmail)
  const senderName = escapeHtml(p.senderName)
  const yearsLabel = escapeHtml(p.yearsLabel)
  const planPrice = escapeHtml(p.planPrice)
  const passId = escapeHtml(p.passId)
  const activatedDate = escapeHtml(p.activatedDate)

  const badgeBg = p.isMiserMode ? '#FFF3CD' : '#D9FBF2'
  const badgeBorder = p.isMiserMode ? '#EA580C' : '#2B9D8F'
  const badgeColor = p.isMiserMode ? '#9A3412' : '#176E63'
  const badgeText = p.isMiserMode
    ? '&#10003; MISER MODE ($0)'
    : '&#10003; ACTIVATED'

  const heroTitle = forOwner
    ? p.isMiserMode
      ? `${friendName} renewed on <span style="color:#EA580C;">FREE Tier!</span> &#129402;&#128184;`
      : p.isUpgrade
        ? `${friendName} <span style="color:#2B9D8F;">upgraded</span> to ${planPrice}! &#127881;`
        : `${friendName} renewed with <span style="color:#FF6B8B;">${planPrice}</span>! &#127881;`
    : p.isMiserMode
      ? `Renewed on Free... <span style="color:#EA580C;">Okay Cutie Miser!</span> &#129402;&#128184;`
      : p.isUpgrade
        ? `Upgrade Activated! <span style="color:#2B9D8F;">Sweet Choice!</span> &#127881;&#128150;`
        : `Yay!! BestiePass&trade; <span style="color:#2B9D8F;">Renewed!</span> &#127881;&#128150;`

  const heroSubtext = forOwner
    ? `Here is the exact breakdown of everything <strong>${friendName}</strong> (<a href="mailto:${friendEmail}" style="color:#FF6B8B;text-decoration:none;font-weight:800;">${friendEmail}</a>) just selected on the BestiePass&trade; website:`
    : `Official friendship subscription between <strong>${friendName}</strong> and <strong>${senderName}</strong> is live! Here is a complete copy of every detail you selected:`

  const perksCards = buildSelectedPerksCardsHtml(p.selectedPerks)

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
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
          <!-- Top Navbar Pill (mirrors website header) -->
          <tr>
            <td style="padding:0 0 16px 0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#FFFFFF;border:2px solid #2D1E2F;border-radius:999px;box-shadow:0 4px 0 #2D1E2F;">
                <tr>
                  <td align="left" style="padding:10px 18px;font-size:15px;font-weight:800;color:#2D1E2F;">
                    &#127827; BestiePass<span style="color:#FF6B8B;">&trade;</span>
                  </td>
                  <td align="right" style="padding:10px 16px;">
                    <span style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:${badgeBg};border:1px solid ${badgeBorder};color:${badgeColor};font-family:monospace;font-size:11px;font-weight:800;">
                      ${badgeText}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Card -->
          <tr>
            <td style="background-color:#FFFFFF;border:3px solid #2D1E2F;border-radius:28px;padding:26px 22px;box-shadow:0 8px 0 #2D1E2F;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <!-- Member Pills -->
                <tr>
                  <td style="padding:0 0 14px 0;">
                    <span style="display:inline-block;margin:0 6px 6px 0;padding:5px 12px;border-radius:999px;background-color:#FFE8F0;border:1px solid #FFC2D4;color:#D9466A;font-size:12px;font-weight:800;">
                      &#10024; Activated by ${friendName}
                    </span>
                    <span style="display:inline-block;margin:0 6px 6px 0;padding:5px 12px;border-radius:999px;background-color:#F2EDFF;border:1px solid #D7CCFF;color:#5B4794;font-size:12px;font-weight:800;">
                      Besties with ${senderName}
                    </span>
                    <span style="display:inline-block;margin:0 6px 6px 0;padding:5px 12px;border-radius:999px;background-color:#FFF3CD;border:1px solid #FFE082;color:#7D5800;font-size:12px;font-weight:800;">
                      ${yearsLabel}
                    </span>
                    <span style="display:inline-block;margin:0 0 6px 0;padding:5px 12px;border-radius:999px;background-color:#2D1E2F;color:#FFD166;font-size:11px;font-weight:800;">
                      &#128526; REAL BADDIE
                    </span>
                  </td>
                </tr>

                <!-- Hero Heading -->
                <tr>
                  <td style="padding:0 0 10px 0;">
                    <h1 style="margin:0;font-family:'Fredoka','Segoe UI',Arial,sans-serif;font-size:27px;line-height:1.18;font-weight:800;color:#2D1E2F;">
                      ${heroTitle}
                    </h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding:0 0 18px 0;font-size:14px;line-height:1.6;font-weight:600;color:#5C495E;">
                    ${heroSubtext}
                  </td>
                </tr>

                <!-- Member Account Bar -->
                <tr>
                  <td style="padding:0 0 18px 0;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#FFF9FB;border:2px solid #EFE0E8;border-radius:16px;">
                      <tr>
                        <td style="padding:12px 16px;font-size:12px;font-weight:700;color:#6E5A6F;">
                          Member Email: <strong style="color:#2D1E2F;">${friendEmail}</strong>
                          &nbsp;&bull;&nbsp;
                          Owner: <strong style="color:#2D1E2F;">${senderName}</strong>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <!-- Selected Subscription Tier Card -->
                ${buildSelectedTierSectionHtml(p)}

                <!-- Miser Poem or Snack Tax Confirmed -->
                ${buildSpecialNoticeHtml(p, forOwner)}

                <!-- Selected Bonus Perks Section -->
                <tr>
                  <td style="padding:0 0 18px 0;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#FFFFFF;border:2px solid #EFE1E8;border-radius:20px;">
                      <tr>
                        <td style="padding:16px 18px;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:12px;">
                            <tr>
                              <td align="left" style="font-size:15px;font-weight:800;color:#2D1E2F;">
                                Bonus Perks Selected (${p.selectedPerks.length}/${p.totalPerksCount})
                              </td>
                              <td align="right">
                                <span style="display:inline-block;padding:4px 10px;border-radius:10px;background-color:#FFF6D6;border:1px solid #FFE082;color:#805B00;font-family:monospace;font-size:11px;font-weight:800;white-space:nowrap;">
                                  TOTAL DUE: ${planPrice.toUpperCase()}
                                </span>
                              </td>
                            </tr>
                          </table>
                          ${perksCards}
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <!-- Wrapped Highlights -->
                ${buildWrappedSummaryHtml()}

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
              BestiePass&trade; Portal &bull; Billing Currency: Free Vibes, 1 Kinder Joy &amp; 1 Chocolate &#128150;
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`.trim()
}

function buildTextSummary(p: RenewalEmailPayload, forOwner: boolean): string {
  const perksLines =
    p.selectedPerks.length > 0
      ? p.selectedPerks.map((item) => `  - ${item.emoji} ${item.label} (${item.costNote})`)
      : ['  - Standard bestie vibes included']
  const featureLines = p.planFeatures.map((f) => `  ✓ ${f}`)

  return [
    forOwner
      ? `✨ BESTIEPASS™ OWNER UPDATE (${p.friendName} -> ${p.senderName}) ✨`
      : `✨ OFFICIAL BESTIEPASS™ RENEWAL CONFIRMATION ✨`,
    `Member: ${p.friendName} (${p.friendEmail})`,
    `With Bestie: ${p.senderName} (${p.yearsLabel})`,
    `Tier Selected: ${p.planName} — ${p.planPrice} (${p.paymentMethod})`,
    `Included Tier Features:`,
    ...featureLines,
    ...(p.isMiserMode
      ? [
          '',
          '📜 Official Bestie Miser Poem:',
          '  Roses are red, Kinder Joys are sweet,',
          '  You picked the Free Tier and hid every treat.',
          `  No chocolate for ${p.senderName}, not even one bite,`,
          '  Certified miser… yet still my bestie for life! 💖🍫',
        ]
      : []),
    '',
    `Bonus Perks Selected (${p.selectedPerks.length}/${p.totalPerksCount}):`,
    ...perksLines,
    '',
    `Pass ID: ${p.passId} • Activated: ${p.activatedDate}`,
  ].join('\n')
}

export function buildMailtoFallbackUrl(p: RenewalEmailPayload): string {
  const subject = p.isMiserMode
    ? `BestiePass™ Renewed on Free (Cutest Miser!) — ${p.passId}`
    : `BestiePass™ Activated: ${p.planName} (${p.planPrice}) — ${p.passId}`
  const body = buildTextSummary(p, true)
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
    payload.selectedPerks.length > 0
      ? payload.selectedPerks.map((p) => `${p.emoji} ${p.label}`).join(', ')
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

  const sharedFields = {
    friend_email: payload.friendEmail.trim(),
    friend_name: payload.friendName,
    owner_email: payload.ownerEmail.trim(),
    plan_name: payload.planName,
    plan_price: payload.planPrice,
    payment_method: payload.paymentMethod,
    perks: perksText,
    pass_id: payload.passId,
    activated_date: payload.activatedDate,
  }

  const friendParams = {
    ...sharedFields,
    to_email: payload.friendEmail.trim(),
    to_name: payload.friendName,
    from_name: payload.senderName,
    reply_to: payload.ownerEmail.trim(),
    subject: friendSubject,
    message: buildTextSummary(payload, false),
    html_content: buildWebsiteStyledEmailHtml(payload, false),
  }

  const ownerParams = {
    ...sharedFields,
    to_email: payload.ownerEmail.trim(),
    to_name: payload.senderName,
    from_name: payload.friendName,
    reply_to: payload.friendEmail.trim(),
    subject: ownerSubject,
    message: buildTextSummary(payload, true),
    html_content: buildWebsiteStyledEmailHtml(payload, true),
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

export interface PersonalLetterEmailPayload {
  letter: string
  wordCount: number
  friendName: string
  friendEmail: string
  senderName: string
  ownerEmail: string
  planName: string
  passId: string
}

function buildPersonalLetterEmailHtml(p: PersonalLetterEmailPayload): string {
  const friendName = escapeHtml(p.friendName)
  const senderName = escapeHtml(p.senderName)
  const friendEmail = escapeHtml(p.friendEmail || 'not provided')
  const planName = escapeHtml(p.planName)
  const passId = escapeHtml(p.passId)

  const paragraphsHtml = p.letter
    .trim()
    .split(/\n{2,}/)
    .map((block) => {
      const lines = block
        .split('\n')
        .map((line) => escapeHtml(line))
        .join('<br/>')
      return `<p style="margin:0 0 12px 0;font-size:14px;font-weight:600;color:#2D1E2F;line-height:1.65;">${lines}</p>`
    })
    .join('')

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /></head>
<body style="margin:0;padding:0;background-color:#FFF9F5;font-family:'Nunito','Segoe UI',Arial,sans-serif;color:#2D1E2F;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#FFF9F5;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background-color:#FFFFFF;border:3px solid #2D1E2F;border-radius:24px;padding:24px 20px;">
        <tr><td style="padding:0 0 12px 0;">
          <span style="display:inline-block;padding:4px 12px;border-radius:999px;background-color:#FFE8F0;border:1px solid #FFC2D4;color:#D9466A;font-size:11px;font-weight:800;">
            &#128140; Letter From ${friendName} &rarr; ${senderName}
          </span>
        </td></tr>
        <tr><td style="padding:0 0 10px 0;font-size:22px;font-weight:800;color:#2D1E2F;">
          ${friendName} wrote you a letter! &#10024;
        </td></tr>
        <tr><td style="padding:0 0 14px 0;font-size:12px;font-weight:700;color:#6E5A6F;">
          Active Tier: ${planName} &bull; Pass: ${passId} &bull; ${p.wordCount} words &bull; Reply to: ${friendEmail}
        </td></tr>
        <tr><td style="background-color:#FFFDFB;border:2px dashed #F1CBD9;border-radius:16px;padding:16px;">
          ${paragraphsHtml}
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`.trim()
}

export function buildPersonalLetterMailtoUrl(
  p: PersonalLetterEmailPayload
): string {
  const subject = `💌 Letter from ${p.friendName} (${p.wordCount} words) — ${p.passId}`
  const body = [
    `Dear ${p.senderName},`,
    '',
    p.letter.trim(),
    '',
    `— Written by ${p.friendName} (${p.planName} • ${p.passId})`,
  ].join('\n')
  const params = new URLSearchParams({ subject, body })
  return `mailto:${encodeURIComponent(p.ownerEmail)}?${params.toString()}`
}

export async function sendPersonalLetterEmail(
  payload: PersonalLetterEmailPayload
): Promise<EmailDeliveryState> {
  if (!isEmailJsConfigured()) {
    return {
      status: 'not_configured',
      message:
        'EmailJS keys are not configured in .env yet — use "Open Letter in Email App" below to send it right away!',
    }
  }

  const trimmedLetter = payload.letter.trim()
  const replyAddress = payload.friendEmail.trim() || payload.ownerEmail.trim()
  const subject = `💌 Letter from ${payload.friendName} (${payload.wordCount} words) — ${payload.passId}`
  const textBody = [
    `💌 NEW PERSONAL LETTER FROM ${payload.friendName.toUpperCase()} TO ${payload.senderName.toUpperCase()}`,
    `Active Tier: ${payload.planName} • Pass ID: ${payload.passId} • Words: ${payload.wordCount}/3000`,
    ...(payload.friendEmail ? [`From Email: ${payload.friendEmail}`] : []),
    '',
    trimmedLetter,
  ].join('\n')

  const params = {
    friend_email: payload.friendEmail.trim(),
    friend_name: payload.friendName,
    owner_email: payload.ownerEmail.trim(),
    plan_name: payload.planName,
    pass_id: payload.passId,
    to_email: payload.ownerEmail.trim(),
    to_name: payload.senderName,
    from_name: payload.friendName,
    reply_to: replyAddress,
    subject,
    message: textBody,
    html_content: buildPersonalLetterEmailHtml(payload),
  }

  try {
    await emailjs.send(SERVICE_ID, OWNER_TEMPLATE_ID, params, {
      publicKey: PUBLIC_KEY,
    })
    return {
      status: 'sent',
      message: `Your letter (${payload.wordCount.toLocaleString()} words) was delivered straight to ${payload.senderName}'s inbox! 💌`,
    }
  } catch {
    return {
      status: 'error',
      message:
        'Could not send the letter via EmailJS right now. Try again or click "Open Letter in Email App".',
    }
  }
}
