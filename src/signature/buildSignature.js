import {
  BRAND,
  LOGO_SIZE,
  SOCIAL_ICON_SIZE,
  getSignatureLogoUrl,
  getSocialLinks
} from './assets.js';

/** Default values for a new signature. */
export const EMPTY_DETAILS = {
  name: '',
  designation: '',
  department: '',
  mobile: '',
  email: '',
  website: BRAND.website
};

/** Escape user input for safe use inside HTML text and attributes. */
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function clean(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

/** Website text as displayed (no protocol, no trailing slash). */
export function displayWebsite(value) {
  return clean(value)
    .replace(/^https?:\/\//i, '')
    .replace(/\/+$/, '');
}

/** Website as a full https URL for links. */
export function websiteHref(value) {
  const site = clean(value);
  if (!site) return '';
  return /^https?:\/\//i.test(site) ? site : `https://${site}`;
}

/** Digits and a leading + only, for tel: links. */
export function phoneHref(value) {
  const raw = clean(value);
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  return `tel:${raw.startsWith('+') ? '+' : ''}${digits}`;
}

export function isValidEmail(value) {
  const email = clean(value);
  return email === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/** Normalised copy of the form values used by both HTML and text builders. */
export function normalizeDetails(details) {
  return {
    name: clean(details.name),
    designation: clean(details.designation),
    department: clean(details.department),
    mobile: clean(details.mobile),
    email: clean(details.email),
    website: clean(details.website)
  };
}

function roleLine(d) {
  return [d.designation, d.department].filter(Boolean).join(', ');
}

/**
 * Build the signature as table-based HTML with inline styles only, which is
 * what Outlook (Word rendering engine) and Gmail both support reliably.
 */
export function buildSignatureHtml(details, options = {}) {
  const d = normalizeDetails(details);
  const c = BRAND.colors;
  const font = BRAND.fontFamily;
  const logoSrc = options.logoSrc || getSignatureLogoUrl();
  const siteHref = websiteHref(d.website);
  const siteText = displayWebsite(d.website);

  const name = d.name || '[Employee Name]';
  const role = roleLine(d);
  const roleText = role ? `${escapeHtml(role)} | ${BRAND.companyName}` : BRAND.companyName;

  const linkStyle = `color:${c.text};text-decoration:none;`;
  const labelCell = (label) =>
    `<td valign="top" style="padding:0 8px 2px 0;font-family:${font};font-size:13px;line-height:18px;font-weight:bold;color:${c.lightBlue};mso-line-height-rule:exactly;">${label}</td>`;
  const valueCell = (html) =>
    `<td valign="top" style="padding:0 0 2px 0;font-family:${font};font-size:13px;line-height:18px;color:${c.text};mso-line-height-rule:exactly;">${html}</td>`;

  const contactRows = [];
  if (d.mobile) {
    const href = phoneHref(d.mobile);
    const text = escapeHtml(d.mobile);
    contactRows.push(
      `<tr>${labelCell('M')}${valueCell(href ? `<a href="${escapeHtml(href)}" style="${linkStyle}">${text}</a>` : text)}</tr>`
    );
  }
  if (d.email) {
    const text = escapeHtml(d.email);
    contactRows.push(
      `<tr>${labelCell('E')}${valueCell(`<a href="mailto:${text}" style="${linkStyle}">${text}</a>`)}</tr>`
    );
  }
  if (siteText) {
    contactRows.push(
      `<tr>${labelCell('W')}${valueCell(`<a href="${escapeHtml(siteHref)}" target="_blank" style="${linkStyle}">${escapeHtml(siteText)}</a>`)}</tr>`
    );
  }

  const contactTable = contactRows.length
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin-top:8px;">${contactRows.join('')}</table>`
    : '';

  const logoLink = siteHref || 'https://www.aladdin365.com';

  const socialLinks = options.socialLinks || getSocialLinks();
  const socialIcons = socialLinks
    .map((link, index) => {
      const spacing = index < socialLinks.length - 1 ? 'padding:0 7px 0 0;' : 'padding:0;';
      return (
        `<td valign="middle" style="${spacing}">` +
        `<a href="${escapeHtml(link.url)}" target="_blank" title="${escapeHtml(BRAND.companyName + ' on ' + link.label)}" style="text-decoration:none;">` +
        `<img src="${escapeHtml(link.iconUrl)}" alt="${escapeHtml(link.label)}" width="${SOCIAL_ICON_SIZE}" height="${SOCIAL_ICON_SIZE}" style="display:block;width:${SOCIAL_ICON_SIZE}px;height:${SOCIAL_ICON_SIZE}px;border:0;outline:none;text-decoration:none;" />` +
        `</a></td>`
      );
    })
    .join('');
  const socialCell = socialIcons
    ? `<td valign="middle" style="padding:0 0 0 14px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>${socialIcons}</tr></table></td>`
    : '';

  return [
    `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600" style="border-collapse:collapse;width:600px;max-width:600px;background-color:#ffffff;font-family:${font};">`,
    `<tr><td style="padding:0;">`,
    `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">`,
    `<tr>`,
    `<td valign="middle" width="${LOGO_SIZE.width + 24}" style="padding:14px 24px 14px 0;width:${LOGO_SIZE.width + 24}px;">`,
    `<a href="${escapeHtml(logoLink)}" target="_blank" style="text-decoration:none;">`,
    `<img src="${escapeHtml(logoSrc)}" alt="${BRAND.companyName}" width="${LOGO_SIZE.width}" height="${LOGO_SIZE.height}" style="display:block;width:${LOGO_SIZE.width}px;height:${LOGO_SIZE.height}px;border:0;outline:none;text-decoration:none;" />`,
    `</a>`,
    `</td>`,
    `<td valign="top" width="1" style="width:1px;padding:0;border-left:1px solid ${c.divider};font-size:1px;line-height:1px;">&nbsp;</td>`,
    `<td valign="middle" style="padding:10px 0 12px 24px;">`,
    `<div style="font-family:${font};font-size:16px;line-height:21px;font-weight:bold;color:${c.navy};mso-line-height-rule:exactly;">${escapeHtml(name)}</div>`,
    `<div style="font-family:${font};font-size:13px;line-height:19px;color:${c.plum};mso-line-height-rule:exactly;">${roleText}</div>`,
    contactTable,
    `</td>`,
    `</tr>`,
    `</table>`,
    `</td></tr>`,
    `<tr><td style="padding:0;height:2px;line-height:2px;font-size:2px;background-color:${c.lightBlue};">&nbsp;</td></tr>`,
    `<tr><td style="padding:9px 0 0 0;">`,
    `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">`,
    `<tr>`,
    `<td valign="middle" style="padding:0 14px 0 0;font-family:${font};font-size:11px;line-height:16px;font-weight:bold;letter-spacing:0.4px;color:${c.navy};white-space:nowrap;mso-line-height-rule:exactly;">${escapeHtml(BRAND.tagline)}</td>`,
    `<td valign="middle" style="padding:0 0 0 14px;border-left:1px solid ${c.divider};font-family:${font};font-size:12px;line-height:16px;color:${c.muted};white-space:nowrap;mso-line-height-rule:exactly;">${escapeHtml(BRAND.motto)}</td>`,
    socialCell,
    `</tr>`,
    `</table>`,
    `</td></tr>`,
    `</table>`
  ].join('');
}

/** Plain-text version for clients that do not accept rich content. */
export function buildSignaturePlainText(details) {
  const d = normalizeDetails(details);
  const role = roleLine(d);
  const lines = [
    d.name || '[Employee Name]',
    role ? `${role} | ${BRAND.companyName}` : BRAND.companyName,
    ''
  ];
  if (d.mobile) lines.push(`M  ${d.mobile}`);
  if (d.email) lines.push(`E  ${d.email}`);
  if (d.website) lines.push(`W  ${displayWebsite(d.website)}`);
  lines.push('', `${BRAND.tagline}  |  ${BRAND.motto}`);
  getSocialLinks().forEach((link) => lines.push(`${link.label}: ${link.url}`));
  return lines.join('\n');
}

/** Complete standalone HTML document, e.g. for an Outlook .htm signature file. */
export function buildSignatureDocument(details, options = {}) {
  const d = normalizeDetails(details);
  const title = escapeHtml(`${d.name || 'Employee'} – ${BRAND.companyName} Email Signature`);
  return [
    '<!DOCTYPE html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="UTF-8" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1.0" />',
    `<title>${title}</title>`,
    '</head>',
    '<body style="margin:0;padding:0;background-color:#ffffff;">',
    buildSignatureHtml(details, options),
    '</body>',
    '</html>',
    ''
  ].join('\n');
}

/** File name for a downloaded signature, e.g. "Aladdin365-Signature-Jane-Doe.htm". */
export function signatureFileName(details) {
  const name = normalizeDetails(details).name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');
  return `${BRAND.companyName}-Signature${name ? '-' + name : ''}.htm`;
}
