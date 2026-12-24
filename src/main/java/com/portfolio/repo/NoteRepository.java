package com.portfolio.repo;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.portfolio.domain.Note;

public interface NoteRepository extends JpaRepository<Note, Long> {

    interface NoteSummary {
        Long getId();
        String getTitle();
        String getCategory();
        boolean isPublicNote();
    }

    List<NoteSummary> findByPublicNoteTrueOrderByUpdatedAtDescIdDesc();

    List<NoteSummary> findByPublicNoteTrueAndCategoryIgnoreCaseOrderByUpdatedAtDescIdDesc(String category);

    Optional<Note> findByIdAndPublicNoteTrue(long id);

    @Query("select distinct n.category from Note n where n.publicNote = true order by n.category")
    List<String> findPublicCategories();

    List<NoteSummary> findByOwnerUsernameOrderByUpdatedAtDescIdDesc(String username);

    List<NoteSummary> findByOwnerUsernameAndCategoryIgnoreCaseOrderByUpdatedAtDescIdDesc(String username, String category);

    Optional<Note> findByIdAndOwnerUsername(long id, String username);

    @Query("select distinct n.category from Note n where n.owner.username = :username order by n.category")
    List<String> findOwnerCategories(String username);
}
