package com.portifolio.dto;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

/** Corpo para abrir a sessão de lançamento do tesoureiro para uma data de culto. */
public class CultTreasuryDateRequest {

    @NotNull
    private LocalDate cultDate;

    public LocalDate getCultDate() {
        return cultDate;
    }

    public void setCultDate(LocalDate cultDate) {
        this.cultDate = cultDate;
    }
}
