package com.portifolio.controller;



import com.portifolio.model.BazaarClothingItem;

import com.portifolio.model.ChurchShirtStockItem;

import com.portifolio.repository.BazaarClothingItemRepository;

import com.portifolio.repository.ChurchShirtStockItemRepository;

import org.springframework.beans.factory.annotation.Value;

import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.GetMapping;

import org.springframework.web.bind.annotation.RequestMapping;

import org.springframework.web.bind.annotation.RestController;



import java.math.BigDecimal;

import java.util.ArrayList;

import java.util.LinkedHashMap;

import java.util.List;

import java.util.Map;



@RestController

@RequestMapping("/api/church")

public class ChurchHelpController {



    private final BazaarClothingItemRepository bazaarItems;

    private final ChurchShirtStockItemRepository shirtStock;



    @Value("${church.help.pix-key:}")

    private String pixKey;



    @Value("${church.help.pix-qr-url:}")

    private String pixQrUrl;



    @Value("${church.help.shirt-order-email:secretaria@igreja.com}")

    private String shirtOrderEmail;



    @Value("${church.help.bazar-info-email:secretaria@igreja.com}")

    private String bazarInfoEmail;



    /** WhatsApp (só dígitos, com DDI) da pessoa que organiza o bazar. */

    @Value("${church.help.bazar-whatsapp:5511988877665}")

    private String bazarWhatsapp;



    /** WhatsApp para compra / encomenda de camisas oficiais e de ministério. */

    @Value("${church.help.shirt-sales-whatsapp:5511988877665}")

    private String shirtSalesWhatsapp;



    public ChurchHelpController(BazaarClothingItemRepository bazaarItems, ChurchShirtStockItemRepository shirtStock) {

        this.bazaarItems = bazaarItems;

        this.shirtStock = shirtStock;

    }



    @GetMapping("/help-config")

    public ResponseEntity<Map<String, Object>> helpConfig() {

        Map<String, Object> m = new LinkedHashMap<>();

        m.put("pixKey", pixKey == null || pixKey.isBlank() ? null : pixKey.trim());

        m.put("pixQrImageUrl", pixQrUrl == null || pixQrUrl.isBlank() ? null : pixQrUrl.trim());

        m.put("verseReference", "2 Coríntios 9:7");

        m.put(

                "verseText",

                "Cada um contribua segundo propôs no coração, não com pesar ou por necessidade; "

                        + "porque Deus ama ao que dá com alegria.");

        m.put(

                "faq",

                List.of(

                        Map.of(

                                "pergunta",

                                "Para que servem os dizimos e ofertas?",

                                "resposta",

                                "Sustentam o templo, ações missionárias, ajuda social e manutenção dos ministérios, sempre com transparência."),

                        Map.of(

                                "pergunta",

                                "Posso contribuir sem ser membro?",

                                "resposta",

                                "Sim. Qualquer pessoa pode apoiar os projetos da igreja por Pix, ofertas no culto ou participando dos bazares."),

                        Map.of(

                                "pergunta",

                                "Como obtenho recibo ou comprovante?",

                                "resposta",

                                "Procure a secretaria com o comprovante Pix ou o envelope de culto para registrar e emitir recibo quando aplicável."),

                        Map.of(

                                "pergunta",

                                "Como pago camisas e bazar?",

                                "resposta",

                                "Na secretaria aceitamos Pix, cartão e dinheiro. Camisas sem estoque ficam disponíveis apenas por encomenda; o bazar segue outra dinâmica de peças doadas.")));

        m.put(

                "fundraisingChannels",

                List.of(

                        Map.of(

                                "titulo",

                                "Bazar de roupas e artigos",

                                "descricao",

                                "Peças doadas pela igreja e comunidade; o valor arrecadado financia projetos e reformas. Voluntários recebem e precificam com carinho."),

                        Map.of(

                                "titulo",

                                "Camisas oficiais (edição anual)",

                                "descricao",

                                "Modelo único da igreja e modelos por ministério; consulte estoque na página ou encomende na secretaria."),

                        Map.of(

                                "titulo",

                                "Campanhas e eventos especiais",

                                "descricao",

                                "Jantares beneficentes, rifas autorizadas e ofertas direcionadas — sempre comunicados no culto e no calendário.")));

        m.put("shirtOrderEmail", shirtOrderEmail);

        m.put("bazarInfoEmail", bazarInfoEmail);

        m.put("bazarWhatsapp", normalizeWhatsapp(bazarWhatsapp));

        m.put("shirtSalesWhatsapp", normalizeWhatsapp(shirtSalesWhatsapp));

        m.put(

                "shirtPaymentNote",

                "Na secretaria aceitamos Pix, cartão e dinheiro para camisas oficiais e de ministério.");

        m.put("bazaarClothing", mapBazaar(bazaarItems.findByActiveTrueOrderBySortOrderAscIdAsc()));

        m.put("churchShirts", mapShirts(shirtStock.findByActiveTrueOrderBySortOrderAscIdAsc()));

        return ResponseEntity.ok(m);

    }



    private static String normalizeWhatsapp(String raw) {

        if (raw == null) {

            return "";

        }

        String d = raw.replaceAll("\\D", "");

        if (d.isEmpty()) {

            return "";

        }

        if (d.length() <= 11 && !d.startsWith("55")) {

            d = "55" + d;

        }

        return d;

    }



    private static List<Map<String, Object>> mapBazaar(List<BazaarClothingItem> list) {

        List<Map<String, Object>> out = new ArrayList<>();

        for (BazaarClothingItem it : list) {

            Map<String, Object> row = new LinkedHashMap<>();

            row.put("id", it.getId());

            row.put("title", it.getTitle());

            row.put("description", it.getDescription());

            row.put("sizeLabel", it.getSizeLabel());

            row.put("conditionNote", it.getConditionNote());

            row.put("photoUrl", it.getPhotoUrl());

            row.put("price", it.getPrice() != null ? it.getPrice() : new BigDecimal("5.00"));

            out.add(row);

        }

        return out;

    }



    private static List<Map<String, Object>> mapShirts(List<ChurchShirtStockItem> list) {

        List<Map<String, Object>> out = new ArrayList<>();

        for (ChurchShirtStockItem it : list) {

            Map<String, Object> row = new LinkedHashMap<>();

            row.put("id", it.getId());

            row.put("name", it.getName());

            row.put("category", it.getCategory());

            row.put("ministryName", it.getMinistryName());

            row.put("price", it.getPrice());

            row.put("stockQuantity", it.getStockQuantity());

            row.put("orderOnly", it.isOrderOnly());

            row.put("photoUrl", it.getPhotoUrl());

            row.put("description", it.getDescription());

            out.add(row);

        }

        return out;

    }

}

