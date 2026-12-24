package com.portfolio.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.portfolio.domain.Note;
import com.portfolio.repo.AdminUserRepository;
import com.portfolio.repo.NoteRepository;
import com.portfolio.repo.NoteRepository.NoteSummary;
import com.portfolio.web.dto.NoteForm;

@Service
@Transactional(readOnly = true)
public class NoteService {

    private final NoteRepository notes;
    private final AdminUserRepository admins;

    public NoteService(NoteRepository notes, AdminUserRepository admins) {
        this.notes = notes;
        this.admins = admins;
    }

    public List<NoteSummary> listPublic(String category) {
        return category.isEmpty()
                ? notes.findByPublicNoteTrueOrderByUpdatedAtDescIdDesc()
                : notes.findByPublicNoteTrueAndCategoryIgnoreCaseOrderByUpdatedAtDescIdDesc(category);
    }

    public List<String> publicCategories() {
        return notes.findPublicCategories();
    }

    public Note getPublic(long id) {
        return notes.findByIdAndPublicNoteTrue(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    public List<NoteSummary> listOwned(String username, String category) {
        return category.isEmpty()
                ? notes.findByOwnerUsernameOrderByUpdatedAtDescIdDesc(username)
                : notes.findByOwnerUsernameAndCategoryIgnoreCaseOrderByUpdatedAtDescIdDesc(username, category);
    }

    public List<String> ownedCategories(String username) {
        return notes.findOwnerCategories(username);
    }

    public Note getOwned(long id, String username) {
        return notes.findByIdAndOwnerUsername(id, username)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @Transactional
    public void save(Long id, String username, NoteForm form) {
        Note note = id == null
                ? new Note(admins.findByUsername(username)
                        .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN)))
                : getOwned(id, username);
        note.update(form.getTitle().strip(), form.getCategory().strip(), form.getBodyHtml(), form.isPublicNote());
        notes.save(note);
    }

    @Transactional
    public void delete(long id, String username) {
        notes.delete(getOwned(id, username));
    }
}
