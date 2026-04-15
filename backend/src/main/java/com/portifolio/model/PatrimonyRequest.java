package com.portifolio.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "patrimony_requests")
public class PatrimonyRequest {

    public static final String STATUS_OPEN = "OPEN";
    public static final String STATUS_REVIEW = "REVIEW";
    public static final String STATUS_DONE = "DONE";
    public static final String STATUS_CANCELLED = "CANCELLED";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, length = 2000)
    private String description;

    /** Ministérios ou áreas que assinam o pedido juntas (texto livre), ex.: "Louvor + Mídia". */
    @Column(name = "co_ministries", length = 400)
    private String coMinistries;

    /** Item do inventário ao qual o pedido se refere (compra/reposição); opcional. */
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "linked_item_id")
    private ChurchAssetItem linkedItem;

    @Column(nullable = false, length = 20)
    private String status = STATUS_OPEN;

    @Column(name = "requester_name", length = 120)
    private String requesterName;

    @Column(name = "requester_email", length = 120)
    private String requesterEmail;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public Long getId() {
        return id;
    }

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

    public ChurchAssetItem getLinkedItem() {
        return linkedItem;
    }

    public void setLinkedItem(ChurchAssetItem linkedItem) {
        this.linkedItem = linkedItem;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getRequesterName() {
        return requesterName;
    }

    public void setRequesterName(String requesterName) {
        this.requesterName = requesterName;
    }

    public String getRequesterEmail() {
        return requesterEmail;
    }

    public void setRequesterEmail(String requesterEmail) {
        this.requesterEmail = requesterEmail;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
