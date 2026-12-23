import { describe, expect, it } from "vitest";
import {
  averageEmbeddings,
  determineGeographicScope,
  scoreGroupCandidate,
} from "@/lib/ai/similarity";

describe("AI Similarity & Geographic Grouping Logic", () => {
  it("never merges problem groups across different countries", () => {
    const result = scoreGroupCandidate(
      {
        id: "grp-1",
        title: "Clean water disruption",
        category_id: "cat-water",
        country_code: "US",
        state_or_province: "Michigan",
        district_or_region: null,
        city: "Flint",
        geographic_scope: "city",
        group_summary: "Water quality issues",
        submission_count: 5,
        similarity: 0.96,
      },
      {
        countryCode: "IN",
        categoryId: "cat-water",
        stateOrProvince: "Maharashtra",
        city: "Pune",
      },
      0.78
    );

    expect(result.eligible).toBe(false);
  });

  it("prevents grouping unrelated categories solely due to shared words", () => {
    const result = scoreGroupCandidate(
      {
        id: "grp-2",
        title: "School bus route delays",
        category_id: "cat-transport",
        country_code: "IN",
        state_or_province: "Delhi",
        district_or_region: null,
        city: "New Delhi",
        geographic_scope: "city",
        group_summary: "Transit delays",
        submission_count: 3,
        similarity: 0.8,
      },
      {
        countryCode: "IN",
        categoryId: "cat-education",
        stateOrProvince: "Delhi",
        city: "New Delhi",
      },
      0.78
    );

    expect(result.eligible).toBe(false);
  });

  it("rewards matching city/state proximity within the same country & category", () => {
    const sameCity = scoreGroupCandidate(
      {
        id: "grp-3",
        title: "Hospital medicine shortage",
        category_id: "cat-health",
        country_code: "IN",
        state_or_province: "Maharashtra",
        district_or_region: "Pune",
        city: "Pune",
        geographic_scope: "city",
        group_summary: "Clinic stockouts",
        submission_count: 4,
        similarity: 0.76,
      },
      {
        countryCode: "IN",
        categoryId: "cat-health",
        stateOrProvince: "Maharashtra",
        districtOrRegion: "Pune",
        city: "Pune",
      },
      0.78
    );

    expect(sameCity.eligible).toBe(true);
    expect(sameCity.effectiveScore).toBeGreaterThan(0.8);
  });

  it("determines narrowest geographic scope and normalizes averaged embeddings", () => {
    expect(
      determineGeographicScope({ stateOrProvince: "Kerala", city: "Kochi" })
    ).toBe("city");
    expect(determineGeographicScope({ stateOrProvince: "Kerala" })).toBe("state");
    expect(determineGeographicScope({})).toBe("country");

    const avg = averageEmbeddings([1, 0], [0, 1], 1);
    const mag = Math.hypot(avg[0], avg[1]);
    expect(mag).toBeCloseTo(1, 5);
  });
});
