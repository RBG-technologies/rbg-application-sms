package com.rbg.institute.service.impl;

import com.rbg.institute.dto.material.MaterialDocumentPreviewDto;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xslf.usermodel.XMLSlideShow;
import org.apache.poi.xslf.usermodel.XSLFShape;
import org.apache.poi.xslf.usermodel.XSLFSlide;
import org.apache.poi.xslf.usermodel.XSLFTextShape;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.usermodel.XWPFParagraph;
import org.apache.poi.xwpf.usermodel.XWPFTable;
import org.apache.poi.xwpf.usermodel.XWPFTableRow;
import org.springframework.stereotype.Component;

import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Component
public class MaterialOfficePreviewExtractor {

    public MaterialDocumentPreviewDto extract(Long materialId, String title, String fileName, byte[] data) {
        String ext = extractExt(fileName);
        try {
            return switch (ext) {
                case "docx" -> extractDocx(materialId, title, fileName, data);
                case "pptx" -> extractPptx(materialId, title, fileName, data);
                case "xlsx", "xls" -> extractSpreadsheet(materialId, title, fileName, ext, data);
                case "doc", "ppt" -> extractLegacyReadableText(materialId, title, fileName, ext, data);
                default -> MaterialDocumentPreviewDto.builder()
                        .materialId(materialId)
                        .title(title)
                        .fileName(fileName)
                        .format(ext.toUpperCase(Locale.ROOT))
                        .notice("Preview unavailable for this file type.")
                        .build();
            };
        } catch (Exception ex) {
            return MaterialDocumentPreviewDto.builder()
                    .materialId(materialId)
                    .title(title)
                    .fileName(fileName)
                    .format(ext.toUpperCase(Locale.ROOT))
                    .paragraphs(List.of())
                    .slides(List.of())
                    .sheets(List.of())
                    .notice("Structured preview could not be parsed for this legacy file layout.")
                    .build();
        }
    }

    private MaterialDocumentPreviewDto extractDocx(Long materialId, String title, String fileName, byte[] data) throws Exception {
        List<String> paragraphs = new ArrayList<>();
        try (XWPFDocument doc = new XWPFDocument(new ByteArrayInputStream(data))) {
            for (XWPFParagraph p : doc.getParagraphs()) {
                String txt = p.getText();
                if (txt != null && !txt.isBlank()) {
                    paragraphs.add(txt.trim());
                }
            }
            for (XWPFTable tbl : doc.getTables()) {
                for (XWPFTableRow row : tbl.getRows()) {
                    String line = row.getTableCells().stream()
                            .map(c -> c.getText() == null ? "" : c.getText().trim())
                            .filter(s -> !s.isEmpty())
                            .reduce((a, b) -> a + "  |  " + b)
                            .orElse("");
                    if (!line.isEmpty()) {
                        paragraphs.add(line);
                    }
                }
            }
        }
        return MaterialDocumentPreviewDto.builder()
                .materialId(materialId)
                .title(title)
                .fileName(fileName)
                .format("DOCX")
                .paragraphs(paragraphs)
                .notice(paragraphs.isEmpty() ? "Document contains no extractable text paragraphs." : null)
                .build();
    }

