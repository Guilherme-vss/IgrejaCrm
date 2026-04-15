package com.portifolio.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public class CultTitheLineRequest {

    @NotBlank
    @Size(max = 200)
    private String personName;

    @NotNull
    @DecimalMin(value = "0.01", inclusive = true)
    private BigDecimal amount;

    /** true = dinheiro, false = Pix */
    @NotNull
    private Boolean paymentCash;

    public String getPersonName() {
        return personName;
    }

    public void setPersonName(String personName) {
        this.personName = personName;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public Boolean getPaymentCash() {
        return paymentCash;
    }

    public void setPaymentCash(Boolean paymentCash) {
        this.paymentCash = paymentCash;
    }
}
