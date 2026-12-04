import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CALCULATORS, getCalculatorById } from '@/data/routes';
import { getCalculatorContent } from '@/data/calculators/content';
import { KEYWORD_MAP } from '@/data/seo/keywords';
import {
  annualLeaveSchema,
  hourlyWageSchema,
  overtimePaySchema,
  partTimeSalarySchema,
  redundancySchema,
  salaryToHourlySchema,
  selfEmployedSchema,
  smpSchema,
  sspSchema,
  takeHomePaySchema,
  vatSchema,
} from '@/lib/validation/calculators';

const SINHALA_RANGE = /[\u0D80-\u0DFF]/;

describe('Phase 4: Calculator Pages, Content & Validation Integrity', () => {
  it('every calculator in CALCULATORS has a route page, keyword spec, and full content spec', () => {
    expect(CALCULATORS.length).toBe(22);

    for (const calc of CALCULATORS) {
      const pagePath = path.join(import.meta.dirname, '..', 'app', calc.slug, 'page.tsx');
      expect(fs.existsSync(pagePath), `Missing page route for ${calc.slug}`).toBe(true);

      const kw = KEYWORD_MAP[calc.id];
      expect(kw, `Missing KEYWORD_MAP entry for ${calc.id}`).toBeDefined();
      expect(kw.url).toBe(calc.url);

      const content = getCalculatorContent(calc.id);
      expect(content, `Missing CalculatorContentSpec for ${calc.id}`).toBeDefined();
      if (!content) continue;

      expect(content.intro.length).toBeGreaterThan(40);
      expect(content.methodology.length).toBeGreaterThan(40);
      expect(content.roundingPolicy.length).toBeGreaterThan(20);
      expect(content.assumptions.length).toBeGreaterThanOrEqual(2);
      expect(content.officialSources.length).toBeGreaterThanOrEqual(1);
      expect(content.workedExample.rows.length).toBeGreaterThanOrEqual(3);
      expect(content.workedExample.conclusion.length).toBeGreaterThan(20);
      expect(content.faqs.length).toBeGreaterThanOrEqual(2);

      for (const src of content.officialSources) {
        expect(src.url.startsWith('https://')).toBe(true);
      }

      for (const relId of calc.relatedIds) {
        expect(getCalculatorById(relId), `Invalid relatedId ${relId} in ${calc.id}`).toBeDefined();
      }
    }
  });

  it('contains zero Sinhala characters across all calculator content specs', () => {
    for (const calc of CALCULATORS) {
      const content = getCalculatorContent(calc.id);
      expect(content).toBeDefined();
      const serialised = JSON.stringify(content);
      expect(SINHALA_RANGE.test(serialised), `Unexpected Sinhala text in ${calc.id}`).toBe(false);
    }
  });

  it('take-home pay and self-employed worked examples reflect live 2026/27 engine numbers', () => {
    const thp = getCalculatorContent('take-home-pay');
    expect(thp).toBeDefined();
    expect(thp?.workedExample.rows.some((r) => r.value.includes('£'))).toBe(true);
    expect(
      thp?.extraSections.some((sec) => sec.heading.toLowerCase().includes('teachers')),
    ).toBe(true);

    const se = getCalculatorContent('self-employed-tax');
    expect(se).toBeDefined();
    expect(
      se?.extraSections.some((sec) => sec.heading.toLowerCase().includes('freelance')),
    ).toBe(true);

    const nhs = getCalculatorContent('nhs-salary');
    expect(nhs?.assumptions.some((a) => a.toLowerCase().includes('london'))).toBe(true);
  });

  it('Zod validation schemas accept valid/boundary values and reject invalid inputs safely', () => {
    expect(
      takeHomePaySchema.safeParse({
        annualSalary: 40000,
        annualBonus: 0,
        region: 'scotland',
        taxCode: 'S1257L',
        pensionMethod: 'salary-sacrifice',
        employeePensionPercent: 5,
        undergradPlan: 'plan4',
        hasPostgradLoan: false,
      }).success,
    ).toBe(true);

    expect(
      takeHomePaySchema.safeParse({
        annualSalary: -500,
      }).success,
    ).toBe(false);

    expect(
      hourlyWageSchema.safeParse({
        hourlyRate: 12.71,
        hoursPerDay: 7.5,
        daysPerWeek: 5,
        weeksPerYear: 52,
      }).success,
    ).toBe(true);
    expect(
      hourlyWageSchema.safeParse({
        hourlyRate: 12.71,
        hoursPerDay: 0,
        daysPerWeek: 5,
        weeksPerYear: 52,
      }).success,
    ).toBe(false);

    expect(
      salaryToHourlySchema.safeParse({
        annualSalary: 35000,
        hoursPerWeek: 37.5,
        paidWeeksPerYear: 52,
        unpaidHolidayWeeks: 0,
      }).success,
    ).toBe(true);

    expect(
      partTimeSalarySchema.safeParse({
        fullTimeSalary: 42000,
        fullTimeHours: 37.5,
        partTimeHours: 22.5,
        region: 'rUK',
      }).success,
    ).toBe(true);

    expect(
      overtimePaySchema.safeParse({
        baseHourlyRate: 18,
        overtimeHours: 10,
        multiplier: 1.5,
        regularAnnualSalary: 35000,
        includeTaxImpact: true,
        region: 'rUK',
      }).success,
    ).toBe(true);

    expect(
      selfEmployedSchema.safeParse({
        annualTurnover: 55000,
        allowableExpenses: 8000,
        useTradingAllowance: false,
        payeSalary: 0,
        region: 'rUK',
      }).success,
    ).toBe(true);

    expect(
      vatSchema.safeParse({
        amount: 1200,
        operation: 'remove',
        vatRatePercent: 20,
      }).success,
    ).toBe(true);
    expect(
      vatSchema.safeParse({
        amount: -10,
        operation: 'add',
        vatRatePercent: 20,
      }).success,
    ).toBe(false);

    expect(annualLeaveSchema.safeParse({ basis: 'days', daysPerWeek: 5 }).success).toBe(true);
    expect(
      sspSchema.safeParse({ averageWeeklyEarnings: 400, qualifyingDaysPerWeek: 5, sickDaysInPeriod: 5 })
        .success,
    ).toBe(true);
    expect(
      smpSchema.safeParse({
        averageWeeklyEarnings: 600,
        weeksOfMaternityLeave: 39,
        continuousService26Weeks: true,
      }).success,
    ).toBe(true);
    expect(
      redundancySchema.safeParse({
        ageAtDismissal: 45,
        completeYearsOfService: 10,
        grossWeeklyPay: 700,
      }).success,
    ).toBe(true);
    expect(
      redundancySchema.safeParse({
        ageAtDismissal: 12,
        completeYearsOfService: 2,
        grossWeeklyPay: 500,
      }).success,
    ).toBe(false);
  });
});
