package com.rbg.institute.service.impl;

import com.rbg.institute.dto.student.StudentImportPreviewDto;
import com.rbg.institute.dto.student.StudentImportResultDto;
import com.rbg.institute.entity.Batch;
import com.rbg.institute.entity.Course;
import com.rbg.institute.entity.Student;
import com.rbg.institute.enums.BatchStatus;
import com.rbg.institute.enums.ExperienceType;
import com.rbg.institute.enums.Gender;
import com.rbg.institute.enums.StudentStatus;
import com.rbg.institute.exception.BadRequestException;
import com.rbg.institute.repository.BatchRepository;
import com.rbg.institute.repository.CourseRepository;
import com.rbg.institute.repository.StudentRepository;
import com.rbg.institute.security.CustomUserDetails;
import com.rbg.institute.service.AuditService;
import com.rbg.institute.service.StudentCodeGenerator;
import com.rbg.institute.service.StudentImportService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.*;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
@Slf4j
public class StudentImportServiceImpl implements StudentImportService {

    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+$");
    private static final Pattern PHONE_PATTERN = Pattern.compile("^[0-9]{10,15}$");

    private final StudentRepository studentRepository;
    private final StudentPortalAccountProvisioner portalAccountProvisioner;
    private final BatchRepository batchRepository;
    private final CourseRepository courseRepository;
    private final StudentCodeGenerator studentCodeGenerator;
    private final AuditService auditService;

