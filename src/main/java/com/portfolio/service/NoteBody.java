package com.portfolio.service;

import java.util.Base64;
import java.util.HexFormat;
import java.util.Set;
import java.util.regex.Pattern;

import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.jsoup.safety.Cleaner;
import org.jsoup.safety.Safelist;

public record NoteBody(String html, boolean invalidImages) {

    private static final int MAX_IMAGE_BYTES = 2 * 1024 * 1024;
    private static final int MAX_TOTAL_IMAGE_BYTES = 6 * 1024 * 1024;
    private static final int MAX_ENCODED_IMAGE_LENGTH = 4 * ((MAX_IMAGE_BYTES + 2) / 3);
    private static final Pattern IMAGE_WIDTH = Pattern.compile("[1-9][0-9]{0,3}");
    private static final Set<String> IMAGE_ALIGNMENTS = Set.of("left", "center", "right");

    private static final Cleaner CLEANER = new Cleaner(Safelist.none()
            .addTags("p", "div", "br", "h2", "h3", "h4", "h5", "h6", "b", "strong", "i", "em", "ul", "ol",
                    "li", "blockquote", "pre", "code", "a", "img", "figure")
            .addAttributes("a", "href")
            .addAttributes("img", "alt", "src", "width", "data-align")
            .addAttributes("ol", "start")
            .addProtocols("a", "href", "https", "http")
            .addProtocols("img", "src", "data")
            .addEnforcedAttribute("a", "rel", "nofollow noreferrer")
            .addEnforcedAttribute("figure", "class", "note-flowchart")
            .addEnforcedAttribute("figure", "aria-label", "Flowchart"));

    public static NoteBody clean(String html) {
        Document document = CLEANER.clean(Jsoup.parseBodyFragment(html));
        document.outputSettings().prettyPrint(false);
        Element body = document.body();
        boolean invalidImages = false;
        int imageBytes = 0;
        for (Element image : body.select("img")) {
            int size = imageSize(image.attr("src"));
            if (size == 0 || imageBytes + size > MAX_TOTAL_IMAGE_BYTES) {
                image.remove();
                invalidImages = true;
            } else {
                imageBytes += size;
                String width = image.attr("width");
                if (!IMAGE_WIDTH.matcher(width).matches() || Integer.parseInt(width) > 1600) {
                    image.removeAttr("width");
                }
                if (!IMAGE_ALIGNMENTS.contains(image.attr("data-align"))) {
                    image.removeAttr("data-align");
                }
            }
        }
        return new NoteBody(imageBytes == 0 && body.text().isBlank() ? "" : body.html(), invalidImages);
    }

    private static int imageSize(String src) {
        int comma = src.indexOf(',');
        if (comma < 0 || src.length() - comma - 1 > MAX_ENCODED_IMAGE_LENGTH) {
            return 0;
        }
        String prefix = src.substring(0, comma);
        if (!prefix.equals("data:image/png;base64") && !prefix.equals("data:image/jpeg;base64")
                && !prefix.equals("data:image/gif;base64") && !prefix.equals("data:image/webp;base64")) {
            return 0;
        }
        byte[] bytes;
        try {
            bytes = Base64.getDecoder().decode(src.substring(comma + 1));
        } catch (IllegalArgumentException ignored) {
            return 0;
        }
        if (bytes.length < 12 || bytes.length > MAX_IMAGE_BYTES) {
            return 0;
        }
        String header = HexFormat.of().formatHex(bytes, 0, 12);
        boolean matches = switch (prefix) {
            case "data:image/png;base64" -> header.startsWith("89504e470d0a1a0a");
            case "data:image/jpeg;base64" -> header.startsWith("ffd8ff");
            case "data:image/gif;base64" -> header.startsWith("474946383761") || header.startsWith("474946383961");
            case "data:image/webp;base64" -> header.startsWith("52494646") && header.endsWith("57454250");
            default -> false;
        };
        return matches ? bytes.length : 0;
    }
}
