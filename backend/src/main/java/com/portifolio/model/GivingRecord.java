package com.portifolio.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "giving_records", indexes = @Index(name = "idx_giving_created", columnList = "created_at"))
public class GivingRecord {

    public static final String KIND_CESTA = "CESTA";
    public static final String KIND_COBERTOR = "COBERTOR";
    public static final String KIND_DIZIMO = "DIZIMO";
    public static final String KIND_OFERTA = "OFERTA";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 20)
    private String kind;

    @Column(nullable = false)
    private int quantity = 1;

    @Column(name = "amount_reais", precision = 14, scale = 2)
    private BigDecimal amountReais;

    @Column(length = 500)
    private String notes;

    @Column(name = "service_date")
    private LocalDate serviceDate;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public Long getId() {
        return id;
    }

    public String getKind() {
        return kind;
    }

    public void setKind(String kind) {
        this.kind = kind;
    }

    public int getQuantity() {
        return quantity;
    }

    public void setQuantity(int quantity) {
        this.quantity = quantity;
    }

    public BigDecimal getAmountReais() {
        return amountReais;
    }

    public void setAmountReais(BigDecimal amountReais) {
        this.amountReais = amountReais;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public LocalDate getServiceDate() {
        return serviceDate;
    }

    public void setServiceDate(LocalDate serviceDate) {
        this.serviceDate = serviceDate;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
