package com.portifolio.model;

import jakarta.persistence.*;
import java.math.BigDecimal;

/**
 * Camisa oficial ou de ministério com preço e estoque.
 * Quando {@code stockQuantity == 0}, a venda é apenas por encomenda (não se aplica ao bazar).
 */
@Entity
@Table(name = "church_shirt_stock_items")
public class ChurchShirtStockItem {

    public static final String CATEGORY_OFFICIAL = "OFFICIAL";
    public static final String CATEGORY_MINISTRY = "MINISTRY";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 200)
    private String name;

    /** OFFICIAL ou MINISTRY */
    @Column(nullable = false, length = 20)
    private String category = CATEGORY_OFFICIAL;

    /** Ex.: "Louvor" — só se category = MINISTRY */
    @Column(length = 120)
    private String ministryName;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal price;

    @Column(nullable = false)
    private int stockQuantity;

    @Column(length = 600)
    private String photoUrl;

    @Column(length = 800)
    private String description;

    @Column(nullable = false)
    private int sortOrder;

    @Column(nullable = false)
    private boolean active = true;

    public boolean isOrderOnly() {
        return stockQuantity <= 0;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getMinistryName() {
        return ministryName;
    }

    public void setMinistryName(String ministryName) {
        this.ministryName = ministryName;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }

    public int getStockQuantity() {
        return stockQuantity;
    }

    public void setStockQuantity(int stockQuantity) {
        this.stockQuantity = stockQuantity;
    }

    public String getPhotoUrl() {
        return photoUrl;
    }

    public void setPhotoUrl(String photoUrl) {
        this.photoUrl = photoUrl;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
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
