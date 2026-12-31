package com.queueless.campus.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.WriterException;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel;
import com.queueless.campus.model.QueueTicket;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class QrCodeService {
    private final ObjectMapper objectMapper;

    public QrCodeService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public String generateTicketQrSvg(QueueTicket ticket) {
        String payload = buildPayload(ticket);
        QRCodeWriter writer = new QRCodeWriter();
        Map<EncodeHintType, Object> hints = new EnumMap<>(EncodeHintType.class);
        hints.put(EncodeHintType.ERROR_CORRECTION, ErrorCorrectionLevel.M);
        hints.put(EncodeHintType.MARGIN, 1);

        BitMatrix matrix;
        try {
            matrix = writer.encode(payload, BarcodeFormat.QR_CODE, 0, 0, hints);
        } catch (WriterException e) {
            throw new IllegalStateException("Failed to generate QR code for ticket " + ticket.getTicketNumber(), e);
        }

        int width = matrix.getWidth();
        int height = matrix.getHeight();
        int quiet = 2;
        int viewW = width + quiet * 2;
        int viewH = height + quiet * 2;

        StringBuilder path = new StringBuilder();
        for (int y = 0; y < height; y++) {
            for (int x = 0; x < width; x++) {
                if (matrix.get(x, y)) {
                    path.append('M').append(x).append(',').append(y).append("h1v1h-1z");
                }
            }
        }

        String safeTicket = escapeXml(ticket.getTicketNumber());
        String safeService = escapeXml(ticket.getServiceName());

        return "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\""
                + (-quiet) + " " + (-quiet) + " " + viewW + " " + viewH
                + "\" shape-rendering=\"crispEdges\" role=\"img\" aria-label=\"QR code for ticket "
                + safeTicket + " at " + safeService + "\">"
                + "<rect x=\"" + (-quiet) + "\" y=\"" + (-quiet) + "\" width=\"" + viewW
                + "\" height=\"" + viewH + "\" fill=\"#FFFFFF\"/>"
                + "<path d=\"" + path + "\" fill=\"#0F172A\"/>"
                + "</svg>";
    }

    private String buildPayload(QueueTicket ticket) {
        try {
            Map<String, String> data = new LinkedHashMap<>();
            data.put("ticket", ticket.getTicketNumber());
            data.put("service", ticket.getServiceName());
            data.put("ts", ticket.getIssuedAt() != null ? ticket.getIssuedAt() : Instant.now().toString());
            return objectMapper.writeValueAsString(data);
        } catch (Exception e) {
            return ticket.getTicketNumber() + "|" + ticket.getServiceName() + "|" + Instant.now();
        }
    }

    private String escapeXml(String value) {
        if (value == null) return "";
        return value.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&apos;");
    }
}
