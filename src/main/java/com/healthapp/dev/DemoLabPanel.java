package com.healthapp.dev;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Random;

import com.healthapp.dto.ReportDtos.NewParameter;
import com.healthapp.dto.ReportDtos.NewSection;

/**
 * DEV ONLY: made-up results for the lab simulator. Sections are picked by the body systems of the tests booked
 * (CBC when nothing matches); values usually land inside the reference range, sometimes just outside it.
 * Ranges follow the frontend's demo reports (data/mock/account-seed.ts). Not medical data.
 */
public final class DemoLabPanel {

    public static final String DOCTOR = "Dr. Kavya Iyer, MD (Pathology)";
    static final String OUT_OF_RANGE_NOTE = "Outside the reference range. Please discuss this result with your doctor.";
    private static final double OUT_OF_RANGE_CHANCE = 0.15;

    private record Param(String name, String unit, double low, double high, double femaleLow, double femaleHigh, int decimals) {
        static Param of(String name, String unit, double low, double high, int decimals) {
            return new Param(name, unit, low, high, low, high, decimals);
        }
    }

    private record Section(String name, List<String> systems, List<Param> params) {}

    private static final List<Section> PANEL = List.of(
        new Section("Complete Blood Count", List.of("blood", "immunity"), List.of(
            new Param("Haemoglobin", "g/dL", 13, 17, 12, 15.5, 1),
            Param.of("Total WBC count", "10³/µL", 4, 10, 1),
            Param.of("Platelet count", "10³/µL", 150, 410, 0),
            new Param("Total RBC count", "10⁶/µL", 4.5, 5.5, 3.8, 4.8, 1),
            Param.of("MCV", "fL", 83, 101, 0))),
        new Section("Diabetes Screen", List.of("diabetes"), List.of(
            Param.of("Glucose, Fasting", "mg/dL", 70, 100, 0),
            Param.of("HbA1c", "%", 4, 5.6, 1))),
        new Section("Lipid Profile", List.of("heart"), List.of(
            Param.of("Total Cholesterol", "mg/dL", 125, 200, 0),
            Param.of("Triglycerides", "mg/dL", 40, 150, 0),
            Param.of("HDL Cholesterol", "mg/dL", 40, 60, 0),
            Param.of("LDL Cholesterol", "mg/dL", 50, 130, 0))),
        new Section("Liver Function", List.of("liver", "gut"), List.of(
            Param.of("SGOT (AST)", "U/L", 5, 40, 0),
            Param.of("SGPT (ALT)", "U/L", 7, 56, 0),
            Param.of("Bilirubin Total", "mg/dL", 0.3, 1.2, 1))),
        new Section("Kidney Function", List.of("kidney"), List.of(
            new Param("Creatinine", "mg/dL", 0.7, 1.3, 0.5, 1.1, 2),
            Param.of("Urea", "mg/dL", 15, 40, 0),
            Param.of("Uric Acid", "mg/dL", 3.5, 7.2, 1))),
        new Section("Thyroid Profile", List.of("thyroid", "hormones"), List.of(
            Param.of("Total T3", "ng/mL", 0.8, 2, 2),
            Param.of("Total T4", "µg/dL", 5.1, 14.1, 1),
            Param.of("TSH (Ultrasensitive)", "µIU/mL", 0.4, 4.2, 1))),
        new Section("Vitamins", List.of("nutrition", "bone"), List.of(
            Param.of("Vitamin D, Total", "ng/mL", 30, 100, 1),
            Param.of("Vitamin B12", "pg/mL", 211, 911, 0))));

    private DemoLabPanel() {}

    /** Demo sections for someone whose booked tests cover these body systems. */
    static List<NewSection> sections(Collection<String> systems, String gender, Random random) {
        boolean female = "Female".equalsIgnoreCase(gender);
        List<NewSection> out = new ArrayList<>();
        for (Section s : PANEL) {
            if (s.systems().stream().anyMatch(systems::contains)) out.add(generate(s, female, random));
        }
        if (out.isEmpty()) out.add(generate(PANEL.get(0), female, random));
        return out;
    }

    private static NewSection generate(Section s, boolean female, Random random) {
        return new NewSection(s.name(), s.params().stream().map(p -> value(p, female, random)).toList());
    }

    private static NewParameter value(Param p, boolean female, Random random) {
        double low = female ? p.femaleLow() : p.low();
        double high = female ? p.femaleHigh() : p.high();
        double span = high - low;
        double v;
        boolean out = random.nextDouble() < OUT_OF_RANGE_CHANCE;
        if (!out) v = low + span * (0.1 + 0.8 * random.nextDouble());
        else if (random.nextBoolean()) v = high + span * (0.05 + 0.2 * random.nextDouble());
        else v = Math.max(low * 0.5, low - span * (0.05 + 0.2 * random.nextDouble()));
        BigDecimal value = round(v, p.decimals());
        BigDecimal lo = round(low, 2), hi = round(high, 2);
        boolean flagged = value.compareTo(lo) < 0 || value.compareTo(hi) > 0;
        return new NewParameter(p.name(), value, p.unit(), lo, hi, flagged ? OUT_OF_RANGE_NOTE : null);
    }

    private static BigDecimal round(double v, int decimals) {
        return BigDecimal.valueOf(v).setScale(decimals, RoundingMode.HALF_UP);
    }
}
