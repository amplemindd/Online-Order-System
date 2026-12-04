# GreenBee order confirmation email setup

The backend now sends a confirmation email with a generated PDF invoice:
- COD: after the order is committed to MySQL (payment remains Pending).
- Razorpay: only after the payment signature is verified and the payment/order update is committed.

## 1. Install dependencies

Run this in the backend folder that contains `server.mjs`:

```bash
npm install nodemailer pdfkit
```

Commit the updated `package.json` and `package-lock.json` if they are tracked by your project.

## 2. Add environment variables to Render

Add these variables to the backend Render service:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your-sender-email@gmail.com
SMTP_PASS=your-16-character-google-app-password
MAIL_FROM=GreenBee <your-sender-email@gmail.com>
```

For a company-domain mailbox, use the SMTP host, port, security mode, username and password provided by that email host instead. Do not use a normal Gmail password. For Gmail, enable 2-Step Verification and create an App Password. Keep the app password private and only in Render environment variables.

`MAIL_FROM` should be an address that the SMTP account is authorized to send as.

## 3. Deploy

Commit and push:
- `orderRoutes.js`
- `emailService.js`
- `EMAIL_SETUP.md`
- updated `package.json` and `package-lock.json`

Then deploy the backend.

## 4. Test

1. Place a COD order using a real test customer email. The email should show payment status Pending.
2. Complete a Razorpay test payment. The email should be sent only after backend verification succeeds.
3. Check the recipient inbox and Spam folder for `GreenBee order confirmation – GB<orderId>` and the attached PDF.

## Notes

- Email sending is deliberately non-blocking for order correctness: an SMTP failure is logged but does not cancel an already-placed order or verified payment.
- Customer email comes from the validated checkout `customer.email` stored in MySQL.
- This code does not send an email when a Razorpay order is merely created or when payment verification fails.
- The existing order and pricing tables are used; no database migration is required for this feature.
- This creates an order invoice/receipt from the pricing snapshot. Add company GSTIN/legal invoice details if you need a statutory GST tax invoice.
