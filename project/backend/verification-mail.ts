const encoder = new TextEncoder();

export const verificationPurposes = ["register", "reset", "bind"] as const;
export type VerificationPurpose = (typeof verificationPurposes)[number];

type PurposeCopy = {
  headingZh: string;
  headingEn: string;
  purposeZh: string;
  purposeEn: string;
  whereZh: string;
  whereEn: string;
};

const copy: Record<VerificationPurpose, PurposeCopy> = {
  register: {
    headingZh: "注册验证码",
    headingEn: "Sign-up verification code",
    purposeZh: "你正在创建新的 LovisMind 账号。",
    purposeEn: "You're creating a new LovisMind account.",
    whereZh: "请回到注册页，在「验证码」一栏输入上方的六位数字。",
    whereEn: "Enter it in the verification code field on the LovisMind sign-up page.",
  },
  reset: {
    headingZh: "密码重置验证码",
    headingEn: "Password reset code",
    purposeZh: "我们收到了重置 LovisMind 账号密码的请求。",
    purposeEn: "We received a request to reset the password for a LovisMind account.",
    whereZh: "请回到「找回密码」页面，输入验证码并设置新密码。",
    whereEn: "Enter it in the verification code field on the LovisMind password reset page.",
  },
  bind: {
    headingZh: "绑定邮箱验证码",
    headingEn: "Email linking code",
    purposeZh: "你正在把这个邮箱地址绑定到 LovisMind 账号。",
    purposeEn: "You're linking this email address to a LovisMind account.",
    whereZh: "请在「账号设置」的「绑定邮箱」区域输入验证码。",
    whereEn: "Enter the code under “Link an email” in your account settings.",
  },
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]!);
}

function toBase64(bytes: Uint8Array) {
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 8_192)
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 8_192));
  return btoa(binary);
}

export function base64Lines(value: string, width = 76) {
  if (!Number.isInteger(width) || width < 4) throw new Error("Invalid base64 line width");
  const encoded = toBase64(encoder.encode(value));
  const lines: string[] = [];
  for (let offset = 0; offset < encoded.length; offset += width)
    lines.push(encoded.slice(offset, offset + width));
  return lines;
}

const maxEncodedWordBytes = 42;

// RFC 2047 encoded words may not split a UTF-8 character, so accumulate whole
// characters until the next one would push the encoded word past 75 characters.
export function encodeSubject(subject: string) {
  const words: string[] = [];
  let bytes: number[] = [];
  const flush = () => {
    if (!bytes.length) return;
    words.push(`=?UTF-8?B?${toBase64(Uint8Array.from(bytes))}?=`);
    bytes = [];
  };
  for (const character of subject) {
    const characterBytes = encoder.encode(character);
    if (bytes.length + characterBytes.length > maxEncodedWordBytes) flush();
    bytes.push(...characterBytes);
  }
  flush();
  return words.join("\r\n ");
}

export function renderVerificationMail(purpose: VerificationPurpose, code: string) {
  if (!/^\d{6}$/.test(code)) throw new Error("Verification code must be six digits");
  const detail = copy[purpose];
  if (!detail) throw new Error("Unknown verification purpose");
  const subject = `LovisMind ${detail.headingZh} / ${detail.headingEn}`;

  const intro = [detail.purposeZh, detail.purposeEn];
  const instructions = [
    "10 分钟内有效 / Expires in 10 minutes",
    detail.whereZh, detail.whereEn,
    "请勿分享验证码。若非本人操作，请忽略此邮件。",
    "Never share your code. If you didn’t request it, ignore this email.",
  ];
  const text = [subject, "", ...intro, "", code, "", ...instructions].join("\r\n");
  const paragraphs = (lines: string[]) => lines.map(line => '<p>' + escapeHtml(line) + '</p>').join("\r\n");
  const html = [
    '<!doctype html><html lang="zh-Hans"><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<title>' + escapeHtml(subject) + '</title></head>',
    '<body style="max-width:560px;margin:auto;padding:20px;font:16px/1.5 sans-serif">',
    '<h1 style="font-size:20px">' + escapeHtml(subject) + '</h1>',
    paragraphs(intro),
    '<div style="font-family:monospace;font-size:36px;font-weight:700;letter-spacing:3px;user-select:all;-webkit-user-select:all;">' + code + '</div>',
    paragraphs(instructions),
    '</body></html>',
  ].join("\r\n");

  return { subject, text, html };
}

export type VerificationMessageInput = {
  from: string;
  to: string;
  purpose: VerificationPurpose;
  code: string;
  date: Date;
  boundary: string;
  messageId: string;
};

function singleLine(value: string, name: string) {
  if (/[\r\n]/.test(value)) throw new Error(`Invalid ${name} header value`);
  return value;
}

export function formatMailDate(date: Date) {
  const value = date.toUTCString();
  if (!value.endsWith("GMT")) throw new Error("Invalid mail date");
  return value.replace(/GMT$/, "+0000");
}

export function dotStuff(message: string) {
  return message.split("\r\n").map(line => line.startsWith(".") ? `.${line}` : line).join("\r\n");
}

export function buildVerificationMessage(input: VerificationMessageInput) {
  const { subject, text, html } = renderVerificationMail(input.purpose, input.code);
  const from = singleLine(input.from, "From");
  const to = singleLine(input.to, "To");
  const boundary = singleLine(input.boundary, "MIME boundary");
  const messageId = singleLine(input.messageId, "Message-ID");
  if (!/^[A-Za-z0-9._=+-]+$/.test(boundary)) throw new Error("Invalid MIME boundary");
  if (text.includes(boundary) || html.includes(boundary)) throw new Error("MIME boundary collision");

  return dotStuff([
    `From: LovisMind <${from}>`,
    `To: <${to}>`,
    `Subject: ${encodeSubject(subject)}`,
    `Date: ${formatMailDate(input.date)}`,
    `Message-ID: <${messageId}>`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    ...base64Lines(text),
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    ...base64Lines(html),
    `--${boundary}--`,
  ].join("\r\n"));
}