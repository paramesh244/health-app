package com.healthapp.entity;

import java.math.BigDecimal;
import java.util.UUID;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** One measured value with its reference range. */
@Entity
@Table(name = "report_parameter")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ReportParameter {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "report_id")
    private LabReport report;

    private String section;
    private int position;
    private String name;
    private BigDecimal value;
    private String unit;
    private BigDecimal low;
    private BigDecimal high;
    private String note;

    public ReportParameter(LabReport report, String section, int position, String name, BigDecimal value, String unit,
                    BigDecimal low, BigDecimal high, String note) {
        this.report = report;
        this.section = section;
        this.position = position;
        this.name = name;
        this.value = value;
        this.unit = unit;
        this.low = low;
        this.high = high;
        this.note = note;
    }
}
