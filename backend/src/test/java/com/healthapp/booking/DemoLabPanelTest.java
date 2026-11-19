package com.healthapp.booking;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.util.List;
import java.util.Random;
import java.util.Set;

import com.healthapp.report.ReportDtos;
import com.healthapp.report.ReportDtos.NewParameter;
import com.healthapp.report.ReportDtos.NewSection;
import org.junit.jupiter.api.Test;

class DemoLabPanelTest {

    @Test
    void picksSectionsByBodySystemAndFallsBackToBloodCount() {
        Random random = new Random(7);
        assertThat(DemoLabPanel.sections(Set.of("heart"), "Male", random)).extracting(NewSection::name).containsExactly("Lipid Profile");
        assertThat(DemoLabPanel.sections(Set.of("nutrition", "blood"), "Male", random)).extracting(NewSection::name)
            .containsExactly("Complete Blood Count", "Vitamins");
        assertThat(DemoLabPanel.sections(Set.of("cancer"), "Male", random)).extracting(NewSection::name).containsExactly("Complete Blood Count");
        assertThat(DemoLabPanel.sections(Set.of(), "Female", random)).extracting(NewSection::name).containsExactly("Complete Blood Count");
    }

    @Test
    void usesFemaleRangesAndNotesOnlyOutOfRangeValues() {
        Random random = new Random(42);
        for (int run = 0; run < 200; run++) {
            for (String gender : List.of("Male", "Female")) {
                List<NewParameter> cbc = DemoLabPanel.sections(Set.of("blood"), gender, random).get(0).parameters();
                NewParameter hb = cbc.get(0);
                assertThat(hb.name()).isEqualTo("Haemoglobin");
                assertThat(hb.low()).isEqualByComparingTo(gender.equals("Female") ? "12" : "13");
                for (NewParameter p : cbc) {
                    assertThat(p.value()).isPositive();
                    boolean normal = ReportDtos.flagOf(p.value(), p.low(), p.high()).equals("normal");
                    assertThat(p.note()).isEqualTo(normal ? null : DemoLabPanel.OUT_OF_RANGE_NOTE);
                }
            }
        }
    }

    @Test
    void flagIncludesTheRangeBounds() {
        BigDecimal low = new BigDecimal("4"), high = new BigDecimal("5.6");
        assertThat(ReportDtos.flagOf(new BigDecimal("3.99"), low, high)).isEqualTo("low");
        assertThat(ReportDtos.flagOf(new BigDecimal("4.0"), low, high)).isEqualTo("normal");
        assertThat(ReportDtos.flagOf(new BigDecimal("5.60"), low, high)).isEqualTo("normal");
        assertThat(ReportDtos.flagOf(new BigDecimal("5.7"), low, high)).isEqualTo("high");
    }
}
