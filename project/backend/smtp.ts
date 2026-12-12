import { connect } from "cloudflare:sockets";

const encoder = new TextEncoder();

export class SmtpDeliveryError extends Error {
  constructor(public stage: string, public status?: number) {
    super("SMTP delivery failed");
  }
}

function base64(value: string) {
  return btoa(String.fromCharCode(...encoder.encode(value)));
}

export async function sendVerificationMail(
  sender: string,
  authorizationCode: string,
  recipient: string,
  purpose: "register" | "reset" | "bind",
  code: string,
) {
  const socket = connect({ hostname: "smtp.163.com", port: 465 }, { secureTransport: "on", allowHalfOpen: false });
  const reader = socket.readable.getReader();
  const writer = socket.writable.getWriter();
  const decoder = new TextDecoder();
  let pending = "";
  let stage = "connect";

  async function expect(...statuses: number[]) {
    let size = 0;
    for (;;) {
      const end = pending.indexOf("\r\n");
      if (end < 0) {
        const result = await reader.read();
        if (result.done) throw new Error("SMTP disconnected");
        size += result.value.length;
        if (size > 16_384) throw new Error("SMTP reply too long");
        pending += decoder.decode(result.value, { stream: true });
        continue;
      }
      const line = pending.slice(0, end);
      pending = pending.slice(end + 2);
      const match = /^(\d{3})([ -]|$)/.exec(line);
      if (!match || !statuses.includes(Number(match[1])))
        throw new SmtpDeliveryError(stage, match ? Number(match[1]) : undefined);
      if (match[2] !== "-") return;
    }
  }

  async function command(step: string, line: string, ...statuses: number[]) {
    stage = step;
    await writer.write(encoder.encode(line + "\r\n"));
    await expect(...statuses);
  }

  const label = {
    register: "注册 / Sign up",
    reset: "重置密码 / Reset password",
    bind: "绑定邮箱 / Link email",
  }[purpose];
  const payload = base64(`${label}\r\n\r\n验证码 / Verification code: ${code}\r\n\r\n10 分钟内有效。若非本人操作，请忽略此邮件。\r\nValid for 10 minutes. If you did not request this code, you can ignore this email.\r\n`);
  const message = [
    `From: LovisMind <${sender}>`,
    `To: <${recipient}>`,
    `Subject: =?UTF-8?B?${base64(`LovisMind ${label}`)}?=`,
    `Date: ${new Date().toUTCString().replace(/GMT$/, "+0000")}`,
    `Message-ID: <${crypto.randomUUID()}@163.com>`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    ...(payload.match(/.{1,76}/g) ?? []),
    ".",
  ].join("\r\n");

  const timeout = setTimeout(() => { void socket.close().catch(() => {}); }, 12_000);
  void socket.closed.catch(() => {});
  try {
    await socket.opened;
    await expect(220);
    await command("hello", "EHLO lovismind.pages.dev", 250);
    await command("authenticate", "AUTH LOGIN", 334);
    await command("authenticate", base64(sender), 334);
    await command("authenticate", base64(authorizationCode), 235);
    await command("sender", `MAIL FROM:<${sender}>`, 250);
    await command("recipient", `RCPT TO:<${recipient}>`, 250, 251);
    await command("message", "DATA", 354);
    await command("message", message, 250);
    await writer.write(encoder.encode("QUIT\r\n")).catch(() => {});
  } catch (error) {
    throw error instanceof SmtpDeliveryError ? error : new SmtpDeliveryError(stage);
  } finally {
    clearTimeout(timeout);
    reader.releaseLock();
    writer.releaseLock();
    await socket.close().catch(() => {});
  }
}
