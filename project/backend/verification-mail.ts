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

  const text = [
    "LovisMind 个人知识库 / Personal knowledge vault",
    "================================================",
    "",
    `${detail.headingZh} / ${detail.headingEn}`,
    "",
    detail.purposeZh,
    detail.purposeEn,
    "",
    "你的验证码 / Your code",
    "",
    code,
    "",
    "10 分钟内有效 / Expires in 10 minutes",
    "",
    "输入位置 / Where to enter",
    detail.whereZh,
    detail.whereEn,
    "",
    "请勿分享 / Keep it private",
    "请勿把验证码告诉他人。LovisMind 工作人员不会向你索取验证码。",
    "Never share this code with anyone. LovisMind staff will never ask for it.",
    "",
    "若非本人操作，请忽略此邮件。",
    "If you didn’t request this code, you can ignore this email.",
    "",
    "--",
    "此邮件由 LovisMind 自动发送，请勿直接回复。",
    "This message was sent automatically by LovisMind. Please do not reply.",
  ].join("\r\n");

  const html = `<!doctype html>
<html lang="zh-Hans">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;width:100%;background-color:#f4efe4;-webkit-text-size-adjust:100%;">
<div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">验证码 10 分钟内有效，请勿分享。 / Your code expires in 10 minutes. Never share it.</div>
<table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;background-color:#f4efe4;">
<tr>
<td align="center" style="padding:28px 12px;">
<table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px;border-collapse:separate;background-color:#fffdf8;border:1px solid #e7decb;border-radius:18px;overflow:hidden;">
<tr>
<td style="padding:30px 20px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;">
<p style="margin:0;font-size:12px;line-height:1.4;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#8a6a2f;">LovisMind</p>
<p style="margin:6px 0 0;font-size:12px;line-height:1.5;color:#756a59;">个人知识库 / Personal knowledge vault</p>
<h1 style="margin:22px 0 0;font-size:23px;line-height:1.35;font-weight:700;color:#241e15;">${detail.headingZh}</h1>
<p style="margin:4px 0 0;font-size:14px;line-height:1.5;color:#756a59;">${detail.headingEn}</p>
<p style="margin:18px 0 0;font-size:15px;line-height:1.7;color:#463d31;">${detail.purposeZh}</p>
<p style="margin:4px 0 0;font-size:14px;line-height:1.65;color:#756a59;">${detail.purposeEn}</p>
</td>
</tr>
<tr>
<td style="padding:22px 20px 0;">
<table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:separate;background-color:#f6f1e6;border:1px solid #e6dcc7;border-radius:14px;">
<tr>
<td align="center" style="padding:20px 12px 18px;">
<p style="margin:0;font-size:11px;line-height:1.4;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#756a59;">你的验证码 / Your code</p>
<div style="margin-top:10px;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:36px;line-height:1.15;font-weight:700;letter-spacing:0.1em;color:#241e15;white-space:nowrap;user-select:all;-webkit-user-select:all;">${escapeHtml(code)}</div>
<p style="margin:10px 0 0;font-size:12px;line-height:1.5;color:#756a59;">10 分钟内有效 / Expires in 10 minutes</p>
</td>
</tr>
</table>
</td>
</tr>
<tr>
<td style="padding:22px 20px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;">
<p style="margin:0;font-size:14px;line-height:1.7;color:#463d31;"><strong style="color:#241e15;">输入位置 / Where to enter</strong><br>${detail.whereZh}<br><span style="color:#756a59;">${detail.whereEn}</span></p>
<p style="margin:18px 0 0;font-size:14px;line-height:1.7;color:#463d31;"><strong style="color:#241e15;">请勿分享 / Keep it private</strong><br>请勿把验证码告诉他人。LovisMind 工作人员不会向你索取验证码。<br><span style="color:#756a59;">Never share this code with anyone. LovisMind staff will never ask for it.</span></p>
<p style="margin:16px 0 0;font-size:14px;line-height:1.7;color:#463d31;">若非本人操作，请忽略此邮件。<br><span style="color:#756a59;">If you didn’t request this code, you can ignore this email.</span></p>
</td>
</tr>
<tr>
<td style="padding:24px 20px 28px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Hiragino Sans GB','Microsoft YaHei',sans-serif;">
<div style="border-top:1px solid #ece3d3;padding-top:16px;font-size:12px;line-height:1.6;color:#756a59;">此邮件由 LovisMind 自动发送，请勿直接回复。<br>This message was sent automatically by LovisMind. Please do not reply.</div>
</td>
</tr>
</table>
</td>
</tr>
</table>
</body>
</html>`.replace(/\n/g, "\r\n");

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