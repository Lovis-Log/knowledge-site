import { connect } from "cloudflare:sockets";
import { buildVerificationMessage, type VerificationPurpose } from "./verification-mail";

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
  purpose: VerificationPurpose,
  code: string,
) {
  const message = buildVerificationMessage({
    from: sender,
    to: recipient,
    purpose,
    code,
    date: new Date(),
    boundary: `lovismind-${crypto.randomUUID()}`,
    messageId: `${crypto.randomUUID()}@${sender.slice(sender.indexOf("@") + 1)}`,
  });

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
    await command("message", `${message}\r\n.`, 250);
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
