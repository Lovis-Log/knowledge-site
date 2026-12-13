import assert from "node:assert/strict";
import { test } from "node:test";
import {
  base64Lines,
  buildVerificationMessage,
  dotStuff,
  encodeSubject,
  formatMailDate,
  renderVerificationMail,
  verificationPurposes,
  type VerificationPurpose,
} from "../verification-mail";

const headings: Record<VerificationPurpose, { zh: string; en: string }> = {
  register: { zh: "注册验证码", en: "Sign-up verification code" },
  reset: { zh: "密码重置验证码", en: "Password reset code" },
  bind: { zh: "绑定邮箱验证码", en: "Email linking code" },
};

const destinations: Record<VerificationPurpose, [string, string]> = {
  register: ["注册页", "sign-up page"],
  reset: ["找回密码", "password reset page"],
  bind: ["账号设置", "account settings"],
};

function build(purpose: VerificationPurpose, code = "000123") {
  return buildVerificationMessage({
    from: "sender@163.com",
    to: "reader@example.com",
    purpose,
    code,
    date: new Date("2030-01-02T03:04:05Z"),
    boundary: "lovismind-test-boundary",
    messageId: "test-id@163.com",
  });
}

function topHeaders(message: string) {
  const end = message.indexOf("\r\n\r\n");
  assert.ok(end > 0, "message has a header block");
  return message.slice(0, end).split("\r\n");
}

function decodeWords(value: string) {
  return value.split("\r\n ").map(word => {
    const match = /^=\?UTF-8\?B\?([A-Za-z0-9+/=]+)\?=$/.exec(word);
    assert.ok(match, `unexpected encoded word: ${word}`);
    return new TextDecoder().decode(Buffer.from(match[1], "base64"));
  }).join("");
}

function subjectOf(message: string) {
  const headers = topHeaders(message);
  const start = headers.findIndex(line => line.startsWith("Subject: "));
  assert.ok(start >= 0, "subject header exists");
  let value = headers[start].slice("Subject: ".length);
  let end = start + 1;
  while (end < headers.length && headers[end].startsWith(" ")) value += `\r\n${headers[end++]}`;
  return { value, lines: headers.slice(start, end) };
}

function partsOf(message: string) {
  const boundary = /boundary="([^"]+)"/.exec(topHeaders(message).join("\r\n"))?.[1];
  assert.ok(boundary, "message declares a MIME boundary");
  const body = message.slice(message.indexOf("\r\n\r\n") + 4);
  const closing = `\r\n--${boundary}--`;
  assert.ok(body.endsWith(closing), "message ends with the closing boundary");
  const chunks = body.slice(0, -closing.length).split(`--${boundary}\r\n`);
  assert.equal(chunks[0], "");
  return chunks.slice(1).map(chunk => {
    const part = chunk.replace(/\r\n$/, "");
    const split = part.indexOf("\r\n\r\n");
    assert.ok(split > 0, "part has headers and a body");
    return {
      headers: part.slice(0, split).split("\r\n"),
      lines: part.slice(split + 4).replace(/\r\n$/, "").split("\r\n"),
      body: part.slice(split + 4).replace(/\r\n$/, ""),
    };
  });
}

function decodeBody(lines: string[]) {
  for (const line of lines) {
    assert.ok(line.length <= 76, `base64 line longer than 76 columns: ${line.length}`);
    assert.match(line, /^[A-Za-z0-9+/=]+$/, "body line is base64");
  }
  return new TextDecoder().decode(Buffer.from(lines.join(""), "base64"));
}