    @Override
    public byte[] generateImportTemplate() {
        try (Workbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("Student_Import_Template");

            // Header Style
            CellStyle headerStyle = workbook.createCellStyle();
            Font headerFont = workbook.createFont();
            headerFont.setBold(true);
            headerFont.setColor(IndexedColors.WHITE.getIndex());
            headerStyle.setFont(headerFont);
            headerStyle.setFillForegroundColor(IndexedColors.DARK_BLUE.getIndex());
            headerStyle.setFillPattern(FillPatternType.SOLID_FOREGROUND);
            headerStyle.setAlignment(HorizontalAlignment.CENTER);

            String[] headers = {
                    "Full Name *", "Phone *", "Email *", "Course Name *", "Batch Number *",
                    "Gender *", "Date of Birth (YYYY-MM-DD)", "Qualification", "Stream",
                    "Passing Year", "College Name", "Experience Type (FRESHER/EXPERIENCED)",
                    "Job Guarantee (YES/NO)", "Address", "Emergency Contact"
            };

            Row headerRow = sheet.createRow(0);
            for (int i = 0; i < headers.length; i++) {
                Cell cell = headerRow.createCell(i);
                cell.setCellValue(headers[i]);
                cell.setCellStyle(headerStyle);
                sheet.setColumnWidth(i, 5500);
            }

            // Sample Row 1
            Row sampleRow1 = sheet.createRow(1);
            sampleRow1.createCell(0).setCellValue("John Doe");
            sampleRow1.createCell(1).setCellValue("9876543210");
            sampleRow1.createCell(2).setCellValue("john.doe@example.com");
            sampleRow1.createCell(3).setCellValue("Java Full Stack Development");
            sampleRow1.createCell(4).setCellValue(76);
            sampleRow1.createCell(5).setCellValue("MALE");
            sampleRow1.createCell(6).setCellValue("2001-05-15");
            sampleRow1.createCell(7).setCellValue("B.Tech");
            sampleRow1.createCell(8).setCellValue("Computer Science");
            sampleRow1.createCell(9).setCellValue(2024);
            sampleRow1.createCell(10).setCellValue("Hyderabad Institute of Tech");
            sampleRow1.createCell(11).setCellValue("FRESHER");
            sampleRow1.createCell(12).setCellValue("YES");
            sampleRow1.createCell(13).setCellValue("Plot 42, Hitech City, Hyderabad");
            sampleRow1.createCell(14).setCellValue("9876543211");

            // Sample Row 2
            Row sampleRow2 = sheet.createRow(2);
            sampleRow2.createCell(0).setCellValue("Jane Smith");
            sampleRow2.createCell(1).setCellValue("9876543220");
            sampleRow2.createCell(2).setCellValue("jane.smith@example.com");
            sampleRow2.createCell(3).setCellValue("Python Data Science");
            sampleRow2.createCell(4).setCellValue(77);
            sampleRow2.createCell(5).setCellValue("FEMALE");
            sampleRow2.createCell(6).setCellValue("2000-08-22");
            sampleRow2.createCell(7).setCellValue("MCA");
            sampleRow2.createCell(8).setCellValue("IT");
            sampleRow2.createCell(9).setCellValue(2023);
            sampleRow2.createCell(10).setCellValue("Osmania University");
            sampleRow2.createCell(11).setCellValue("FRESHER");
            sampleRow2.createCell(12).setCellValue("NO");
            sampleRow2.createCell(13).setCellValue("Road 10, Banjara Hills, Hyderabad");
            sampleRow2.createCell(14).setCellValue("9876543221");

            workbook.write(out);
            return out.toByteArray();
        } catch (IOException e) {
            log.error("Failed to generate Excel template: {}", e.getMessage(), e);
            throw new RuntimeException("Could not generate Excel template", e);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public StudentImportPreviewDto previewImport(MultipartFile file) {
        validateExcelFile(file);

        List<StudentImportPreviewDto.ImportRowPreviewDto> rowPreviews = new ArrayList<>();
        Set<String> seenPhones = new HashSet<>();
        Set<String> seenEmails = new HashSet<>();

        int validCount = 0;
        int invalidCount = 0;
        int duplicateCount = 0;

        try (Workbook workbook = WorkbookFactory.create(file.getInputStream())) {
            Sheet sheet = workbook.getSheetAt(0);
            int lastRowNum = sheet.getLastRowNum();
            if (lastRowNum > 1000) {
                throw new BadRequestException("Spreadsheet contains " + lastRowNum + " rows. Maximum allowed limit is 1000 rows per import.");
            }

            for (int r = 1; r <= lastRowNum; r++) {
                Row row = sheet.getRow(r);
                if (row == null || isRowEmpty(row)) {
                    continue;
                }

                List<String> errors = new ArrayList<>();
                boolean isDup = false;

                String fullName = getCellStringValue(row.getCell(0));
                String phone = getCellStringValue(row.getCell(1));
                String email = getCellStringValue(row.getCell(2));
                String courseName = getCellStringValue(row.getCell(3));
                String batchNumStr = getCellStringValue(row.getCell(4));
                String genderStr = getCellStringValue(row.getCell(5));
                String dobStr = getCellStringValue(row.getCell(6));
                String qualification = getCellStringValue(row.getCell(7));
                String stream = getCellStringValue(row.getCell(8));
                String passYearStr = getCellStringValue(row.getCell(9));
                String college = getCellStringValue(row.getCell(10));
                String expStr = getCellStringValue(row.getCell(11));
                String jgStr = getCellStringValue(row.getCell(12));

                // 1. Validate Required Fields
                if (!StringUtils.hasText(fullName)) {
                    errors.add("Full Name is required");
                }
                if (!StringUtils.hasText(phone)) {
                    errors.add("Phone number is required");
                } else if (!PHONE_PATTERN.matcher(phone.replaceAll("[^0-9]", "")).matches()) {
                    errors.add("Phone must be 10-15 digits: " + phone);
                }
                if (!StringUtils.hasText(email)) {
                    errors.add("Email address is required");
                } else if (!EMAIL_PATTERN.matcher(email.trim()).matches()) {
                    errors.add("Invalid email format: " + email);
                }

                // 2. Check Duplicates in file & in database
                String cleanPhone = phone != null ? phone.replaceAll("[^0-9]", "") : "";
                String cleanEmail = email != null ? email.trim().toLowerCase() : "";

                if (StringUtils.hasText(cleanPhone)) {
                    if (seenPhones.contains(cleanPhone)) {
                        errors.add("Duplicate phone in spreadsheet: " + cleanPhone);
                        isDup = true;
                    } else if (studentRepository.existsByPhone(cleanPhone)) {
                        errors.add("Phone already registered in system: " + cleanPhone);
                        isDup = true;
                    } else {
                        seenPhones.add(cleanPhone);
                    }
                }

                if (StringUtils.hasText(cleanEmail)) {
                    if (seenEmails.contains(cleanEmail)) {
                        errors.add("Duplicate email in spreadsheet: " + cleanEmail);
                        isDup = true;
                    } else if (studentRepository.existsByEmail(cleanEmail)) {
                        errors.add("Email already registered in system: " + cleanEmail);
                        isDup = true;
                    } else {
                        seenEmails.add(cleanEmail);
                    }
                }

                // 3. Validate Course & Batch
                Integer batchNumber = null;
                if (!StringUtils.hasText(batchNumStr)) {
                    errors.add("Batch Number is required");
                } else {
                    try {
                        // could be decimal string e.g. "76.0" from numeric cell
                        batchNumber = (int) Double.parseDouble(batchNumStr.trim());
                        Optional<Batch> batchOpt = batchRepository.findByBatchNumber(batchNumber);
                        if (batchOpt.isEmpty()) {
                            errors.add("Batch #" + batchNumber + " does not exist");
                        } else {
                            Batch b = batchOpt.get();
                            if (b.getStatus() == BatchStatus.COMPLETED || b.getStatus() == BatchStatus.CANCELLED) {
                                errors.add("Batch #" + batchNumber + " is " + b.getStatus() + "; cannot enroll");
                            }
                            if (StringUtils.hasText(courseName)) {
                                if (!b.getCourse().getCourseName().equalsIgnoreCase(courseName.trim())) {
                                    errors.add("Batch #" + batchNumber + " belongs to '" + b.getCourse().getCourseName() + "', not '" + courseName + "'");
                                }
                            }
                        }
                    } catch (NumberFormatException e) {
                        errors.add("Invalid batch number: " + batchNumStr);
                    }
                }

                // 4. Validate Gender
                if (StringUtils.hasText(genderStr)) {
                    try {
                        Gender.valueOf(genderStr.trim().toUpperCase());
                    } catch (IllegalArgumentException e) {
                        errors.add("Invalid Gender: " + genderStr + ". Allowed: MALE, FEMALE, OTHER");
                    }
                }

                // 5. Validate DOB
                if (StringUtils.hasText(dobStr)) {
                    try {
                        LocalDate.parse(dobStr.trim(), DateTimeFormatter.ISO_LOCAL_DATE);
                    } catch (DateTimeParseException e) {
                        errors.add("Invalid Date of Birth format: " + dobStr + " (Expected YYYY-MM-DD)");
                    }
                }

                boolean isValid = errors.isEmpty();
                if (isDup) {
                    duplicateCount++;
                }
                if (isValid) {
                    validCount++;
                } else {
                    invalidCount++;
                }

                boolean jobGuarantee = "YES".equalsIgnoreCase(jgStr) || "TRUE".equalsIgnoreCase(jgStr);

                rowPreviews.add(StudentImportPreviewDto.ImportRowPreviewDto.builder()
                        .rowNumber(r + 1)
                        .fullName(fullName)
                        .phone(cleanPhone)
                        .email(cleanEmail)
                        .courseName(courseName)
                        .batchNumber(batchNumber)
                        .qualification(qualification)
                        .experienceType(expStr)
                        .jobGuarantee(jobGuarantee)
                        .isValid(isValid)
                        .isDuplicate(isDup)
                        .errors(errors)
                        .build());
            }

            return StudentImportPreviewDto.builder()
                    .totalRows(rowPreviews.size())
                    .validRows(validCount)
                    .invalidRows(invalidCount)
                    .duplicateRows(duplicateCount)
                    .rows(rowPreviews)
                    .build();
        } catch (Exception e) {
            log.error("Failed to parse Excel import: {}", e.getMessage(), e);
            throw new BadRequestException("Failed to read Excel file: " + e.getMessage());
        }
    }

    @Override
    @Transactional
    public StudentImportResultDto executeImport(MultipartFile file, CustomUserDetails currentUser) {
        StudentImportPreviewDto preview = previewImport(file);

        if (preview.getValidRows() == 0) {
            throw new BadRequestException("No valid student rows found to import in the uploaded file.");
        }

        List<String> generatedCodes = new ArrayList<>();
        List<String> errorMessages = new ArrayList<>();
        int importedCount = 0;
        int skippedCount = 0;

        try (Workbook workbook = WorkbookFactory.create(file.getInputStream())) {
            Sheet sheet = workbook.getSheetAt(0);

            for (StudentImportPreviewDto.ImportRowPreviewDto rowDto : preview.getRows()) {
                if (!rowDto.isValid()) {
                    skippedCount++;
                    errorMessages.add("Row " + rowDto.getRowNumber() + " skipped: " + String.join(", ", rowDto.getErrors()));
                    continue;
                }

                Row excelRow = sheet.getRow(rowDto.getRowNumber() - 1);
                if (excelRow == null) continue;

                try {
                    Batch batch = batchRepository.findByBatchNumber(rowDto.getBatchNumber())
                            .orElseThrow(() -> new BadRequestException("Batch #" + rowDto.getBatchNumber() + " not found"));

                    // Generate deterministic, immutable student code (e.g. RBG760001)
                    String studentCode = studentCodeGenerator.generateStudentCode(batch);

                    String genderStr = getCellStringValue(excelRow.getCell(5));
                    Gender gender = Gender.MALE;
                    if (StringUtils.hasText(genderStr)) {
                        try { gender = Gender.valueOf(genderStr.trim().toUpperCase()); } catch (Exception ignored) {}
                    }

                    LocalDate dob = null;
                    String dobStr = getCellStringValue(excelRow.getCell(6));
                    if (StringUtils.hasText(dobStr)) {
                        try { dob = LocalDate.parse(dobStr.trim()); } catch (Exception ignored) {}
                    }

                    String expStr = getCellStringValue(excelRow.getCell(11));
                    ExperienceType expType = ExperienceType.FRESHER;
                    if (StringUtils.hasText(expStr)) {
                        try { expType = ExperienceType.valueOf(expStr.trim().toUpperCase()); } catch (Exception ignored) {}
                    }

                    String passYearStr = getCellStringValue(excelRow.getCell(9));
                    Integer passYear = null;
                    if (StringUtils.hasText(passYearStr)) {
                        try { passYear = (int) Double.parseDouble(passYearStr.trim()); } catch (Exception ignored) {}
                    }

                    Student student = new Student();
                    student.setStudentCode(studentCode);
                    student.setFullName(rowDto.getFullName().trim());
                    student.setPhone(rowDto.getPhone().trim());
                    student.setEmail(rowDto.getEmail().trim().toLowerCase());
                    student.setDateOfBirth(dob);
                    student.setGender(gender);
                    student.setQualification(getCellStringValue(excelRow.getCell(7)));
                    student.setStream(getCellStringValue(excelRow.getCell(8)));
                    student.setPassedOutYear(passYear);
                    student.setCollegeName(getCellStringValue(excelRow.getCell(10)));
                    student.setExperienceType(expType);
                    student.setJobGuarantee(rowDto.getJobGuarantee() != null ? rowDto.getJobGuarantee() : false);
                    student.setAddress(getCellStringValue(excelRow.getCell(13)));
                    student.setEmergencyContact(getCellStringValue(excelRow.getCell(14)));
                    student.setBatch(batch);
                    student.setStatus(StudentStatus.ACTIVE);
                    student.setCreatedBy(currentUser.getId());

                    Student savedStudent = studentRepository.save(student);
                    portalAccountProvisioner.provisionAccountForNewStudent(savedStudent, currentUser.getId(), null);
                    generatedCodes.add(studentCode);
                    importedCount++;
                } catch (Exception e) {
                    log.error("Failed to persist student row {}: {}", rowDto.getRowNumber(), e.getMessage());
                    skippedCount++;
                    errorMessages.add("Row " + rowDto.getRowNumber() + " failed to save: " + e.getMessage());
                }
            }

            auditService.logEvent(
                    currentUser.getId(),
                    "STUDENT_BULK_IMPORT",
                    "Student",
                    "BULK",
                    String.format("Imported %d students successfully (%d skipped)", importedCount, skippedCount),
                    null,
                    String.format("{\"imported\":%d,\"skipped\":%d,\"codes\":%s}", importedCount, skippedCount, generatedCodes),
                    null,
                    null,
                    "SUCCESS"
            );

            return StudentImportResultDto.builder()
                    .totalAttempted(preview.getTotalRows())
                    .successfullyImported(importedCount)
                    .skippedCount(skippedCount)
                    .generatedStudentCodes(generatedCodes)
                    .errorMessages(errorMessages)
                    .build();
        } catch (Exception e) {
            log.error("Error executing student import: {}", e.getMessage(), e);
            throw new RuntimeException("Import execution failed: " + e.getMessage());
        }
    }

    private void validateExcelFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Please provide a non-empty Excel file.");
        }
        if (file.getSize() > 10 * 1024 * 1024) {
            throw new BadRequestException("Excel file size exceeds maximum limit of 10MB.");
        }
        String originalFilename = file.getOriginalFilename();
        if (originalFilename == null || (!originalFilename.toLowerCase().endsWith(".xlsx") && !originalFilename.toLowerCase().endsWith(".xls"))) {
            throw new BadRequestException("Invalid file format. Please upload an Excel file (.xlsx or .xls).");
        }
    }

