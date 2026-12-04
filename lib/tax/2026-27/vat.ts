import type { NhsPayPoint, VatConfig } from '../types';

export const VAT_2026_27: VatConfig = {
  standardRate: 0.2,
  reducedRate: 0.05,
  zeroRate: 0,
  registrationThresholdPence: 90_000_00,
  deregistrationThresholdPence: 88_000_00,
};

export const NHS_PAY_POINTS_ENGLAND_2026_27: NhsPayPoint[] = [
  { band: 'Band 2', step: 'Entry / Top', annualSalaryPence: 25_272_00 },
  { band: 'Band 3', step: 'Entry', annualSalaryPence: 25_760_00 },
  { band: 'Band 3', step: 'Top', annualSalaryPence: 27_476_00 },
  { band: 'Band 4', step: 'Entry', annualSalaryPence: 28_392_00 },
  { band: 'Band 4', step: 'Top', annualSalaryPence: 31_157_00 },
  { band: 'Band 5', step: 'Entry', annualSalaryPence: 32_073_00 },
  { band: 'Band 5', step: 'Intermediate', annualSalaryPence: 34_592_00 },
  { band: 'Band 5', step: 'Top', annualSalaryPence: 39_043_00 },
  { band: 'Band 6', step: 'Entry', annualSalaryPence: 39_959_00 },
  { band: 'Band 6', step: 'Intermediate', annualSalaryPence: 42_170_00 },
  { band: 'Band 6', step: 'Top', annualSalaryPence: 48_117_00 },
  { band: 'Band 7', step: 'Entry', annualSalaryPence: 49_387_00 },
  { band: 'Band 7', step: 'Intermediate', annualSalaryPence: 51_932_00 },
  { band: 'Band 7', step: 'Top', annualSalaryPence: 56_515_00 },
  { band: 'Band 8a', step: 'Entry', annualSalaryPence: 57_528_00 },
  { band: 'Band 8a', step: 'Top', annualSalaryPence: 64_750_00 },
  { band: 'Band 8b', step: 'Entry', annualSalaryPence: 66_582_00 },
  { band: 'Band 8b', step: 'Top', annualSalaryPence: 77_368_00 },
  { band: 'Band 8c', step: 'Entry', annualSalaryPence: 79_504_00 },
  { band: 'Band 8c', step: 'Top', annualSalaryPence: 91_609_00 },
  { band: 'Band 8d', step: 'Entry', annualSalaryPence: 94_356_00 },
  { band: 'Band 8d', step: 'Top', annualSalaryPence: 108_814_00 },
  { band: 'Band 9', step: 'Entry', annualSalaryPence: 112_782_00 },
  { band: 'Band 9', step: 'Top', annualSalaryPence: 129_783_00 },
];
