package com.portifolio.service;

import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Font;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.portifolio.model.CultServiceReport;
import com.portifolio.model.CultTitheLine;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

@Service
public class CultReportPdfService {

    private static final DateTimeFormatter DATE_BR = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter DT_BR = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    private static final Font TITLE = new Font(Font.HELVETICA, 16, Font.BOLD);
    private static final Font H2 = new Font(Font.HELVETICA, 12, Font.BOLD);
    private static final Font BODY = new Font(Font.HELVETICA, 10, Font.NORMAL);
    private static final Font SMALL = new Font(Font.HELVETICA, 9, Font.NORMAL, Color.GRAY);

    private static String nz(String s) {
        if (s == null || s.isBlank()) {
            return "—";
        }
        return s;
    }

    private static String nzInt(Integer n) {
        return n == null ? "—" : n.toString();
    }

    private static String money(BigDecimal v) {
        if (v == null) {
            return "—";
        }
        return NumberFormat.getCurrencyInstance(new Locale("pt", "BR")).format(v);
    }

    public byte[] build(CultServiceReport r) {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        Document doc = new Document();
        try {
            PdfWriter.getInstance(doc, baos);
            doc.open();
            doc.add(new Paragraph("Relatório do culto", TITLE));
            doc.add(new Paragraph(" ", BODY));

            doc.add(new Paragraph("Identificação", H2));
            doc.add(line("Data do culto", r.getCultDate() == null ? "—" : r.getCultDate().format(DATE_BR)));
            doc.add(line("Registro criado em", r.getCreatedAt() == null ? "—" : r.getCreatedAt().format(DT_BR)));
            doc.add(line("Preenchido por (nome)", nz(r.getFilledByName())));
            doc.add(line("Preenchido por (e-mail)", nz(r.getFilledByEmail())));
            doc.add(new Paragraph(" ", BODY));

            doc.add(new Paragraph("Culto", H2));
            doc.add(line("Pastores presentes", nz(r.getPastorsPresent())));
            doc.add(line("Pregador", nz(r.getPreacher())));
            doc.add(line("Adultos", nzInt(r.getAdults())));
            doc.add(line("Crianças", nzInt(r.getChildren())));
            doc.add(line("Visitantes", nzInt(r.getVisitors())));
            doc.add(line("Total (presença)", nzInt(r.getTotalAttendees())));
            doc.add(line("Batismo com Espírito Santo", nzInt(r.getSpiritBaptisms())));
            doc.add(line("Conversões", nzInt(r.getConversions())));
            doc.add(line("Crianças apresentadas", nzInt(r.getChildrenPresented())));
            doc.add(line("Batismo nas águas", nzInt(r.getWaterBaptisms())));
            doc.add(new Paragraph("Diáconos (quem serviu neste culto)", H2));
            doc.add(new Paragraph(nz(r.getDeaconsPresent()), BODY));
            doc.add(new Paragraph(" ", BODY));

            doc.add(new Paragraph("Tesouraria — ofertas", H2));
            doc.add(line("Dinheiro", money(r.getOfferingCash())));
            doc.add(line("Pix", money(r.getOfferingPix())));
            doc.add(line("Cartão", money(r.getOfferingCard())));
            doc.add(line("Total informado", money(r.getOfferingTotal())));
            doc.add(
                    line(
                            "Total conferido",
                            Boolean.TRUE.equals(r.getOfferingTotalConfirmed()) ? "Sim" : "Não"));
            doc.add(
                    line(
                            "Lançamento tesouraria",
                            r.getTreasuryUpdatedAt() == null ? "—" : r.getTreasuryUpdatedAt().format(DT_BR)));
            doc.add(line("Tesouraria (e-mail)", nz(r.getTreasuryFilledByEmail())));
            doc.add(new Paragraph(" ", BODY));

            doc.add(new Paragraph("Dízimos (por linha)", H2));
            if (r.getTithes() == null || r.getTithes().isEmpty()) {
                doc.add(new Paragraph("Nenhuma linha de dízimo registrada.", BODY));
            } else {
                List<CultTitheLine> lines = new ArrayList<>(r.getTithes());
                lines.sort(Comparator.comparing(CultTitheLine::getId, Comparator.nullsFirst(Long::compareTo)));
                PdfPTable table = new PdfPTable(3);
                table.setWidthPercentage(100);
                table.setWidths(new float[] { 3f, 2f, 2f });
                addHeader(table, "Nome");
                addHeader(table, "Valor");
                addHeader(table, "Forma");
                for (CultTitheLine t : lines) {
                    addCell(table, nz(t.getPersonName()));
                    addCell(table, money(t.getAmount()));
                    addCell(table, t.isPaymentCash() ? "Dinheiro" : "Pix");
                }
                doc.add(table);
            }

            doc.add(new Paragraph(" ", SMALL));
            doc.add(
                    new Phrase(
                            "Documento gerado pelo sistema — não inclui doações de cestas, cobertores nem consolidado administrativo.",
                            SMALL));
            doc.close();
        } catch (DocumentException e) {
            throw new IllegalStateException("Falha ao montar PDF do relatório.", e);
        }
        return baos.toByteArray();
    }

    private static Paragraph line(String label, String value) {
        return new Paragraph(label + ": " + value, BODY);
    }

    private static void addHeader(PdfPTable table, String text) {
        PdfPCell c = new PdfPCell(new Phrase(text, H2));
        c.setPadding(4);
        table.addCell(c);
    }

    private static void addCell(PdfPTable table, String text) {
        PdfPCell c = new PdfPCell(new Phrase(text, BODY));
        c.setPadding(4);
        table.addCell(c);
    }
}
