package com.portfolio.domain;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

@Entity
@Table(name = "notes", indexes = {
        @Index(name = "idx_notes_public_updated", columnList = "is_public, updated_at, id"),
        @Index(name = "idx_notes_owner_updated", columnList = "owner_id, updated_at, id")
})
public class Note {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false, updatable = false)
    private AdminUser owner;

    @Column(nullable = false, length = 160)
    private String title;

    @Column(nullable = false, length = 60)
    private String category;

    @Column(name = "body_html", nullable = false, columnDefinition = "MEDIUMTEXT")
    private String bodyHtml;

    @Column(name = "is_public", nullable = false)
    private boolean publicNote;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Note() {
    }

    public Note(AdminUser owner) {
        this.owner = owner;
    }

    public void update(String title, String category, String bodyHtml, boolean publicNote) {
        this.title = title;
        this.category = category;
        this.bodyHtml = bodyHtml;
        this.publicNote = publicNote;
    }

    @PrePersist
    @PreUpdate
    void updateTimestamp() {
        updatedAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getCategory() {
        return category;
    }

    public String getBodyHtml() {
        return bodyHtml;
    }

    public boolean isPublicNote() {
        return publicNote;
    }
}