test("renders every purpose as a bilingual multipart message", () => {
  for (const purpose of verificationPurposes) {
    const message = build(purpose);
    assert.ok(!/[^\r]\n/.test(message), "wire message uses CRLF, not bare LF");
    assert.ok(!/\r(?!\n)/.test(message), "wire message uses CRLF, not bare CR");
    assert.ok(message.split("\r\n").every(line => line.length <= 998));

    const headers = topHeaders(message);
    assert.ok(headers.includes("From: LovisMind <sender@163.com>"));
    assert.ok(headers.includes("To: <reader@example.com>"));
    assert.ok(headers.includes("Date: Wed, 02 Jan 2030 03:04:05 +0000"));
    assert.ok(headers.includes("Message-ID: <test-id@163.com>"));
    assert.ok(headers.includes("MIME-Version: 1.0"));
    assert.ok(headers.includes('Content-Type: multipart/alternative; boundary="lovismind-test-boundary"'));

    const subject = subjectOf(message);
    assert.ok(subject.lines.every(line => line.length <= 78), "subject lines fit 78 columns");
    assert.ok(subject.lines.every(line => /^[\x20-\x7E]+$/.test(line)), "subject uses ASCII encoded words");
    assert.equal(decodeWords(subject.value), `LovisMind ${headings[purpose].zh} / ${headings[purpose].en}`);

    const parts = partsOf(message);
    assert.equal(parts.length, 2);
    assert.deepEqual(parts[0].headers,
      ['Content-Type: text/plain; charset="UTF-8"', "Content-Transfer-Encoding: base64"]);
    assert.deepEqual(parts[1].headers,
      ['Content-Type: text/html; charset="UTF-8"', "Content-Transfer-Encoding: base64"]);

    const text = decodeBody(parts[0].lines);
    const html = decodeBody(parts[1].lines);
    const rendered = renderVerificationMail(purpose, "000123");
    assert.equal(text, rendered.text);
    assert.equal(html, rendered.html);
    assert.equal(rendered.subject, `LovisMind ${headings[purpose].zh} / ${headings[purpose].en}`);

    for (const body of [text, html]) {
      assert.ok(body.includes(headings[purpose].zh));
      assert.ok(body.includes(headings[purpose].en));
      assert.ok(body.includes(destinations[purpose][0]));
      assert.ok(body.includes(destinations[purpose][1]));
      assert.ok(body.includes("10 分钟"));
      assert.ok(body.includes("10 minutes"));
      assert.ok(body.includes("请勿"));
      assert.ok(body.includes("Never share"));
      assert.ok(body.includes("忽略"));
      assert.ok(body.includes("ignore"));
    }

    assert.ok(!html.includes("<style"));
    assert.ok(html.includes('style="'));
    assert.ok(html.includes('<meta charset="utf-8">'));
    assert.ok(html.includes('<meta name="viewport" content="width=device-width, initial-scale=1">'));
    assert.ok(html.includes('<html lang="zh-Hans">'));
    assert.ok(html.includes("max-width:560px"));
  }
});

test("preserves leading zeros and shows the code once, alone and large", () => {
  const { text, html } = renderVerificationMail("register", "000123");
  assert.equal(text.split("000123").length - 1, 1);
  assert.deepEqual(text.split("\r\n").filter(line => line === "000123"), ["000123"]);
  assert.equal(html.split("000123").length - 1, 1);

  const element = /<div style="([^"]*)">000123<\/div>/.exec(html);
  assert.ok(element, "code has its own block element");
  assert.match(element[1], /font-size:36px/);
  assert.match(element[1], /font-weight:700/);
  assert.match(element[1], /user-select:all/);
  assert.match(element[1], /-webkit-user-select:all/);

  for (const purpose of verificationPurposes) {
    const parts = partsOf(build(purpose));
    assert.equal(decodeBody(parts[0].lines).split("000123").length - 1, 1);
    assert.equal(decodeBody(parts[1].lines).split("000123").length - 1, 1);
  }
});

test("encodes and folds the subject as independently valid UTF-8 words", () => {
  const subject = "LovisMind 密码重置验证码 / Password reset code";
  const encoded = encodeSubject(subject);
  assert.ok(!/[^\x20-\x7E]/.test(encoded.replace(/\r\n /g, "")));
  const words = encoded.split("\r\n ");
  assert.ok(words.length > 1);
  for (const word of words) assert.match(word, /^=\?UTF-8\?B\?[A-Za-z0-9+/=]+\?=$/);
  assert.equal(decodeWords(encoded), subject);
});

test("wraps base64 at 76 columns without dropping content", () => {
  const value = "LovisMind 中文 / English ".repeat(80);
  const lines = base64Lines(value);
  assert.ok(lines.length > 1);
  for (const line of lines.slice(0, -1)) assert.equal(line.length, 76);
  assert.ok(lines.at(-1)!.length > 0 && lines.at(-1)!.length <= 76);
  assert.equal(new TextDecoder().decode(Buffer.from(lines.join(""), "base64")), value);

  for (const part of partsOf(build("reset"))) decodeBody(part.lines);
});

test("formats dates, dot-stuffs data, and rejects unsafe input", () => {
  assert.equal(formatMailDate(new Date("2030-01-02T03:04:05Z")), "Wed, 02 Jan 2030 03:04:05 +0000");
  assert.equal(dotStuff(".leading\r\nnormal"), "..leading\r\nnormal");
  assert.throws(() => renderVerificationMail("register", "00123"), /six digits/);
  assert.throws(() => renderVerificationMail("register", "00012\n"), /six digits/);
  assert.throws(() => buildVerificationMessage({
    from: "sender@163.com",
    to: "reader@example.com\r\nBcc: other@example.com",
    purpose: "register",
    code: "000123",
    date: new Date("2030-01-02T03:04:05Z"),
    boundary: "lovismind-test-boundary",
    messageId: "test-id@163.com",
  }), /Invalid To header value/);
});