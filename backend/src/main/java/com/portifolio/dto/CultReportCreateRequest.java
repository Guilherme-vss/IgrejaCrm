package com.portifolio.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public class CultReportCreateRequest {

    @NotNull
    private LocalDate cultDate;

    @Size(max = 800)
    private String pastorsPresent;

    private Integer adults;
    private Integer children;
    private Integer visitors;
    private Integer totalAttendees;

    @Size(max = 200)
    private String preacher;

    private Integer spiritBaptisms;
    private Integer conversions;
    private Integer childrenPresented;
    private Integer waterBaptisms;

    @Size(max = 1000)
    private String deaconsPresent;

    public LocalDate getCultDate() {
        return cultDate;
    }

    public void setCultDate(LocalDate cultDate) {
        this.cultDate = cultDate;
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
}
