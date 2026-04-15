package com.portifolio.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class PatrimonyRequestCreate {

    @NotBlank
    @Size(max = 200)
    private String title;

    @NotBlank
    @Size(max = 2000)
    private String description;

    @Size(max = 400)
    private String coMinistries;

    /** Id do item cadastrado no inventário (opcional). */
    private Long linkedItemId;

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

    public String getCoMinistries() {
        return coMinistries;
    }

    public void setCoMinistries(String coMinistries) {
        this.coMinistries = coMinistries;
    }

    public Long getLinkedItemId() {
        return linkedItemId;
    }

    public void setLinkedItemId(Long linkedItemId) {
        this.linkedItemId = linkedItemId;
    }
}
