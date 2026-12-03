package com.rbg.institute.service;

import org.apache.poi.ss.usermodel.*;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.xssf.usermodel.XSSFCellStyle;
import org.apache.poi.xssf.usermodel.XSSFColor;
import org.apache.poi.xssf.usermodel.XSSFFont;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

@Service
public class ExcelExportService {

    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("dd-MM-yyyy");
    private static final DateTimeFormatter TIMESTAMP_FORMATTER = DateTimeFormatter.ofPattern("dd-MM-yyyy HH:mm:ss");

    public <T> byte[] generateExcelReport(
            String reportTitle,
            String sheetName,
            Map<String, String> appliedFilters,
            List<ExcelColumn<T>> columns,
            List<T> data) throws IOException {

        try (XSSFWorkbook workbook = new XSSFWorkbook();
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {

            String cleanSheetName = (sheetName != null && !sheetName.isBlank())
                    ? sheetName.replaceAll("[\\\\/*?\\[\\]]", " ")
                    : "Report";
            if (cleanSheetName.length() > 31) {
                cleanSheetName = cleanSheetName.substring(0, 31);
            }

            Sheet sheet = workbook.createSheet(cleanSheetName);
            sheet.setDisplayGridlines(true);

            // Data formats
            DataFormat dataFormat = workbook.createDataFormat();
            short currencyFormat = dataFormat.getFormat("₹#,##0.00");
            short percentageFormat = dataFormat.getFormat("0.00%");
            short dateFormat = dataFormat.getFormat("dd-MM-yyyy");
            short integerFormat = dataFormat.getFormat("#,##0");
            short decimalFormat = dataFormat.getFormat("#,##0.00");

            // Fonts
            XSSFFont titleFont = workbook.createFont();
            titleFont.setFontName("Calibri");
            titleFont.setFontHeightInPoints((short) 16);
            titleFont.setBold(true);
            titleFont.setColor(new XSSFColor(new byte[]{(byte) 15, (byte) 23, (byte) 42}, null));

            XSSFFont subTitleFont = workbook.createFont();
            subTitleFont.setFontName("Calibri");
            subTitleFont.setFontHeightInPoints((short) 12);
            subTitleFont.setBold(true);
            subTitleFont.setColor(new XSSFColor(new byte[]{(byte) 30, (byte) 41, (byte) 59}, null));

            XSSFFont metaFont = workbook.createFont();
            metaFont.setFontName("Calibri");
            metaFont.setFontHeightInPoints((short) 10);
            metaFont.setItalic(true);
            metaFont.setColor(new XSSFColor(new byte[]{(byte) 100, (byte) 116, (byte) 139}, null));

            XSSFFont headerFont = workbook.createFont();
            headerFont.setFontName("Calibri");
            headerFont.setFontHeightInPoints((short) 11);
            headerFont.setBold(true);
            headerFont.setColor(new XSSFColor(new byte[]{(byte) 255, (byte) 255, (byte) 255}, null));

            XSSFFont dataFont = workbook.createFont();
            dataFont.setFontName("Calibri");
            dataFont.setFontHeightInPoints((short) 10);

            // Cell Styles
            XSSFColor headerBgColor = new XSSFColor(new byte[]{(byte) 30, (byte) 41, (byte) 59}, null); // Navy #1E293B
            XSSFColor zebraBgColor = new XSSFColor(new byte[]{(byte) 248, (byte) 250, (byte) 252}, null); // #F8FAFC

            XSSFCellStyle headerStyle = workbook.createCellStyle();
            headerStyle.setFont(headerFont);
            headerStyle.setFillForegroundColor(headerBgColor);
            headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);
            headerStyle.setAlignment(HorizontalAlignment.CENTER);
            headerStyle.setVerticalAlignment(VerticalAlignment.CENTER);
            applyBorders(headerStyle);

            // Row 0: Institute Header
            Row row0 = sheet.createRow(0);
            row0.setHeightInPoints(24);
            Cell titleCell = row0.createCell(0);
            titleCell.setCellValue("RBG Technologies");
            XSSFCellStyle titleStyle = workbook.createCellStyle();
            titleStyle.setFont(titleFont);
            titleCell.setCellStyle(titleStyle);

            // Row 1: Report Name
            Row row1 = sheet.createRow(1);
            row1.setHeightInPoints(18);
            Cell subTitleCell = row1.createCell(0);
            subTitleCell.setCellValue(reportTitle);
            XSSFCellStyle subTitleStyle = workbook.createCellStyle();
            subTitleStyle.setFont(subTitleFont);
            subTitleCell.setCellStyle(subTitleStyle);

            // Row 2: Generated Date/Time
            Row row2 = sheet.createRow(2);
            Cell metaCell = row2.createCell(0);
            metaCell.setCellValue("Generated: " + LocalDateTime.now().format(TIMESTAMP_FORMATTER));
            XSSFCellStyle metaStyle = workbook.createCellStyle();
            metaStyle.setFont(metaFont);
            metaCell.setCellStyle(metaStyle);

            // Row 3: Applied Filters
            Row row3 = sheet.createRow(3);
            Cell filterCell = row3.createCell(0);
            StringBuilder filterSummary = new StringBuilder("Applied Filters: ");
            if (appliedFilters == null || appliedFilters.isEmpty()) {
                filterSummary.append("None (All records)");
            } else {
                appliedFilters.forEach((key, val) -> {
                    if (val != null && !val.isBlank() && !"All".equalsIgnoreCase(val)) {
                        filterSummary.append(key).append(": ").append(val).append(" | ");
                    }
                });
                if (filterSummary.toString().endsWith(" | ")) {
                    filterSummary.setLength(filterSummary.length() - 3);
                }
            }
            filterCell.setCellValue(filterSummary.toString());
            filterCell.setCellStyle(metaStyle);

            // Row 4: Blank spacer
            sheet.createRow(4).setHeightInPoints(8);

            // Row 5: Table Header Row
            int headerRowIndex = 5;
            Row headerRow = sheet.createRow(headerRowIndex);
            headerRow.setHeightInPoints(26);

            for (int col = 0; col < columns.size(); col++) {
                Cell cell = headerRow.createCell(col);
                cell.setCellValue(columns.get(col).getHeader());
                cell.setCellStyle(headerStyle);
            }

            // Data Rows
            int rowIndex = headerRowIndex + 1;
            for (T item : data) {
                Row dataRow = sheet.createRow(rowIndex);
                dataRow.setHeightInPoints(20);
                boolean isZebra = (rowIndex % 2 == 1);

                for (int col = 0; col < columns.size(); col++) {
                    ExcelColumn<T> column = columns.get(col);
                    Cell cell = dataRow.createCell(col);
                    Object value = column.getExtractor().apply(item);

                    XSSFCellStyle cellStyle = workbook.createCellStyle();
                    cellStyle.setFont(dataFont);
                    applyBorders(cellStyle);
                    if (isZebra) {
                        cellStyle.setFillForegroundColor(zebraBgColor);
                        cellStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);
                    }

                    if (value == null) {
                        cell.setCellValue("-");
                        cellStyle.setAlignment(HorizontalAlignment.CENTER);
                    } else {
                        switch (column.getType()) {
                            case TEXT:
                                cell.setCellValue(value.toString());
                                cellStyle.setAlignment(HorizontalAlignment.LEFT);
                                break;
                            case INTEGER:
                                if (value instanceof Number num) {
                                    cell.setCellValue(num.longValue());
                                    cellStyle.setDataFormat(integerFormat);
                                    cellStyle.setAlignment(HorizontalAlignment.RIGHT);
                                } else {
                                    cell.setCellValue(value.toString());
                                }
                                break;
                            case DECIMAL:
                                if (value instanceof Number num) {
                                    cell.setCellValue(num.doubleValue());
                                    cellStyle.setDataFormat(decimalFormat);
                                    cellStyle.setAlignment(HorizontalAlignment.RIGHT);
                                } else {
                                    cell.setCellValue(value.toString());
                                }
                                break;
                            case CURRENCY:
                                if (value instanceof BigDecimal bd) {
                                    cell.setCellValue(bd.doubleValue());
                                    cellStyle.setDataFormat(currencyFormat);
                                    cellStyle.setAlignment(HorizontalAlignment.RIGHT);
                                } else if (value instanceof Number num) {
                                    cell.setCellValue(num.doubleValue());
                                    cellStyle.setDataFormat(currencyFormat);
                                    cellStyle.setAlignment(HorizontalAlignment.RIGHT);
                                } else {
                                    cell.setCellValue(value.toString());
                                }
                                break;
                            case PERCENTAGE:
                                if (value instanceof Number num) {
                                    // If percentage is 85.5 (0-100), divide by 100 for POI percentage format
                                    double pVal = num.doubleValue();
                                    if (pVal > 1.0) {
                                        pVal = pVal / 100.0;
                                    }
                                    cell.setCellValue(pVal);
                                    cellStyle.setDataFormat(percentageFormat);
                                    cellStyle.setAlignment(HorizontalAlignment.RIGHT);
                                } else {
                                    cell.setCellValue(value.toString());
                                }
                                break;
                            case DATE:
                                if (value instanceof LocalDate ld) {
                                    cell.setCellValue(ld.format(DATE_FORMATTER));
                                    cellStyle.setAlignment(HorizontalAlignment.CENTER);
                                } else if (value instanceof LocalDateTime ldt) {
                                    cell.setCellValue(ldt.format(TIMESTAMP_FORMATTER));
                                    cellStyle.setAlignment(HorizontalAlignment.CENTER);
                                } else {
                                    cell.setCellValue(value.toString());
                                    cellStyle.setAlignment(HorizontalAlignment.CENTER);
                                }
                                break;
                            case BOOLEAN:
                                if (value instanceof Boolean b) {
                                    cell.setCellValue(b ? "YES" : "NO");
                                } else {
                                    cell.setCellValue(value.toString());
                                }
                                cellStyle.setAlignment(HorizontalAlignment.CENTER);
                                break;
                        }
                    }
                    cell.setCellStyle(cellStyle);
                }
                rowIndex++;
            }

            // Freeze pane below header row
            sheet.createFreezePane(0, headerRowIndex + 1);

            // Auto-filter on header row if there are data rows
            if (!data.isEmpty()) {
                sheet.setAutoFilter(new CellRangeAddress(headerRowIndex, rowIndex - 1, 0, columns.size() - 1));
            }

            // Column auto-sizing with bounds
            for (int col = 0; col < columns.size(); col++) {
                sheet.autoSizeColumn(col);
                int currentWidth = sheet.getColumnWidth(col);
                int minWidth = 3200; // ~10-12 characters
                int maxWidth = 14000; // ~45-50 characters
                if (currentWidth < minWidth) {
                    sheet.setColumnWidth(col, minWidth);
                } else if (currentWidth > maxWidth) {
                    sheet.setColumnWidth(col, maxWidth);
                } else {
                    sheet.setColumnWidth(col, currentWidth + 800); // padding
                }
            }

            workbook.write(out);
            return out.toByteArray();
        }
    }

    private void applyBorders(CellStyle style) {
        style.setBorderTop(BorderStyle.THIN);
        style.setBorderBottom(BorderStyle.THIN);
        style.setBorderLeft(BorderStyle.THIN);
        style.setBorderRight(BorderStyle.THIN);
    }
}
