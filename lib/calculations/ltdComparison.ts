import Decimal from 'decimal.js';
import { roundHalfUpPence } from '@/lib/formatting/money';
import { getTaxYearConfig } from '@/lib/tax/registry';
import type { TaxYearId, UkTaxRegion } from '@/lib/tax/types';
import { calculateIncomeTax } from './incomeTax';
import { calculateClass1EmployeeNi } from './nationalInsurance';
import { calculateStudentLoanRepayments, type UndergraduatePlan } from './studentLoan';

export interface LtdComparisonInput {
  taxYearId?: TaxYearId;
  /** Pre-extraction business trading profit in pence (after business expenses / trading allowance) */
  tradingProfitPence: number;
  /** Optional desired gross director salary in pence (defaults to optimal £12,570 PA salary) */
  desiredDirectorSalaryPence?: number;
  /** Whether company qualifies for Employment Allowance to offset Employer Class 1 NI */
  applyEmploymentAllowance?: boolean;
  /** Optional external PAYE salary (for combined income tax / student loan stacking) */
  externalPayeSalaryPence?: number;
  region: UkTaxRegion;
  undergradPlan?: UndergraduatePlan;
  hasPostgradLoan?: boolean;
}

export interface LtdComparisonResult {
  tradingProfitPence: number;
  directorSalaryPence: number;
  employerNiPence: number;
  companyProfitBeforeCorpTaxPence: number;
  corporationTaxRateLabel: string;
  corporationTaxPence: number;
  distributableDividendsPence: number;
  employeeNiPence: number;
  personalIncomeTaxOnDirectorSalaryPence: number;
  dividendTaxPence: number;
  studentLoanOnLtdIncomePence: number;
  totalLtdTaxAndNiPence: number;
  netLtdTakeHomePence: number;
  quarterlyLtdTakeHomePence: number;
  monthlyLtdTakeHomePence: number;
  effectiveLtdRate: number;
}

const OPTIMAL_DIRECTOR_SALARY_PENCE = 12_570_00;
const CORP_TAX_SMALL_LIMIT_PENCE = 5_000_000; // £50,000
const CORP_TAX_UPPER_LIMIT_PENCE = 25_000_000; // £250,000

export function calculateCorporationTaxPence(profitPence: number): {
  corpTaxPence: number;
  rateLabel: string;
} {
  const safeProfit = Math.max(0, Math.round(profitPence));
  if (safeProfit === 0) {
    return { corpTaxPence: 0, rateLabel: '0% (No taxable profit)' };
  }
  if (safeProfit <= CORP_TAX_SMALL_LIMIT_PENCE) {
    return {
      corpTaxPence: roundHalfUpPence(new Decimal(safeProfit).mul(0.19)),
      rateLabel: '19% (Small Profits Rate ≤ £50,000)',
    };
  }
  if (safeProfit < CORP_TAX_UPPER_LIMIT_PENCE) {
    // HMRC Marginal Relief formula: 25% * P - (250,000 - P) * (3 / 200)
    const mainTax = new Decimal(safeProfit).mul(0.25);
    const relief = new Decimal(CORP_TAX_UPPER_LIMIT_PENCE - safeProfit).mul(3).div(200);
    return {
      corpTaxPence: roundHalfUpPence(mainTax.minus(relief)),
      rateLabel: '19%–25% Marginal Relief (£50k–£250k)',
    };
  }
  return {
    corpTaxPence: roundHalfUpPence(new Decimal(safeProfit).mul(0.25)),
    rateLabel: '25% (Main Rate ≥ £250,000)',
  };
}

/**
 * Estimates 2026/27 Limited Company tax & net personal take-home cash assuming
 * full extraction of post-tax profit via director salary + dividends.
 */
