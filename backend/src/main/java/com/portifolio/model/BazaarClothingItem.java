package com.portifolio.model;



import jakarta.persistence.*;

import java.math.BigDecimal;

/** Peça divulgada no bazar (foto + texto + preço fixo da campanha); contato via WhatsApp no front. */

@Entity

@Table(name = "bazaar_clothing_items")

public class BazaarClothingItem {



    @Id

    @GeneratedValue(strategy = GenerationType.IDENTITY)

    private Long id;



    @Column(nullable = false, length = 200)

    private String title;



    @Column(length = 1200)

    private String description;



    @Column(length = 80)

    private String sizeLabel;



    @Column(length = 200)

    private String conditionNote;



    @Column(length = 600)

    private String photoUrl;

    /** Preço unitário da peça no bazar (ex.: campanha fixa R$ 5,00). */

    @Column(precision = 10, scale = 2)

    private BigDecimal price = new BigDecimal("5.00");

    @Column(nullable = false)

    private int sortOrder;



    @Column(nullable = false)

    private boolean active = true;



    public Long getId() {

        return id;

    }



    public String getTitle() {

        return title;

    }



    public void setTitle(String title) {

        this.title = title;

    }



    public String getDescription() {

        return description;

    }



    public void setDescription(String description) {

        this.description = description;

    }



    public String getSizeLabel() {

        return sizeLabel;

    }



    public void setSizeLabel(String sizeLabel) {

        this.sizeLabel = sizeLabel;

    }



    public String getConditionNote() {

        return conditionNote;

    }



    public void setConditionNote(String conditionNote) {

        this.conditionNote = conditionNote;

    }



    public String getPhotoUrl() {

        return photoUrl;

    }



    public void setPhotoUrl(String photoUrl) {

        this.photoUrl = photoUrl;

    }

    public BigDecimal getPrice() {

        return price;

    }

    public void setPrice(BigDecimal price) {

        this.price = price;

    }

    public int getSortOrder() {

        return sortOrder;

    }



    public void setSortOrder(int sortOrder) {

        this.sortOrder = sortOrder;

    }



    public boolean isActive() {

        return active;

    }



    public void setActive(boolean active) {

        this.active = active;

    }

}

