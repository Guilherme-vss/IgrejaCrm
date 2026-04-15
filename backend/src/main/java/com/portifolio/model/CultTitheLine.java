package com.portifolio.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "cult_tithe_lines")
public class CultTitheLine {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "report_id")
    private CultServiceReport report;

    @Column(name = "person_name", nullable = false, length = 200)
    private String personName;

    @Column(nullable = false, precision = 14, scale = 2)
    private BigDecimal amount;

    /** true = dinheiro, false = Pix */
    @Column(name = "payment_cash", nullable = false)
    private boolean paymentCash = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public Long getId() {
        return id;
    }

    public CultServiceReport getReport() {
        return report;
    }

    public void setReport(CultServiceReport report) {
        this.report = report;
    }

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

    public boolean isPaymentCash() {
        return paymentCash;
    }

    public void setPaymentCash(boolean paymentCash) {
        this.paymentCash = paymentCash;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
