// Libraries
import { expect } from '@playwright/test';

// Config
import { MAIL_URL } from './config';

interface MailSearch {
  messages: { ID: string }[];
}

interface MailMessage {
  Text: string;
  HTML: string;
}

const query = (to: string): string => encodeURIComponent(`to:${to}`);

// Empties the sink for one address, so the next code read cannot be an older one.
export async function clearMailbox(to: string): Promise<void> {
  const response = await fetch(`${MAIL_URL}/api/v1/search?query=${query(to)}`, {
    method: 'DELETE',
  });
  expect(response.ok).toBe(true);
}

// Waits for the verification email sent to `to` and returns its 6-digit code.
export async function readVerificationCode(to: string): Promise<string> {
  let code = '';
  await expect
    .poll(
      async () => {
        const search = (await (
          await fetch(`${MAIL_URL}/api/v1/search?query=${query(to)}`)
        ).json()) as MailSearch;
        const [latest] = search.messages;
        if (!latest) return '';
        const message = (await (
          await fetch(`${MAIL_URL}/api/v1/message/${latest.ID}`)
        ).json()) as MailMessage;
        // The email shows each digit in its own cell, so the text reads "6 1 4 7 3 5".
        code = (/\b(?:\d\s+){5}\d\b/.exec(message.Text)?.[0] ?? '').replace(/\s+/g, '');
        return code;
      },
      { message: `no verification email for ${to} reached the mail sink`, timeout: 15_000 }
    )
    .toMatch(/^\d{6}$/);
  return code;
}

// Waits for the welcome email sent to `to` and returns the path and query of its activation link.
export async function readActivationLink(to: string): Promise<string> {
  let link = '';
  await expect
    .poll(
      async () => {
        const search = (await (
          await fetch(`${MAIL_URL}/api/v1/search?query=${query(to)}`)
        ).json()) as MailSearch;
        const [latest] = search.messages;
        if (!latest) return '';
        const message = (await (
          await fetch(`${MAIL_URL}/api/v1/message/${latest.ID}`)
        ).json()) as MailMessage;
        link = /\/activate\?token=[A-Za-z0-9_-]+/.exec(message.HTML)?.[0] ?? '';
        return link;
      },
      { message: `no activation email for ${to} reached the mail sink`, timeout: 15_000 }
    )
    .toMatch(/^\/activate\?token=/);
  return link;
}