    private MaterialDocumentPreviewDto extractPptx(Long materialId, String title, String fileName, byte[] data) throws Exception {
        List<MaterialDocumentPreviewDto.SlidePreview> slides = new ArrayList<>();
        try (XMLSlideShow ppt = new XMLSlideShow(new ByteArrayInputStream(data))) {
            int idx = 1;
            for (XSLFSlide slide : ppt.getSlides()) {
                String slideTitle = slide.getTitle();
                List<String> lines = new ArrayList<>();
                for (XSLFShape shape : slide.getShapes()) {
                    if (shape instanceof XSLFTextShape textShape) {
                        String text = textShape.getText();
                        if (text != null && !text.isBlank()) {
                            for (String line : text.split("\\r?\\n")) {
                                String trimmed = line.trim();
                                if (!trimmed.isEmpty() && !trimmed.equals(slideTitle)) {
                                    lines.add(trimmed);
                                }
                            }
                        }
                    }
                }
                slides.add(MaterialDocumentPreviewDto.SlidePreview.builder()
                        .slideNumber(idx++)
                        .title(slideTitle != null && !slideTitle.isBlank() ? slideTitle.trim() : "Slide " + (idx - 1))
                        .lines(lines)
                        .build());
            }
        }
        return MaterialDocumentPreviewDto.builder()
                .materialId(materialId)
                .title(title)
                .fileName(fileName)
                .format("PPTX")
                .slides(slides)
                .notice(slides.isEmpty() ? "Presentation has no readable slides." : null)
                .build();
    }

    private MaterialDocumentPreviewDto extractSpreadsheet(Long materialId, String title, String fileName, String ext, byte[] data) throws Exception {
        List<MaterialDocumentPreviewDto.SheetPreview> sheets = new ArrayList<>();
        DataFormatter formatter = new DataFormatter();
        try (Workbook wb = WorkbookFactory.create(new ByteArrayInputStream(data))) {
            for (int s = 0; s < wb.getNumberOfSheets(); s++) {
                Sheet sheet = wb.getSheetAt(s);
                List<List<String>> rows = new ArrayList<>();
                int maxRows = Math.min(sheet.getLastRowNum() + 1, 200);
                for (int r = sheet.getFirstRowNum(); r < maxRows; r++) {
                    Row row = sheet.getRow(r);
                    if (row == null) continue;
                    int maxCols = Math.min((int) row.getLastCellNum(), 25);
                    if (maxCols <= 0) continue;
                    List<String> cells = new ArrayList<>();
                    for (int c = 0; c < maxCols; c++) {
                        Cell cell = row.getCell(c);
                        cells.add(cell != null ? formatter.formatCellValue(cell) : "");
                    }
                    rows.add(cells);
                }
                sheets.add(MaterialDocumentPreviewDto.SheetPreview.builder()
                        .sheetName(sheet.getSheetName())
                        .rows(rows)
                        .build());
            }
        }
        return MaterialDocumentPreviewDto.builder()
                .materialId(materialId)
                .title(title)
                .fileName(fileName)
                .format(ext.toUpperCase(Locale.ROOT))
                .sheets(sheets)
                .notice(sheets.isEmpty() ? "Workbook has no readable sheets." : null)
                .build();
    }

    private MaterialDocumentPreviewDto extractLegacyReadableText(Long materialId, String title, String fileName, String ext, byte[] data) {
        // Legacy binary .doc / .ppt fallback if plain OOXML wasn't uploaded
        String raw = new String(data, StandardCharsets.UTF_8)
                .replaceAll("[^\\x20-\\x7E\\r\\n]", " ")
                .replaceAll(" {3,}", "\n");
        List<String> lines = new ArrayList<>();
        for (String s : raw.split("\\r?\\n")) {
            String trimmed = s.trim();
            if (trimmed.length() >= 12 && trimmed.chars().filter(Character::isLetterOrDigit).count() >= 6) {
                lines.add(trimmed);
                if (lines.size() >= 120) break;
            }
        }
        return MaterialDocumentPreviewDto.builder()
                .materialId(materialId)
                .title(title)
                .fileName(fileName)
                .format(ext.toUpperCase(Locale.ROOT))
                .paragraphs(lines)
                .notice("Viewing extracted text preview from legacy " + ext.toUpperCase(Locale.ROOT) + " format (upload ." + ext + "x for full structured formatting).")
                .build();
    }

    private String extractExt(String fileName) {
        int i = fileName != null ? fileName.lastIndexOf('.') : -1;
        return i >= 0 ? fileName.substring(i + 1).toLowerCase(Locale.ROOT) : "";
    }
}

