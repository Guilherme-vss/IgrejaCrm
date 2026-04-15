package com.portifolio.dto;

import java.math.BigDecimal;

public class CultTreasuryUpdateRequest {

    private BigDecimal offeringCash;
    private BigDecimal offeringPix;
    private BigDecimal offeringCard;
    private BigDecimal offeringTotal;
    private Boolean offeringTotalConfirmed;

    public BigDecimal getOfferingCash() {
        return offeringCash;
    }

    public void setOfferingCash(BigDecimal offeringCash) {
        this.offeringCash = offeringCash;
    }

    public BigDecimal getOfferingPix() {
        return offeringPix;
    }

    public void setOfferingPix(BigDecimal offeringPix) {
        this.offeringPix = offeringPix;
    }

    public BigDecimal getOfferingCard() {
        return offeringCard;
    }

    public void setOfferingCard(BigDecimal offeringCard) {
        this.offeringCard = offeringCard;
    }

    public BigDecimal getOfferingTotal() {
        return offeringTotal;
    }

    public void setOfferingTotal(BigDecimal offeringTotal) {
        this.offeringTotal = offeringTotal;
    }

    public Boolean getOfferingTotalConfirmed() {
        return offeringTotalConfirmed;
    }

    public void setOfferingTotalConfirmed(Boolean offeringTotalConfirmed) {
        this.offeringTotalConfirmed = offeringTotalConfirmed;
    }
}
