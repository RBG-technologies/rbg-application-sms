package com.rbg.institute.service;

import java.util.function.Function;

public class ExcelColumn<T> {
    public enum ColumnType {
        TEXT,
        INTEGER,
        DECIMAL,
        CURRENCY,
        PERCENTAGE,
        DATE,
        BOOLEAN
    }

    private final String header;
    private final Function<T, Object> extractor;
    private final ColumnType type;

    public ExcelColumn(String header, Function<T, Object> extractor, ColumnType type) {
        this.header = header;
        this.extractor = extractor;
        this.type = type;
    }

    public static <T> ExcelColumn<T> text(String header, Function<T, Object> extractor) {
        return new ExcelColumn<>(header, extractor, ColumnType.TEXT);
    }

    public static <T> ExcelColumn<T> integer(String header, Function<T, Object> extractor) {
        return new ExcelColumn<>(header, extractor, ColumnType.INTEGER);
    }

    public static <T> ExcelColumn<T> decimal(String header, Function<T, Object> extractor) {
        return new ExcelColumn<>(header, extractor, ColumnType.DECIMAL);
    }

    public static <T> ExcelColumn<T> currency(String header, Function<T, Object> extractor) {
        return new ExcelColumn<>(header, extractor, ColumnType.CURRENCY);
    }

    public static <T> ExcelColumn<T> percentage(String header, Function<T, Object> extractor) {
        return new ExcelColumn<>(header, extractor, ColumnType.PERCENTAGE);
    }

    public static <T> ExcelColumn<T> date(String header, Function<T, Object> extractor) {
        return new ExcelColumn<>(header, extractor, ColumnType.DATE);
    }

    public static <T> ExcelColumn<T> bool(String header, Function<T, Object> extractor) {
        return new ExcelColumn<>(header, extractor, ColumnType.BOOLEAN);
    }

    public String getHeader() {
        return header;
    }

    public Function<T, Object> getExtractor() {
        return extractor;
    }

    public ColumnType getType() {
        return type;
    }
}
