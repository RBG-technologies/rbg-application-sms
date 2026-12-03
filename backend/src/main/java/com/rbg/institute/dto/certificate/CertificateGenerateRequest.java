package com.rbg.institute.dto.certificate;

import lombok.Data;

@Data
public class CertificateGenerateRequest {
    private Boolean isOverride = false;
    private String overrideReason;
}
