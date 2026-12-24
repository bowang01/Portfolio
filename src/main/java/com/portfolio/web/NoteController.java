package com.portfolio.web;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;

import com.portfolio.service.NoteService;

@Controller
public class NoteController {

    private final NoteService notes;

    public NoteController(NoteService notes) {
        this.notes = notes;
    }

    @GetMapping("/notes")
    public String list(@RequestParam(defaultValue = "") String category, Model model) {
        String selectedCategory = category.strip();
        model.addAttribute("notes", notes.listPublic(selectedCategory));
        model.addAttribute("categories", notes.publicCategories());
        model.addAttribute("selectedCategory", selectedCategory);
        return "notes/list";
    }

    @GetMapping("/notes/{id}")
    public String detail(@PathVariable long id, Model model) {
        model.addAttribute("note", notes.getPublic(id));
        return "notes/detail";
    }
}
