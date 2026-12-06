export type TaxYearId = '2026-27';

export type UkTaxRegion = 'rUK' | 'scotland';

export type StudentLoanPlanId = 'plan1' | 'plan2' | 'plan4' | 'plan5' | 'postgrad';

export type VerificationStatus = 'verified' | 'unverified';

export interface TaxBand {
  name: string;
  rate: number; // e.g. 0.20 for 20%
  /** Taxable income band width in pence (null for top unlimited band). */
  widthPence: number | null;
}

export interface IncomeTaxRegionConfig {
  region: UkTaxRegion;
  label: string;
  bands: TaxBand[];
}

export interface PersonalAllowanceConfig {
  standardAllowancePence: number;
  taperThresholdPence: number;
  taperRatioNumerator: number; // 1
  taperRatioDenominator: number; // 2 (£1 reduction per £2 over £100k)
  defaultTaxCode: string;
}

export interface DividendAndSavingsConfig {
  dividendAllowancePence: number;
  dividendBasicRate: number;
  dividendHigherRate: number;
  dividendAdditionalRate: number;
  savingsAllowanceBasicPence: number;
  savingsAllowanceHigherPence: number;
  savingsAllowanceAdditionalPence: number;
  savingsStartingRateMaxPence: number;
  savingsStartingRateIncomeLimitPence: number;
}

export interface EmployeeNiConfig {
  lowerEarningsLimitAnnualPence: number;
  lowerEarningsLimitWeeklyPence: number;
  lowerEarningsLimitFortnightlyPence: number;
  lowerEarningsLimitMonthlyPence: number;
  primaryThresholdAnnualPence: number;
  upperEarningsLimitAnnualPence: number;
  primaryThresholdWeeklyPence: number;
  upperEarningsLimitWeeklyPence: number;
  primaryThresholdFortnightlyPence: number;
  upperEarningsLimitFortnightlyPence: number;
  primaryThresholdMonthlyPence: number;
  upperEarningsLimitMonthlyPence: number;
  mainRate: number;
  upperRate: number;
  categoryBMainRate: number;
  categoryJDeferredRate: number;
}

export interface EmployerNiConfig {
  secondaryThresholdAnnualPence: number;
  secondaryThresholdWeeklyPence: number;
  secondaryThresholdFortnightlyPence: number;
  secondaryThresholdMonthlyPence: number;
  rate: number;
  under21UpperSecondaryThresholdAnnualPence: number;
  apprenticeUpperSecondaryThresholdAnnualPence: number;
  veteranUpperSecondaryThresholdAnnualPence: number;
  employmentAllowanceAnnualPence: number;
}

export interface SelfEmployedNiConfig {
  class4LowerProfitsLimitPence: number;
  class4UpperProfitsLimitPence: number;
  class4MainRate: number;
  class4UpperRate: number;
  class2SmallProfitsThresholdPence: number;
  class2WeeklyRatePence: number;
  class2Mandatory: boolean;
  class3WeeklyRatePence: number;
  tradingAllowanceAnnualPence: number;
}

export interface StudentLoanPlanConfig {
  id: StudentLoanPlanId;
  label: string;
  annualThresholdPence: number;
  monthlyThresholdPence: number;
  weeklyThresholdPence: number;
  rate: number;
}

export interface TieredPensionBand {
  maxAnnualSalaryPence: number | null;
  rate: number;
}

export interface AutoEnrolmentPensionConfig {
  lowerQualifyingEarningsAnnualPence: number;
  upperQualifyingEarningsAnnualPence: number;
  automaticEnrolmentTriggerAnnualPence: number;
  minimumEmployeePercent: number;
  minimumEmployerPercent: number;
  minimumTotalPercent: number;
  annualAllowancePence: number;
  lumpSumAllowancePence: number;
  minimumPensionAgeCurrent: number;
  minimumPensionAgeFrom2028: number;
  newStatePensionWeeklyPence: number;
  newStatePensionAnnualPence: number;
  basicStatePensionWeeklyPence: number;
  cappedDrawdownMaxPercent: number;
  teachersPensionTiersEW: TieredPensionBand[];
  nhsPensionTiersEngland: TieredPensionBand[];
}

