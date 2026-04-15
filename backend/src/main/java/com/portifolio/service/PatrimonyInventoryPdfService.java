package com.portifolio.service;

import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Font;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.portifolio.model.ChurchAssetItem;
import com.portifolio.repository.ChurchAssetItemRepository;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

@Service
public class PatrimonyInventoryPdfService {

    private static final DateTimeFormatter DT_BR = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    private static final Font TITLE = new Font(Font.HELVETICA, 16, Font.BOLD);
    private static final Font H2 = new Font(Font.HELVETICA, 12, Font.BOLD);
    private static final Font BODY = new Font(Font.HELVETICA, 10, Font.NORMAL);
    private static final Font SMALL = new Font(Font.HELVETICA, 9, Font.NORMAL, Color.GRAY);

    private final ChurchAssetItemRepository items;

    public PatrimonyInventoryPdfService(ChurchAssetItemRepository items) {
        this.items = items;
    }

    public byte[] build() {
        List<ChurchAssetItem> list = new ArrayList<>(items.findAll());
        list.sort(
                (a, b) -> {
                    String ca = a.getCategory() == null ? "" : a.getCategory();
                    String cb = b.getCategory() == null ? "" : b.getCategory();
                    int c = ca.compareToIgnoreCase(cb);
                    if (c != 0) {
                        return c;
                    }
                    return String.valueOf(a.getName()).compareToIgnoreCase(String.valueOf(b.getName()));
                });

        int totalUnits = list.stream().mapToInt(ChurchAssetItem::getQuantity).sum();

        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        Document doc = new Document();
        try {
            PdfWriter.getInstance(doc, baos);
            doc.open();
            doc.add(new Paragraph("Relatório de patrimônio — inventário", TITLE));
            doc.add(new Paragraph(" ", BODY));
            doc.add(
                    new Paragraph(
                            "Emitido em: " + java.time.LocalDateTime.now().format(DT_BR),
                            BODY));
            doc.add(new Paragraph(" ", BODY));

            doc.add(new Paragraph("Resumo", H2));
            doc.add(line("Tipos de item (linhas de cadastro)", String.valueOf(list.size())));
            doc.add(line("Unidades no total", String.valueOf(totalUnits)));
            doc.add(new Paragraph(" ", BODY));

            doc.add(new Paragraph("Detalhe do inventário", H2));
            if (list.isEmpty()) {
                doc.add(new Paragraph("Nenhum item cadastrado.", BODY));
            } else {
                PdfPTable table = new PdfPTable(5);
                table.setWidthPercentage(100);
                table.setWidths(new float[] { 2.4f, 1.4f, 0.7f, 1.3f, 2.2f });
                hdr(table, "Nome");
                hdr(table, "Categoria");
                hdr(table, "Qtd");
                hdr(table, "Local");
                hdr(table, "Observações");
                for (ChurchAssetItem it : list) {
                    cell(table, nz(it.getName()));
                    cell(table, nz(it.getCategory()));
                    cell(table, String.valueOf(it.getQuantity()));
                    cell(table, nz(it.getLocation()));
                    cell(table, truncate(nz(it.getNotes()), 180));
                }
                doc.add(table);
            }

            doc.add(new Paragraph(" ", SMALL));
            doc.add(
                    new Phrase(
                            "Somente o inventário cadastrado. Não inclui pedidos ou requisições de itens.",
                            SMALL));
            doc.close();
        } catch (DocumentException e) {
            throw new IllegalStateException("Falha ao montar PDF de patrimônio.", e);
        }
        return baos.toByteArray();
    }

    private static String nz(String s) {
        if (s == null || s.isBlank()) {
            return "—";
        }
        return s;
    }

    private static String truncate(String s, int max) {
        if (s == null || s.length() <= max) {
            return s;
        }
        return s.substring(0, max - 1) + "…";
    }

    private static Paragraph line(String label, String value) {
        return new Paragraph(label + ": " + value, BODY);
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
