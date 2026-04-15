package com.portifolio.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "cult_service_reports")
public class CultServiceReport {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "cult_date", nullable = false)
    private LocalDate cultDate;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "filled_by_name", length = 120)
    private String filledByName;

    @Column(name = "filled_by_email", length = 120)
    private String filledByEmail;

    @Column(name = "pastors_present", length = 800)
    private String pastorsPresent;

    private Integer adults;
    private Integer children;
    private Integer visitors;
    @Column(name = "total_attendees")
    private Integer totalAttendees;

    @Column(length = 200)
    private String preacher;

    @Column(name = "spirit_baptisms")
    private Integer spiritBaptisms;
    private Integer conversions;
    @Column(name = "children_presented")
    private Integer childrenPresented;
    @Column(name = "water_baptisms")
    private Integer waterBaptisms;

    @Column(name = "deacons_present", length = 1000)
    private String deaconsPresent;

    @Column(name = "offering_cash", precision = 14, scale = 2)
    private BigDecimal offeringCash;
    @Column(name = "offering_pix", precision = 14, scale = 2)
    private BigDecimal offeringPix;
    @Column(name = "offering_card", precision = 14, scale = 2)
    private BigDecimal offeringCard;
    @Column(name = "offering_total", precision = 14, scale = 2)
    private BigDecimal offeringTotal;
    @Column(name = "offering_total_confirmed")
    private Boolean offeringTotalConfirmed;

    @Column(name = "treasury_updated_at")
    private LocalDateTime treasuryUpdatedAt;
    @Column(name = "treasury_filled_by_email", length = 120)
    private String treasuryFilledByEmail;

    @OneToMany(mappedBy = "report", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    private List<CultTitheLine> tithes = new ArrayList<>();

    public Long getId() {
        return id;
    }

    public LocalDate getCultDate() {
        return cultDate;
    }

    public void setCultDate(LocalDate cultDate) {
        this.cultDate = cultDate;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public String getFilledByName() {
        return filledByName;
    }

    public void setFilledByName(String filledByName) {
        this.filledByName = filledByName;
    }

    public String getFilledByEmail() {
        return filledByEmail;
    }

    public void setFilledByEmail(String filledByEmail) {
        this.filledByEmail = filledByEmail;
    }

    public String getPastorsPresent() {
        return pastorsPresent;
    }

    public void setPastorsPresent(String pastorsPresent) {
        this.pastorsPresent = pastorsPresent;
    }

    public Integer getAdults() {
        return adults;
    }

    public void setAdults(Integer adults) {
        this.adults = adults;
    }

    public Integer getChildren() {
        return children;
    }

    public void setChildren(Integer children) {
        this.children = children;
    }

    public Integer getVisitors() {
        return visitors;
    }

    public void setVisitors(Integer visitors) {
        this.visitors = visitors;
    }

    public Integer getTotalAttendees() {
        return totalAttendees;
    }

    public void setTotalAttendees(Integer totalAttendees) {
        this.totalAttendees = totalAttendees;
    }

    public String getPreacher() {
        return preacher;
    }

    public void setPreacher(String preacher) {
        this.preacher = preacher;
    }

    public Integer getSpiritBaptisms() {
        return spiritBaptisms;
    }

    public void setSpiritBaptisms(Integer spiritBaptisms) {
        this.spiritBaptisms = spiritBaptisms;
    }

    public Integer getConversions() {
        return conversions;
    }

    public void setConversions(Integer conversions) {
        this.conversions = conversions;
    }

    public Integer getChildrenPresented() {
        return childrenPresented;
    }

    public void setChildrenPresented(Integer childrenPresented) {
        this.childrenPresented = childrenPresented;
    }

    public Integer getWaterBaptisms() {
        return waterBaptisms;
    }

    public void setWaterBaptisms(Integer waterBaptisms) {
        this.waterBaptisms = waterBaptisms;
    }

    public String getDeaconsPresent() {
        return deaconsPresent;
    }

    public void setDeaconsPresent(String deaconsPresent) {
        this.deaconsPresent = deaconsPresent;
    }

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

    public LocalDateTime getTreasuryUpdatedAt() {
        return treasuryUpdatedAt;
    }

    public void setTreasuryUpdatedAt(LocalDateTime treasuryUpdatedAt) {
        this.treasuryUpdatedAt = treasuryUpdatedAt;
    }

    public String getTreasuryFilledByEmail() {
        return treasuryFilledByEmail;
    }

    public void setTreasuryFilledByEmail(String treasuryFilledByEmail) {
        this.treasuryFilledByEmail = treasuryFilledByEmail;
    }

    public List<CultTitheLine> getTithes() {
        return tithes;
    }

    public void setTithes(List<CultTitheLine> tithes) {
        this.tithes = tithes;
    }
}
