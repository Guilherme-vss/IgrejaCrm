package com.portifolio.dto;

import jakarta.validation.constraints.Size;

public class LeaderAdminUpdateRequest {

    @Size(max = 120)
    private String department;

    @Size(max = 120)
    private String name;

    @Size(max = 120)
    private String roleTitle;

    @Size(max = 600)
    private String photoUrl;

    private Integer sortOrder;

    public String getDepartment() {
        return department;
    }

    public void setDepartment(String department) {
        this.department = department;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getRoleTitle() {
        return roleTitle;
    }

    public void setRoleTitle(String roleTitle) {
        this.roleTitle = roleTitle;
    }

    public String getPhotoUrl() {
        return photoUrl;
    }

    public void setPhotoUrl(String photoUrl) {
        this.photoUrl = photoUrl;
    }

    public Integer getSortOrder() {
        return sortOrder;
    }

    public void setSortOrder(Integer sortOrder) {
        this.sortOrder = sortOrder;
    }
}
