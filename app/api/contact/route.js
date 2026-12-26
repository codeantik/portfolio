import { isValidEmail } from '@/utils/check-email';
import { SITE } from '@/utils/site';
import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import tls from 'node:tls';

// Create and configure Nodemailer transporter
const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  auth: {
    user: process.env.EMAIL_ADDRESS,
    pass: process.env.GMAIL_PASSKEY,
  },
  // Nodemailer dials an IP address, which Cloudflare cannot match to Gmail's certificate, so connect by name.
  getSocket({ host, port }, done) {
    const socket = tls.connect({ host, port, servername: host });
    socket.setTimeout(10000, () => socket.destroy(new Error('Gmail did not answer.')));
    socket.once('error', done);
    socket.once('secureConnect', () => {
      socket.off('error', done);
      socket.setTimeout(0);
      done(null, { connection: socket, secured: true });
    });
  },
});


// What visitors type goes into an HTML email, so it must not be read as HTML.
const escape = (text) => text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const { host } = new URL(SITE);

// The site's colours as plain values in tables, because email programs ignore stylesheets, CSS variables and web fonts.
const label = 'padding: 14px 20px 14px 0; border-top: 1px solid #d5cbdd; color: #b8102c; font-size: 16px; vertical-align: top;';
const value = 'padding: 14px 0; border-top: 1px solid #d5cbdd; font-size: 16px; font-weight: bold; word-break: break-word;';

const generateEmailTemplate = (name, email, userMessage) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>New message from ${escape(name)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #e4deea;">
  <div style="display: none; max-height: 0; overflow: hidden;">${escape(userMessage)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #e4deea;">
    <tr><td align="center" style="padding: 32px 12px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #ffffff; color: #150c18; font-family: Georgia, 'Times New Roman', serif; text-align: left;">
        <tr><td style="padding: 18px 32px; background-color: #150c18; color: #e4deea; font-size: 22px; font-weight: bold;">codeantik</td></tr>
        <tr><td style="padding: 32px;">
          <h1 style="margin: 0 0 24px; font-size: 30px; line-height: 1.2; word-break: break-word;">${escape(name)} sent you a letter</h1>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
            <tr><td width="80" style="${label}">Name</td><td style="${value}">${escape(name)}</td></tr>
            <tr><td width="80" style="${label}">Email</td><td style="${value}"><a href="mailto:${encodeURIComponent(email)}" style="color: #150c18;">${escape(email)}</a></td></tr>
            <tr><td colspan="2" style="${label} padding-bottom: 0;">Message</td></tr>
            <tr><td colspan="2" style="padding: 8px 0 28px; font-size: 18px; line-height: 1.6; word-break: break-word;">${escape(userMessage).replace(/\n/g, '<br>')}</td></tr>
          </table>
          <a href="mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(`Re: your message on ${host}`)}" style="display: inline-block; padding: 14px 24px; background-color: #b8102c; color: #ffffff; font-size: 16px; font-weight: bold; text-decoration: none;">Write back</a>
        </td></tr>
        <tr><td style="padding: 18px 32px; border-top: 1px solid #d5cbdd; color: #5c5162; font-size: 14px; line-height: 1.5;">Sent with the contact form on ${host}. Replying to this email also reaches ${escape(name)}.</td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

// Helper function to send an email via Nodemailer
async function sendEmail(payload, message) {
  const { name, email, message: userMessage } = payload;
  
  const mailOptions = {
    from: { name: "Portfolio", address: process.env.EMAIL_ADDRESS },
    to: process.env.EMAIL_ADDRESS, 
    subject: `New message from ${name} via ${host}`, 
    text: message, 
    html: generateEmailTemplate(name, email, userMessage), 
    replyTo: email, 
  };
  
  try {
    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error('Error while sending email:', error.message);
    return false;
  }
};

export async function POST(request) {
  try {
    const payload = await request.json();
    const { name, email, message: userMessage } = payload;
    const fits = (text, max) => typeof text === 'string' && text.trim() && text.length <= max;
    if (!fits(name, 100) || !fits(email, 100) || !fits(userMessage, 500) || !isValidEmail(email)) {
      return NextResponse.json({ success: false, message: 'Name, a valid email and a message are needed.' }, { status: 400 });
    }

    const message = `${name} sent you a letter\n\nName: ${name}\nEmail: ${email}\n\nMessage:\n${userMessage}\n\n--\nSent with the contact form on ${host}. Reply to this email to answer ${name}.\n`;

    // Send email
    const emailSuccess = await sendEmail(payload, message);

    if (emailSuccess) {
      return NextResponse.json({
        success: true,
        message: 'Message and email sent successfully!',
      }, { status: 200 });
    }

    return NextResponse.json({
      success: false,
      message: 'Failed to send message or email.',
    }, { status: 500 });
  } catch (error) {
    console.error('API Error:', error.message);
    return NextResponse.json({
      success: false,
      message: 'Server error occurred.',
    }, { status: 500 });
  }
};