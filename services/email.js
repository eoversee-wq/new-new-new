var nodemailer = require('nodemailer');
var transporter = nodemailer.createTransport({ service: 'gmail', auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD } });

async function sendReport(to, subject, reportHtml) {
  return transporter.sendMail({
    from: '"LedgrAI" <' + process.env.GMAIL_USER + '>', to: to, subject: subject,
    html: '<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px"><div style="text-align:center;padding:20px 0;border-bottom:3px solid #6C5CE7"><h1 style="color:#6C5CE7;margin:0">LedgrAI</h1><p style="color:#888;margin:5px 0 0">AI-Powered Bookkeeping</p></div><div style="padding:20px 0">' + reportHtml + '</div><div style="text-align:center;padding:20px 0;border-top:1px solid #eee;color:#888;font-size:12px">Powered by LedgrAI</div></div>'
  });
}

async function sendWelcome(to, name) {
  return transporter.sendMail({
    from: '"LedgrAI" <' + process.env.GMAIL_USER + '>', to: to, subject: 'Welcome to LedgrAI!',
    html: '<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px"><div style="text-align:center;padding:20px 0;border-bottom:3px solid #6C5CE7"><h1 style="color:#6C5CE7;margin:0">Welcome to LedgrAI</h1></div><div style="padding:20px 0"><h2>Hey ' + name + '!</h2><p>Your AI bookkeeper is ready. Upload transactions, generate reports, create invoices — all powered by AI.</p></div></div>'
  });
}

module.exports = { sendReport, sendWelcome };
