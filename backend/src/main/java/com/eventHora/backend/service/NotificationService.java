package com.eventHora.backend.service;

import com.eventHora.backend.Enum.MemberType;
import com.sendgrid.Method;
import com.sendgrid.Request;
import com.sendgrid.Response;
import com.sendgrid.SendGrid;
import com.sendgrid.helpers.mail.Mail;
import com.sendgrid.helpers.mail.objects.Content;
import com.sendgrid.helpers.mail.objects.Email;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

@Slf4j
@Service
public class NotificationService {

    @Value("${sendgrid.api-key}")
    private String sendGridApiKey;

    @Value("${sendgrid.from-email}")
    private String fromEmail;

    @Value("${sendgrid.from-name}")
    private String fromName;

    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("dd MMM yyyy");

    @Async
    public void sendOtp(String identifier, MemberType memberType, String memberId, String otp) {
        if (memberType == MemberType.OVERSEAS) {
            String subject = "Your EventHora Booking OTP";
            String body = buildOtpEmailHtml(memberId, otp);
            sendEmail(identifier, subject, body, "[OTP]");
        } else {
            log.info("[WHATSAPP-STUB] OTP for member {} → {}: OTP = {}", memberId, identifier, otp);
        }
    }

    @Async
    public void sendBookingConfirmation(
            String identifier,
            MemberType memberType,
            String memberId,
            String ticketReference,
            String eventTitle,
            LocalDate eventDate,
            String eventVenue,
            int quantity,
            BigDecimal totalAmount) {

        if (memberType == MemberType.OVERSEAS) {
            String subject = "Booking Confirmed — " + eventTitle;
            String body = buildConfirmationEmailHtml(
                    memberId, ticketReference, eventTitle, eventDate, eventVenue, quantity, totalAmount);
            sendEmail(identifier, subject, body, "[BOOKING-CONFIRM]");
        } else {
            log.info("[WHATSAPP-STUB] Booking confirmed for member {} → {}: ticket={}, event='{}', date={}, venue={}, qty={}, amount=₹{}",
                    memberId, identifier, ticketReference, eventTitle,
                    eventDate != null ? eventDate.format(DATE_FMT) : "TBA",
                    eventVenue, quantity, totalAmount);
        }
    }

    @Async
    public void sendPaymentLink(
            String identifier,
            MemberType memberType,
            String memberId,
            String paymentLinkUrl,
            String eventTitle,
            BigDecimal amount,
            String ticketReference) {

        if (memberType == MemberType.OVERSEAS) {
            String subject = "Complete Your Payment — " + eventTitle;
            String body = buildPaymentLinkEmailHtml(memberId, paymentLinkUrl, eventTitle, amount, ticketReference);
            sendEmail(identifier, subject, body, "[PAYMENT-LINK]");
        } else {
            log.info("[WHATSAPP-STUB] Payment link for member {} → {}: event='{}', amount=₹{}, link={}",
                    memberId, identifier, eventTitle, amount, paymentLinkUrl);
        }
    }

    private void sendEmail(String toAddress, String subject, String htmlBody, String logPrefix) {
        if (sendGridApiKey.startsWith("SG.placeholder")) {
            log.warn("{} SendGrid API key is a placeholder — email NOT sent to {}. Set SENDGRID_API_KEY env var.",
                    logPrefix, toAddress);
            return;
        }

        try {
            Email from = new Email(fromEmail, fromName);
            Email to   = new Email(toAddress);
            Content content = new Content("text/html", htmlBody);
            Mail mail = new Mail(from, subject, to, content);

            SendGrid sg = new SendGrid(sendGridApiKey);
            Request request = new Request();
            request.setMethod(Method.POST);
            request.setEndpoint("mail/send");
            request.setBody(mail.build());

            Response response = sg.api(request);

            if (response.getStatusCode() >= 200 && response.getStatusCode() < 300) {
                log.info("{} Email sent to {} — status={}", logPrefix, toAddress, response.getStatusCode());
            } else {
                log.error("{} SendGrid returned non-2xx status={} for recipient={}: {}",
                        logPrefix, response.getStatusCode(), toAddress, response.getBody());
            }
        } catch (IOException e) {
            log.error("{} Failed to send email to {}: {}", logPrefix, toAddress, e.getMessage(), e);
        }
    }