export interface StatutoryPaymentsConfig {
  sspWeeklyRatePence: number;
  sspEarningsPercentCap: number; // 0.80
  sspLowerEarningsLimitWeeklyPence: number | null; // null = removed April 2026
  sspWaitingDays: number; // 0 from 6 April 2026
  sspMaxWeeks: number; // 28 weeks per spell or linked chain
  sspLinkedPeriodLookbackWeeks: number; // 8 weeks lookback
  smpFirstSixWeeksRate: number; // 0.90
  smpStatutoryWeeklyRatePence: number;
  smpLowerEarningsLimitWeeklyPence: number;
  smpTotalWeeks: number;
}

export interface RedundancyConfig {
  weeklyPayCapPence: number;
  maxYearsService: number;
  maxStatutoryPayoutPence: number;
  niWeeklyPayCapPence: number;
  niMaxStatutoryPayoutPence: number;
  under22Multiplier: number;
  age22To40Multiplier: number;
  age41PlusMultiplier: number;
  taxFreeTerminationLimitPence: number;
}

export interface HolidayEntitlementConfig {
  statutoryWeeks: number; // 5.6
  statutoryDaysFullTimeCap: number; // 28
  irregularHoursAccrualPercent: number; // 0.1207
  standardFullTimeHoursPerWeek: number; // 37.5
  reg13ACarryOverMaxWeeks: number; // 1.6 weeks additional UK statutory leave
  bankHolidaysByRegion: {
    englandWales: number; // 8
    scotland: number; // 9
    northernIreland: number; // 10
  };
  nhsAgendaForChangeTiers: {
    under5YearsDays: number; // 27 + 8 BH = 35
    fiveToTenYearsDays: number; // 29 + 8 BH = 37
    tenPlusYearsDays: number; // 33 + 8 BH = 41
    bankHolidaysDays: number; // 8
  };
}

export interface VatConfig {
  standardRate: number;
  reducedRate: number;
  zeroRate: number;
  registrationThresholdPence: number;
  deregistrationThresholdPence: number;
  flatRateJoinLimitExVatPence: number;
  flatRateLeaveLimitIncVatPence: number;
  flatRateFirstYearDiscountPercent: number;
  flatRateLimitedCostPercent: number;
}

export interface EvBikConfig {
  zeroEmissionRate: number;
}

export interface MinimumWageConfig {
  nationalLivingWage21PlusPence: number;
  youth18To20Pence: number;
}

export interface NhsPayPoint {
  band: string;
  step: string;
  annualSalaryPence: number;
}

export interface TaxYearMetadata {
  id: TaxYearId;
  label: string;
  startsOn: string;
  endsOn: string;
  enabled: boolean;
  verificationSummary: {
    allCoreVerified: boolean;
    unverifiedKeys: string[];
    lastAudited: string;
  };
}

export interface TaxYearConfig {
  meta: TaxYearMetadata;
  personalAllowance: PersonalAllowanceConfig;
  incomeTax: Record<UkTaxRegion, IncomeTaxRegionConfig>;
  dividendAndSavings: DividendAndSavingsConfig;
  employeeNi: EmployeeNiConfig;
  employerNi: EmployerNiConfig;
  selfEmployedNi: SelfEmployedNiConfig;
  studentLoans: Record<StudentLoanPlanId, StudentLoanPlanConfig>;
  pension: AutoEnrolmentPensionConfig;
  statutoryPayments: StatutoryPaymentsConfig;
  redundancy: RedundancyConfig;
  holiday: HolidayEntitlementConfig;
  vat: VatConfig;
  evBik: EvBikConfig;
  minimumWage: MinimumWageConfig;
  nhsPayPointsEngland: NhsPayPoint[];
}
