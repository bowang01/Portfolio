package com.portfolio.web.dto;

import com.portfolio.domain.Note;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class NoteForm {

    public static final int MAX_BODY_LENGTH = 8_500_000;

    @NotBlank(message = "Enter a title.")
    @Size(max = 160, message = "The title must be 160 characters or fewer.")
    private String title;

    @NotBlank(message = "Enter a category.")
    @Size(max = 60, message = "The category must be 60 characters or fewer.")
    private String category;

    @NotBlank(message = "Write something in the note.")
    @Size(max = MAX_BODY_LENGTH, message = "The note is too long.")
    private String bodyHtml;

    private boolean publicNote;

    public static NoteForm from(Note note) {
        NoteForm form = new NoteForm();
        form.setTitle(note.getTitle());
        form.setCategory(note.getCategory());
        form.setBodyHtml(note.getBodyHtml());
        form.setPublicNote(note.isPublicNote());
        return form;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getBodyHtml() {
        return bodyHtml;
    }

    public void setBodyHtml(String bodyHtml) {
        this.bodyHtml = bodyHtml;
    }

    public boolean isPublicNote() {
        return publicNote;
    }

    public void setPublicNote(boolean publicNote) {
        this.publicNote = publicNote;
    }
}
