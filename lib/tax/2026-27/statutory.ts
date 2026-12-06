import type {
  HolidayEntitlementConfig,
  MinimumWageConfig,
  RedundancyConfig,
  StatutoryPaymentsConfig,
} from '../types';

export const STATUTORY_PAYMENTS_2026_27: StatutoryPaymentsConfig = {
  sspWeeklyRatePence: 123_25,
  sspEarningsPercentCap: 0.8,
  sspLowerEarningsLimitWeeklyPence: null,
  sspWaitingDays: 0,
  sspMaxWeeks: 28,
  sspLinkedPeriodLookbackWeeks: 8,
  smpFirstSixWeeksRate: 0.9,
  smpStatutoryWeeklyRatePence: 194_32,
  smpLowerEarningsLimitWeeklyPence: 129_00,
  smpTotalWeeks: 39,
};

export const REDUNDANCY_2026_27: RedundancyConfig = {
  weeklyPayCapPence: 751_00,
  maxYearsService: 20,
  maxStatutoryPayoutPence: 22_530_00,
  niWeeklyPayCapPence: 783_00,
  niMaxStatutoryPayoutPence: 23_490_00,
  under22Multiplier: 0.5,
  age22To40Multiplier: 1.0,
  age41PlusMultiplier: 1.5,
  taxFreeTerminationLimitPence: 30_000_00,
};

export const HOLIDAY_2026_27: HolidayEntitlementConfig = {
  statutoryWeeks: 5.6,
  statutoryDaysFullTimeCap: 28,
  irregularHoursAccrualPercent: 0.1207,
  standardFullTimeHoursPerWeek: 37.5,
  reg13ACarryOverMaxWeeks: 1.6,
  bankHolidaysByRegion: {
    englandWales: 8,
    scotland: 9,
    northernIreland: 10,
  },
  nhsAgendaForChangeTiers: {
    under5YearsDays: 27,
    fiveToTenYearsDays: 29,
    tenPlusYearsDays: 33,
    bankHolidaysDays: 8,
  },
};

export const MINIMUM_WAGE_2026_27: MinimumWageConfig = {
  nationalLivingWage21PlusPence: 12_71,
  youth18To20Pence: 10_85,
};
