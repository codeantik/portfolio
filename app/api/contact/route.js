import { isValidEmail } from '@/utils/check-email';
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

// HTML email template
const generateEmailTemplate = (name, email, userMessage) => `
  <div style="font-family: Arial, sans-serif; color: #333; padding: 20px; background-color: #f4f4f4;">
    <div style="max-width: 600px; margin: auto; background-color: #fff; padding: 20px; border-radius: 8px; box-shadow: 0 2px 5px rgba(0, 0, 0, 0.1);">
      <h2 style="color: #007BFF;">New Message Received</h2>
      <p><strong>Name:</strong> ${name}</p>
      <p><strong>Email:</strong> ${email}</p>
      <p><strong>Message:</strong></p>
      <blockquote style="border-left: 4px solid #007BFF; padding-left: 10px; margin-left: 0;">
        ${userMessage}
      </blockquote>
      <p style="font-size: 12px; color: #888;">Click reply to respond to the sender.</p>
    </div>
  </div>
`;

// Helper function to send an email via Nodemailer
async function sendEmail(payload, message) {
  const { name, email, message: userMessage } = payload;
  
  const mailOptions = {
    from: { name: "Portfolio", address: process.env.EMAIL_ADDRESS },
    to: process.env.EMAIL_ADDRESS, 
    subject: `New Message From ${name}`, 
    text: message, 
    html: generateEmailTemplate(escape(name), escape(email), escape(userMessage)), 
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

    const message = `New message from ${name}\n\nEmail: ${email}\n\nMessage:\n\n${userMessage}\n\n`;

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