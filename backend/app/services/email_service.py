import logging
from abc import ABC, abstractmethod
from typing import List, Optional
import httpx
from app.core.config import settings

logger = logging.getLogger("email_service")

class BaseEmailProvider(ABC):
    @abstractmethod
    async def send_email(self, to_emails: List[str], subject: str, html_content: str, text_content: Optional[str] = None) -> bool:
        pass

class ConsoleEmailProvider(BaseEmailProvider):
    """Prints beautiful formatted email to console logs for local dev and demo."""
    async def send_email(self, to_emails: List[str], subject: str, html_content: str, text_content: Optional[str] = None) -> bool:
        recipients = ", ".join(to_emails)
        border = "=" * 60
        logger.info(f"\n{border}\n[EMAIL SENT via ConsoleProvider]\nTo: {recipients}\nSubject: {subject}\nFrom: {settings.EMAILS_FROM_NAME} <{settings.EMAILS_FROM_EMAIL}>\n\n{text_content or html_content}\n{border}")
        return True

class MockEmailProvider(BaseEmailProvider):
    """Stores sent emails in-memory for testing assertions."""
    def __init__(self):
        self.sent_emails: List[dict] = []

    async def send_email(self, to_emails: List[str], subject: str, html_content: str, text_content: Optional[str] = None) -> bool:
        self.sent_emails.append({
            "to": to_emails,
            "subject": subject,
            "html": html_content,
            "text": text_content
        })
        return True

class ResendEmailProvider(BaseEmailProvider):
    """Sends email via Resend API."""
    async def send_email(self, to_emails: List[str], subject: str, html_content: str, text_content: Optional[str] = None) -> bool:
        if not settings.RESEND_API_KEY:
            logger.warning("RESEND_API_KEY not configured. Falling back to console.")
            return await ConsoleEmailProvider().send_email(to_emails, subject, html_content, text_content)

        url = "https://api.resend.com/emails"
        headers = {
            "Authorization": f"Bearer {settings.RESEND_API_KEY}",
            "Content-Type": "application/json"
        }
        payload = {
            "from": f"{settings.EMAILS_FROM_NAME} <{settings.EMAILS_FROM_EMAIL}>",
            "to": to_emails,
            "subject": subject,
            "html": html_content,
            "text": text_content
        }
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                resp = await client.post(url, json=payload, headers=headers)
                if resp.status_code in (200, 201):
                    logger.info(f"Email successfully dispatched via Resend to {to_emails}")
                    return True
                else:
                    logger.error(f"Resend email failed: {resp.status_code} - {resp.text}")
                    return False
        except Exception as e:
            logger.error(f"Error sending email via Resend: {e}")
            return False

class SMTPEmailProvider(BaseEmailProvider):
    """Sends email via async SMTP (e.g. Gmail App Password, Sendgrid SMTP)."""
    async def send_email(self, to_emails: List[str], subject: str, html_content: str, text_content: Optional[str] = None) -> bool:
        if not settings.SMTP_HOST or not settings.SMTP_USER:
            logger.warning("SMTP not configured. Falling back to console.")
            return await ConsoleEmailProvider().send_email(to_emails, subject, html_content, text_content)

        try:
            import aiosmtplib
            from email.mime.multipart import MIMEMultipart
            from email.mime.text import MIMEText

            message = MIMEMultipart("alternative")
            message["Subject"] = subject
            message["From"] = f"{settings.EMAILS_FROM_NAME} <{settings.EMAILS_FROM_EMAIL}>"
            message["To"] = ", ".join(to_emails)

            if text_content:
                message.attach(MIMEText(text_content, "plain"))
            message.attach(MIMEText(html_content, "html"))

            await aiosmtplib.send(
                message,
                hostname=settings.SMTP_HOST,
                port=settings.SMTP_PORT,
                username=settings.SMTP_USER,
                password=settings.SMTP_PASSWORD,
                use_tls=settings.SMTP_TLS,
            )
            logger.info(f"Email sent via SMTP to {to_emails}")
            return True
        except Exception as e:
            logger.error(f"SMTP error: {e}")
            return False

