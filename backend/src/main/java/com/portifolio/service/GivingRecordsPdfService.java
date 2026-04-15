package com.portifolio.service;

import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Font;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.portifolio.model.GivingRecord;
import com.portifolio.repository.GivingRecordRepository;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.text.NumberFormat;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

@Service
public class GivingRecordsPdfService {

    private static final DateTimeFormatter DT_BR = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
    private static final DateTimeFormatter D_BR = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private static final Font TITLE = new Font(Font.HELVETICA, 16, Font.BOLD);
    private static final Font H2 = new Font(Font.HELVETICA, 12, Font.BOLD);
    private static final Font BODY = new Font(Font.HELVETICA, 10, Font.NORMAL);
    private static final Font SMALL = new Font(Font.HELVETICA, 9, Font.NORMAL, Color.GRAY);

    private final GivingRecordRepository giving;

    public GivingRecordsPdfService(GivingRecordRepository giving) {
        this.giving = giving;
    }

    public byte[] build(int days) {
        int d = Math.min(3650, Math.max(1, days));
        var since = java.time.LocalDateTime.now().minusDays(d);
        List<GivingRecord> rows = giving.findByCreatedAtAfterOrderByCreatedAtDesc(since);

        long cestas = giving.sumQuantityByKindSince(GivingRecord.KIND_CESTA, since);
        long cobertores = giving.sumQuantityByKindSince(GivingRecord.KIND_COBERTOR, since);
        long dizP = giving.sumQuantityByKindSince(GivingRecord.KIND_DIZIMO, since);
        long ofP = giving.sumQuantityByKindSince(GivingRecord.KIND_OFERTA, since);

        long cestasH = giving.sumQuantityByKindAll(GivingRecord.KIND_CESTA);
        long cobH = giving.sumQuantityByKindAll(GivingRecord.KIND_COBERTOR);
        long dizH = giving.sumQuantityByKindAll(GivingRecord.KIND_DIZIMO);
        long ofH = giving.sumQuantityByKindAll(GivingRecord.KIND_OFERTA);

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        Document doc = new Document();
        try {
            PdfWriter.getInstance(doc, baos);
            doc.open();
            doc.add(new Paragraph("Lançamentos administrativos de doações", TITLE));
            doc.add(new Paragraph(" ", BODY));
            doc.add(
                    new Paragraph(
                            "Período do relatório: últimos " + d + " dias (registros ordenados do mais recente).",
                            BODY));
            doc.add(new Paragraph(" ", BODY));

            doc.add(new Paragraph("Resumo no período", H2));
            doc.add(line("Cestas básicas (unidades)", String.valueOf(cestas)));
            doc.add(line("Cobertores (unidades)", String.valueOf(cobertores)));
            doc.add(line("Dízimo — lançamentos / pessoas (qtd.)", String.valueOf(dizP)));
            doc.add(line("Oferta — lançamentos / pessoas (qtd.)", String.valueOf(ofP)));
            doc.add(new Paragraph(" ", BODY));
            doc.add(new Paragraph("Totais históricos (todas as quantidades acumuladas)", H2));
            doc.add(line("Cestas", String.valueOf(cestasH)));
            doc.add(line("Cobertores", String.valueOf(cobH)));
            doc.add(line("Dízimo (qtd.)", String.valueOf(dizH)));
            doc.add(line("Oferta (qtd.)", String.valueOf(ofH)));
            doc.add(new Paragraph(" ", BODY));

            doc.add(new Paragraph("Detalhe dos lançamentos no período (" + rows.size() + " linhas)", H2));
            if (rows.isEmpty()) {
                doc.add(new Paragraph("Nenhum registro neste intervalo.", BODY));
            } else {
                PdfPTable table = new PdfPTable(6);
                table.setWidthPercentage(100);
                table.setWidths(new float[] { 2.2f, 1.8f, 0.8f, 1.2f, 1.3f, 2.2f });
                hdr(table, "Registrado em");
                hdr(table, "Tipo");
                hdr(table, "Qtd");
                hdr(table, "Valor R$");
                hdr(table, "Data serviço");
                hdr(table, "Observações");
                NumberFormat brl = NumberFormat.getCurrencyInstance(new Locale("pt", "BR"));
                for (GivingRecord g : rows) {
                    cell(table, g.getCreatedAt() == null ? "—" : g.getCreatedAt().format(DT_BR));
                    cell(table, kindLabel(g.getKind()));
                    cell(table, String.valueOf(g.getQuantity()));
                    cell(table, g.getAmountReais() == null ? "—" : brl.format(g.getAmountReais()));
                    cell(table, g.getServiceDate() == null ? "—" : g.getServiceDate().format(D_BR));
                    cell(table, nz(g.getNotes()));
                }
                doc.add(table);
            }

            doc.add(new Paragraph(" ", SMALL));
            doc.add(
                    new Phrase(
                            "Somente lançamentos administrativos (cestas, cobertores, consolidados de dízimo/oferta). "
                                    + "Não inclui o relatório de culto nem ofertas/dízimos lançados no boletim do culto.",
                            SMALL));
            doc.close();
        } catch (DocumentException e) {
            throw new IllegalStateException("Falha ao montar PDF de doações.", e);
        }
        return baos.toByteArray();
    }

    private static String nz(String s) {
        if (s == null || s.isBlank()) {
            return "—";
        }
        return s.length() > 200 ? s.substring(0, 197) + "…" : s;
    }

    private static Paragraph line(String label, String value) {
        return new Paragraph(label + ": " + value, BODY);
    }

    private static String kindLabel(String kind) {
        if (kind == null) {
            return "—";
        }
        return switch (kind.toUpperCase(Locale.ROOT)) {
            case GivingRecord.KIND_CESTA -> "Cesta básica";
            case GivingRecord.KIND_COBERTOR -> "Cobertor";
            case GivingRecord.KIND_DIZIMO -> "Dízimo (consolidado)";
            case GivingRecord.KIND_OFERTA -> "Oferta (consolidado)";
            default -> kind;
        };
    }

    private static void hdr(PdfPTable table, String text) {
        PdfPCell c = new PdfPCell(new Phrase(text, H2));
        c.setPadding(4);
        table.addCell(c);
    }

    private static void cell(PdfPTable table, String text) {
        PdfPCell c = new PdfPCell(new Phrase(text == null ? "—" : text, BODY));
        c.setPadding(4);
        table.addCell(c);
    }
}
