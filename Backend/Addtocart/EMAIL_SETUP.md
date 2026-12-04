# GreenBee order confirmation email setup (Resend)

The backend sends the order confirmation email through the Resend HTTPS API and attaches the existing generated PDF invoice.

## Render environment variables

Set these on the backend Render service:

```env
RESEND_API_KEY=re_your_resend_api_key
EMAIL_FROM=GreenBee <orders@your-verified-domain.com>
```

Use an address on the domain that is verified in your Resend account. Do not use the old SMTP variables (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_SECURE`, or `MAIL_FROM`).

## Dependencies and runtime

- Keep `pdfkit` installed; it is used to generate the PDF invoice.
- This implementation uses Node.js built-in `fetch` and does not require Nodemailer or an SMTP connection.
- Use Node.js 18 or newer (Render's current Node runtimes satisfy this).

If `nodemailer` was only used by the previous email implementation and is not used elsewhere, it can be removed from dependencies later. It is not necessary to remove it for this change.

## Deploy

Commit and push the updated `emailService.js` and this setup file, then redeploy the backend on Render.

## Test

1. Confirm the domain status is **Verified** in Resend.
2. Confirm `RESEND_API_KEY` and `EMAIL_FROM` are present in Render.
3. Place a COD test order using an email address you can access.
4. Confirm the order confirmation email arrives with `GreenBee_Invoice_GB<orderId>.pdf` attached.
5. Complete a Razorpay test payment and confirm the email is sent only after backend payment verification.

The existing order route call sites are unchanged:
- COD: email is attempted after order creation.
- Razorpay: email is attempted after successful payment verification.

Email failures are logged and do not cancel an already-created order or verified payment.