    private boolean isRowEmpty(Row row) {
        for (int c = row.getFirstCellNum(); c < row.getLastCellNum(); c++) {
            Cell cell = row.getCell(c);
            if (cell != null && cell.getCellType() != CellType.BLANK && StringUtils.hasText(cell.toString())) {
                return false;
            }
        }
        return true;
    }

    private String getCellStringValue(Cell cell) {
        if (cell == null) return null;
        String val;
        switch (cell.getCellType()) {
            case STRING:
                val = cell.getStringCellValue().trim();
                break;
            case NUMERIC:
                if (DateUtil.isCellDateFormatted(cell)) {
                    val = cell.getLocalDateTimeCellValue().toLocalDate().toString();
                } else {
                    double num = cell.getNumericCellValue();
                    if (num == Math.floor(num)) {
                        val = String.valueOf((long) num);
                    } else {
                        val = String.valueOf(num);
                    }
                }
                break;
            case BOOLEAN:
                val = String.valueOf(cell.getBooleanCellValue());
                break;
            case FORMULA:
                try {
                    val = cell.getStringCellValue().trim();
                } catch (Exception e) {
                    val = String.valueOf(cell.getNumericCellValue());
                }
                break;
            default:
                val = null;
        }
        return sanitizeFormulaInjection(val);
    }

    private String sanitizeFormulaInjection(String input) {
        if (input == null || input.isEmpty()) {
            return input;
        }
        char firstChar = input.charAt(0);
        if (firstChar == '=' || firstChar == '+' || firstChar == '-' || firstChar == '@') {
            return "'" + input;
        }
        return input;
    }
}
