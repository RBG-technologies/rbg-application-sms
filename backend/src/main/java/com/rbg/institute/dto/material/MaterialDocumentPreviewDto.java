package com.rbg.institute.dto.material;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MaterialDocumentPreviewDto {
    private Long materialId;
    private String title;
    private String fileName;
    private String format; // DOCX | DOC | PPTX | PPT | XLSX | XLS
    private List<String> paragraphs;
    private List<SlidePreview> slides;
    private List<SheetPreview> sheets;
    private String notice;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SlidePreview {
        private int slideNumber;
        private String title;
        private List<String> lines;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SheetPreview {
        private String sheetName;
        private List<List<String>> rows;
    }
}