export function calculateLtdComparison(input: LtdComparisonInput): LtdComparisonResult {
  const taxYearId = input.taxYearId ?? '2026-27';
  const config = getTaxYearConfig(taxYearId);
  const safeProfit = Math.max(0, Math.round(input.tradingProfitPence));
  const externalPaye = Math.max(0, Math.round(input.externalPayeSalaryPence ?? 0));
  const applyEa = Boolean(input.applyEmploymentAllowance);

  const requestedSalary = Math.max(
    0,
    Math.round(input.desiredDirectorSalaryPence ?? OPTIMAL_DIRECTOR_SALARY_PENCE),
  );

  // Cap director salary + Employer NI so company does not pay more salary than profit available
  const erSt = config.employerNi.secondaryThresholdAnnualPence;
  const erRate = config.employerNi.rate;
  let directorSalaryPence = Math.min(requestedSalary, safeProfit);
  let employerNiPence = 0;

  if (!applyEa && directorSalaryPence > erSt) {
    const rawErNi = roundHalfUpPence(new Decimal(directorSalaryPence - erSt).mul(erRate));
    if (directorSalaryPence + rawErNi > safeProfit) {
      // Solve S + (S - erSt)*erRate <= safeProfit  => S <= (safeProfit + erSt*erRate)/(1 + erRate)
      const maxS = Math.floor(
        new Decimal(safeProfit)
          .plus(new Decimal(erSt).mul(erRate))
          .div(new Decimal(1).plus(erRate))
          .toNumber(),
      );
      directorSalaryPence = Math.max(0, maxS);
      employerNiPence =
        directorSalaryPence > erSt
          ? roundHalfUpPence(new Decimal(directorSalaryPence - erSt).mul(erRate))
          : 0;
    } else {
      employerNiPence = rawErNi;
    }
  }

  const companyProfitBeforeCorpTaxPence = Math.max(
    0,
    safeProfit - directorSalaryPence - employerNiPence,
  );
  const { corpTaxPence, rateLabel } = calculateCorporationTaxPence(companyProfitBeforeCorpTaxPence);
  const distributableDividendsPence = Math.max(0, companyProfitBeforeCorpTaxPence - corpTaxPence);

  // Employee Class 1 NI on director salary alone (separate employment from external PAYE)
  const employeeNiPence =
    directorSalaryPence > 0
      ? calculateClass1EmployeeNi(directorSalaryPence, 'annual', config).periodNiPence
      : 0;

  // Personal Income Tax: non-savings (external PAYE + director salary), then dividends above PA
  const combinedNonSavings = externalPaye + directorSalaryPence;
  const combinedPersonalGross = combinedNonSavings + distributableDividendsPence;

  const nonSavingsTaxWithDirector = calculateIncomeTax({
    grossTaxableSourcePence: combinedNonSavings,
    adjustedNetIncomePence: combinedPersonalGross,
    region: input.region,
    config,
  });

  const baselineExternalPayeTax =
    externalPaye > 0
      ? calculateIncomeTax({
          grossTaxableSourcePence: externalPaye,
          region: input.region,
          config,
        }).totalIncomeTaxPence
      : 0;

  const personalIncomeTaxOnDirectorSalaryPence = Math.max(
    0,
    nonSavingsTaxWithDirector.totalIncomeTaxPence - baselineExternalPayeTax,
  );

  // Remaining Personal Allowance after non-savings income offsets dividends first
  const remainingPaAfterSalary = Math.max(
    0,
    nonSavingsTaxWithDirector.personalAllowancePence - combinedNonSavings,
  );
  const dividendsAfterPa = Math.max(0, distributableDividendsPence - remainingPaAfterSalary);

  const ds = config.dividendAndSavings;
  const ukBasicCeiling = 37_700_00; // Basic-rate band width above PA in UK dividend rules
  const ukHigherCeiling = 125_140_00 - nonSavingsTaxWithDirector.personalAllowancePence;
  let dividendTaxPence = 0;

  if (dividendsAfterPa > 0) {
    const chargeableDividends = Math.max(0, dividendsAfterPa - ds.dividendAllowancePence);
    let remainingDiv = chargeableDividends;
    // Taxable income cursor after non-savings & tax-free £500 dividend allowance
    let cursor =
      nonSavingsTaxWithDirector.taxableIncomePence +
      Math.min(dividendsAfterPa, ds.dividendAllowancePence);

    if (remainingDiv > 0 && cursor < ukBasicCeiling) {
      const slice = Math.min(remainingDiv, ukBasicCeiling - cursor);
      dividendTaxPence += roundHalfUpPence(new Decimal(slice).mul(ds.dividendBasicRate));
      remainingDiv -= slice;
      cursor += slice;
    }
    if (remainingDiv > 0 && cursor < ukHigherCeiling) {
      const slice = Math.min(remainingDiv, ukHigherCeiling - cursor);
      dividendTaxPence += roundHalfUpPence(new Decimal(slice).mul(ds.dividendHigherRate));
      remainingDiv -= slice;
      cursor += slice;
    }
    if (remainingDiv > 0) {
      dividendTaxPence += roundHalfUpPence(new Decimal(remainingDiv).mul(ds.dividendAdditionalRate));
    }
  }

  // Student loan on Ltd drawings (salary + dividends if unearned income > £2,000 SA rule)
  const unearnedForSl = distributableDividendsPence > 2_000_00 ? distributableDividendsPence : 0;
  const totalIncomeForSl = combinedNonSavings + unearnedForSl;
  const combinedSl = calculateStudentLoanRepayments(
    totalIncomeForSl,
    input.undergradPlan ?? 'none',
    Boolean(input.hasPostgradLoan),
    config,
    { roundToWholePounds: false },
  ).totalAnnualPence;
  const baselineSl =
    externalPaye > 0
      ? calculateStudentLoanRepayments(
          externalPaye,
          input.undergradPlan ?? 'none',
          Boolean(input.hasPostgradLoan),
          config,
          { roundToWholePounds: false },
        ).totalAnnualPence
      : 0;
  const studentLoanOnLtdIncomePence = Math.max(0, combinedSl - baselineSl);

  const totalLtdTaxAndNiPence =
    employerNiPence +
    corpTaxPence +
    employeeNiPence +
    personalIncomeTaxOnDirectorSalaryPence +
    dividendTaxPence +
    studentLoanOnLtdIncomePence;

  const netLtdTakeHomePence = Math.max(0, safeProfit - totalLtdTaxAndNiPence);
  const quarterlyLtdTakeHomePence = roundHalfUpPence(new Decimal(netLtdTakeHomePence).div(4));
  const monthlyLtdTakeHomePence = roundHalfUpPence(new Decimal(netLtdTakeHomePence).div(12));
  const effectiveLtdRate = safeProfit > 0 ? totalLtdTaxAndNiPence / safeProfit : 0;

  return {
    tradingProfitPence: safeProfit,
    directorSalaryPence,
    employerNiPence,
    companyProfitBeforeCorpTaxPence,
    corporationTaxRateLabel: rateLabel,
    corporationTaxPence: corpTaxPence,
    distributableDividendsPence,
    employeeNiPence,
    personalIncomeTaxOnDirectorSalaryPence,
    dividendTaxPence,
    studentLoanOnLtdIncomePence,
    totalLtdTaxAndNiPence,
    netLtdTakeHomePence,
    quarterlyLtdTakeHomePence,
    monthlyLtdTakeHomePence,
    effectiveLtdRate,
  };
}
