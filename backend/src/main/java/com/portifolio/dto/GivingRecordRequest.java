package com.portifolio.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;

public class GivingRecordRequest {

    @NotBlank
    @Size(max = 20)
    private String kind;

    @Min(1)
    private int quantity = 1;

    private BigDecimal amountReais;

    @Size(max = 500)
    private String notes;

    private LocalDate serviceDate;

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
}