    private String buildOtpEmailHtml(String memberId, String otp) {
        return """
            <!DOCTYPE html>
            <html>
            <body style="font-family:Arial,sans-serif;background:#f4f4f4;padding:20px;">
              <div style="max-width:480px;margin:auto;background:#fff;border-radius:8px;padding:32px;">
                <h2 style="color:#1a1a2e;margin-bottom:8px;">Your EventHora OTP</h2>
                <p style="color:#555;">Hi <strong>%s</strong>,</p>
                <p style="color:#555;">Use the OTP below to complete your booking. It expires in <strong>5 minutes</strong>.</p>
                <div style="text-align:center;margin:32px 0;">
                  <span style="font-size:40px;font-weight:bold;letter-spacing:12px;color:#6c63ff;">%s</span>
                </div>
                <p style="color:#999;font-size:12px;">If you did not request this OTP, please ignore this email.</p>
              </div>
            </body>
            </html>
            """.formatted(memberId, otp);
    }

    private String buildConfirmationEmailHtml(
            String memberId, String ticketRef, String eventTitle,
            LocalDate eventDate, String venue, int qty, BigDecimal amount) {

        String formattedDate = eventDate != null ? eventDate.format(DATE_FMT) : "TBA";
        String amountStr = amount != null && amount.compareTo(BigDecimal.ZERO) > 0
                ? "₹" + amount.toPlainString()
                : "Free";

        return """
            <!DOCTYPE html>
            <html>
            <body style="font-family:Arial,sans-serif;background:#f4f4f4;padding:20px;">
              <div style="max-width:520px;margin:auto;background:#fff;border-radius:8px;padding:32px;">
                <h2 style="color:#1a1a2e;">🎉 Booking Confirmed!</h2>
                <p style="color:#555;">Hi <strong>%s</strong>, your spot is secured.</p>
                <table style="width:100%%;border-collapse:collapse;margin-top:20px;">
                  <tr><td style="padding:8px;color:#999;">Event</td><td style="padding:8px;font-weight:bold;color:#1a1a2e;">%s</td></tr>
                  <tr style="background:#f9f9f9;"><td style="padding:8px;color:#999;">Date</td><td style="padding:8px;">%s</td></tr>
                  <tr><td style="padding:8px;color:#999;">Venue</td><td style="padding:8px;">%s</td></tr>
                  <tr style="background:#f9f9f9;"><td style="padding:8px;color:#999;">Tickets</td><td style="padding:8px;">%d</td></tr>
                  <tr><td style="padding:8px;color:#999;">Amount Paid</td><td style="padding:8px;font-weight:bold;">%s</td></tr>
                  <tr style="background:#f9f9f9;"><td style="padding:8px;color:#999;">Ticket ID</td><td style="padding:8px;font-family:monospace;color:#6c63ff;">%s</td></tr>
                </table>
                <p style="color:#999;font-size:12px;margin-top:24px;">Please carry this ticket reference to the event. Show the QR code at the gate.</p>
              </div>
            </body>
            </html>
            """.formatted(memberId, eventTitle, formattedDate, venue, qty, amountStr, ticketRef);
    }

    private String buildPaymentLinkEmailHtml(
            String memberId, String paymentLinkUrl, String eventTitle,
            BigDecimal amount, String ticketRef) {

        return """
            <!DOCTYPE html>
            <html>
            <body style="font-family:Arial,sans-serif;background:#f4f4f4;padding:20px;">
              <div style="max-width:520px;margin:auto;background:#fff;border-radius:8px;padding:32px;">
                <h2 style="color:#1a1a2e;">Complete Your Payment</h2>
                <p style="color:#555;">Hi <strong>%s</strong>,</p>
                <p style="color:#555;">Your booking for <strong>%s</strong> is almost confirmed.
                   Please complete your payment of <strong>₹%s</strong> using the link below.</p>
                <div style="text-align:center;margin:28px 0;">
                  <a href="%s"
                     style="background:#6c63ff;color:#fff;padding:14px 32px;border-radius:6px;text-decoration:none;font-weight:bold;font-size:16px;">
                    Pay Now
                  </a>
                </div>
                <p style="color:#999;font-size:12px;">Ticket Reference: <strong>%s</strong><br>
                This link expires at the event registration deadline. Do not share it with others.</p>
              </div>
            </body>
            </html>
            """.formatted(memberId, eventTitle, amount.toPlainString(), paymentLinkUrl, ticketRef);
    }
}