class EmailService:
    def __init__(self):
        provider_type = settings.EMAIL_PROVIDER.lower()
        if provider_type == "resend":
            self.provider = ResendEmailProvider()
        elif provider_type == "smtp":
            self.provider = SMTPEmailProvider()
        elif provider_type == "mock":
            self.provider = MockEmailProvider()
        else:
            self.provider = ConsoleEmailProvider()

    def set_provider(self, provider: BaseEmailProvider):
        self.provider = provider

    async def send_status_update_notification(
        self,
        resident_email: str,
        resident_name: str,
        complaint_title: str,
        from_status: Optional[str],
        to_status: str,
        note: Optional[str] = None
    ) -> bool:
        """Sends asynchronous email notification when complaint status changes."""
        subject = f"[Update] Complaint Status: '{complaint_title}' is now {to_status}"
        
        note_section_html = f"<div style='background: #f1f5f9; padding: 12px; border-left: 4px solid #3b82f6; margin: 16px 0;'><p style='margin: 0; font-weight: bold;'>Admin Note:</p><p style='margin: 4px 0 0 0;'>{note}</p></div>" if note else ""
        note_section_text = f"\nAdmin Note: {note}" if note else ""

        html_content = f"""
        <html>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
                <div style="background-color: #0f172a; color: white; padding: 16px 20px;">
                    <h2 style="margin: 0; font-size: 20px;">Society Maintenance Update</h2>
                </div>
                <div style="padding: 24px;">
                    <p>Hello <strong>{resident_name}</strong>,</p>
                    <p>There is an update on your maintenance complaint:</p>
                    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 16px; margin: 16px 0;">
                        <p style="margin: 0 0 8px 0;"><strong>Complaint:</strong> {complaint_title}</p>
                        <p style="margin: 0 0 8px 0;"><strong>Previous Status:</strong> {from_status or 'New'}</p>
                        <p style="margin: 0;"><strong>New Status:</strong> <span style="display: inline-block; padding: 4px 8px; border-radius: 4px; background: {'#dcfce7; color: #166534' if to_status == 'Resolved' else '#fef3c7; color: #92400e' if to_status == 'In Progress' else '#e0f2fe; color: #075985'}; font-weight: bold;">{to_status}</span></p>
                    </div>
                    {note_section_html}
                    <p>You can track the complete status history in your resident portal.</p>
                    <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
                    <p style="font-size: 12px; color: #64748b; margin: 0;">This is an automated notification from your Society Maintenance Portal.</p>
                </div>
            </div>
        </body>
        </html>
        """

        text_content = f"""
Hello {resident_name},

Your maintenance complaint '{complaint_title}' has been updated.
Previous Status: {from_status or 'New'}
New Status: {to_status}
{note_section_text}

You can view the full timeline in your portal.
        """.strip()

        return await self.provider.send_email([resident_email], subject, html_content, text_content)

    async def send_important_notice_notification(
        self,
        resident_emails: List[str],
        notice_title: str,
        notice_body: str
    ) -> bool:
        """Sends asynchronous email broadcast to residents when an important notice is posted."""
        if not resident_emails:
            return True

        subject = f"[IMPORTANT NOTICE] {notice_title}"

        html_content = f"""
        <html>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #1e293b; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="border: 1px solid #fca5a5; border-radius: 8px; overflow: hidden;">
                <div style="background-color: #dc2626; color: white; padding: 16px 20px;">
                    <h2 style="margin: 0; font-size: 20px;">🚨 Important Society Announcement</h2>
                </div>
                <div style="padding: 24px;">
                    <h3 style="margin-top: 0; color: #0f172a;">{notice_title}</h3>
                    <div style="background: #fff1f2; border-left: 4px solid #e11d48; padding: 16px; border-radius: 4px; margin: 16px 0; white-space: pre-wrap;">
                        {notice_body}
                    </div>
                    <p>Please check the Society Notice Board for further details or updates.</p>
                    <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
                    <p style="font-size: 12px; color: #64748b; margin: 0;">This is an automated priority announcement from your Society Management Committee.</p>
                </div>
            </div>
        </body>
        </html>
        """

        text_content = f"""
[IMPORTANT SOCIETY NOTICE]
Title: {notice_title}

{notice_body}

Please check your society portal notice board for more details.
        """.strip()

        return await self.provider.send_email(resident_emails, subject, html_content, text_content)

email_service = EmailService()
