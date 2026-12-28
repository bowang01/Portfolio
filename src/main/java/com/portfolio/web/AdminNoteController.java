package com.portfolio.web;

import java.security.Principal;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.validation.BindingResult;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.servlet.mvc.support.RedirectAttributes;

import com.portfolio.service.NoteBody;
import com.portfolio.service.NoteService;
import com.portfolio.web.dto.NoteForm;

import jakarta.validation.Valid;

@Controller
@RequestMapping("/admin/notes")
public class AdminNoteController {

    private final NoteService notes;

    public AdminNoteController(NoteService notes) {
        this.notes = notes;
    }

    @GetMapping
    public String list(@RequestParam(defaultValue = "") String category, Principal principal, Model model) {
        String selectedCategory = category.strip();
        model.addAttribute("notes", notes.listOwned(principal.getName(), selectedCategory));
        model.addAttribute("categories", notes.ownedCategories(principal.getName()));
        model.addAttribute("selectedCategory", selectedCategory);
        return "admin/notes";
    }

    @GetMapping("/{id}")
    public String detail(@PathVariable long id, Principal principal, Model model) {
        model.addAttribute("note", notes.getOwned(id, principal.getName()));
        model.addAttribute("ownedView", true);
        return "notes/detail";
    }

    @GetMapping("/new")
    public String createForm(Principal principal, Model model) {
        model.addAttribute("form", new NoteForm());
        return editForm(null, principal.getName(), model);
    }

    @GetMapping("/{id}/edit")
    public String updateForm(@PathVariable long id, Principal principal, Model model) {
        model.addAttribute("form", NoteForm.from(notes.getOwned(id, principal.getName())));
        return editForm(id, principal.getName(), model);
    }

    @PostMapping({"", "/{id}"})
    public String save(
            @PathVariable(required = false) Long id,
            @Valid @ModelAttribute("form") NoteForm form,
            BindingResult errors,
            Principal principal,
            Model model,
            RedirectAttributes redirect
    ) {
        String username = principal.getName();
        if (!errors.hasFieldErrors("bodyHtml")) {
            NoteBody body = NoteBody.clean(form.getBodyHtml());
            form.setBodyHtml(body.html());
            if (body.invalidImages()) {
                errors.rejectValue("bodyHtml", "image", "Use PNG, JPEG, GIF or WebP images up to 2 MB each and 6 MB per note.");
            } else if (form.getBodyHtml().isEmpty()) {
                errors.rejectValue("bodyHtml", "empty", "Write something in the note.");
            } else if (form.getBodyHtml().length() > NoteForm.MAX_BODY_LENGTH) {
                errors.rejectValue("bodyHtml", "size", "The formatted note is too long.");
            }
        } else {
            form.setBodyHtml("");
        }
        if (errors.hasErrors()) {
            if (id != null) {
                notes.getOwned(id, username);
            }
            return editForm(id, username, model);
        }
        notes.save(id, username, form);
        redirect.addFlashAttribute("message", "Note saved.");
        if (id != null) {
            redirect.addAttribute("id", id);
            return "redirect:/admin/notes/{id}";
        }
        return "redirect:/admin/notes";
    }

    @PostMapping("/{id}/delete")
    public String delete(@PathVariable long id, Principal principal, RedirectAttributes redirect) {
        notes.delete(id, principal.getName());
        redirect.addFlashAttribute("message", "Note deleted.");
        return "redirect:/admin/notes";
    }

    private String editForm(Long id, String username, Model model) {
        model.addAttribute("noteId", id);
        model.addAttribute("pageTitle", id == null ? "New note" : "Edit note");
        model.addAttribute("categories", notes.ownedCategories(username));
        return "admin/note-form";
    }
}
