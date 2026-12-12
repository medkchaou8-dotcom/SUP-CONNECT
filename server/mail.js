import nodemailer from 'nodemailer'
import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const defaultMailbox = fileURLToPath(
  new URL('../server/data/mailbox/', import.meta.url),
)

export function createMailer(env = process.env) {
  const external = Boolean(env.SMTP_HOST)
  const port = Number(env.SMTP_PORT || 587)
  const secure =
    env.SMTP_SECURE === '1' || (env.SMTP_SECURE === undefined && port === 465)
  const localSmtp = ['127.0.0.1', 'localhost', '::1'].includes(env.SMTP_HOST)
  if (external && !env.MAIL_FROM)
    throw new Error(
      'Set MAIL_FROM to an authorized sender address for your SMTP service.',
    )
  if (Boolean(env.SMTP_USER) !== Boolean(env.SMTP_PASS))
    throw new Error('Set both SMTP_USER and SMTP_PASS for authenticated email.')
  const transport = nodemailer.createTransport(
    external
      ? {
          host: env.SMTP_HOST,
          port,
          secure,
          requireTLS: !secure && !localSmtp,
          auth: env.SMTP_USER
            ? { user: env.SMTP_USER, pass: env.SMTP_PASS }
            : undefined,
          connectionTimeout: 10000,
          greetingTimeout: 10000,
          socketTimeout: 15000,
        }
      : { streamTransport: true, buffer: true, newline: 'windows' },
  )
  const mailbox = resolve(env.MAILBOX_DIR || defaultMailbox)
  const mode = external ? 'smtp' : 'local'
  return {
    mode,
    async sendVerification(to, link) {
      const safeLink = link
        .replaceAll('&', '&amp;')
        .replaceAll('"', '&quot;')
        .replaceAll('<', '&lt;')
      const info = await transport.sendMail({
        from: env.MAIL_FROM || 'SUP’CONNECT <campus@supconnect.test>',
        to: { name: '', address: to },
        subject: 'Verify your SUP’CONNECT email',
        text:
          'Welcome to SUP’CONNECT.\n\nOpen this link and select Verify email to confirm your address:\n\n' +
          link +
          '\n\nThe link expires in 30 minutes. If you did not create an account, you can ignore this message.',
        html: `
          <p>Welcome to SUP’CONNECT.</p>
          <p>Open this link and select <strong>Verify email</strong> to confirm your address.</p>
          <p><a href="${safeLink}">Open email verification</a></p>
          <p>The link expires in 30 minutes. If you did not create an account, you can ignore this message.</p>
        `,
        disableFileAccess: true,
        disableUrlAccess: true,
      })
      if (external) {
        if (!info.accepted?.length)
          throw new Error('SMTP did not accept the message.')
      } else {
        await mkdir(mailbox, { recursive: true, mode: 0o700 })
        await writeFile(
          join(mailbox, Date.now() + '-' + randomUUID() + '.eml'),
          info.message,
          { flag: 'wx', mode: 0o600 },
        )
      }
    },
  }
}
