import {
  DEFAULT_TAX_YEAR,
  TAX_YEARS,
  type PayPeriod,
  type PensionSchemeType,
  type StudentLoanPlan,
  type TaxRegion,
  type TaxYearConfig,
  type TaxYearId,
} from './config';

export interface PensionInput {
  type: PensionSchemeType;
  mode: 'percent' | 'amount';
  /** Percentage (e.g. 5 for 5%) or fixed annual GBP contribution */
  value: number;
  /** Optional employer contribution percentage of gross salary (for pot visibility; never deducted from take-home) */
  employerPercent?: number;
}

export interface TakeHomeInput {
  grossPay: number;
  payPeriod?: PayPeriod;
  hoursPerWeek?: number;
  daysPerWeek?: number;
  bonusAnnual?: number;
  otherPreTaxDeductionsAnnual?: number;
  taxableBenefitsAnnual?: number;
  region?: TaxRegion;
  taxCode?: string;
  pension?: PensionInput;
  studentLoanPlan?: StudentLoanPlan;
  postgradLoan?: boolean;
  noNationalInsurance?: boolean;
  taxYear?: TaxYearId;
}

export interface TaxBandResult {
  id: string;
  name: string;
  rate: number;
  taxableAmount: number;
  taxAmount: number;
}

export interface IncomeTaxResult {
  personalAllowance: number;
  adjustedNetIncome: number;
  taxableIncome: number;
  totalTax: number;
  bands: TaxBandResult[];
  effectiveTaxCode: string;
  flatCodeRate: number | null;
  taperedAllowanceLost: number;
  inTaperZone: boolean;
  warning: string | null;
}

export interface NationalInsuranceResult {
  niableIncome: number;
  mainBandEarnings: number;
  upperBandEarnings: number;
  mainBandNi: number;
  upperBandNi: number;
  totalNi: number;
}

export interface StudentLoanResult {
  plan: StudentLoanPlan;
  planRepayment: number;
  postgradRepayment: number;
  totalRepayment: number;
}

export interface PensionResult {
  type: PensionSchemeType;
  /** Gross annual employee contribution going into the pension pot (including RAS basic-rate top-up) */
  grossContribution: number;
  /** Net cash deducted directly from the employee's pay */
  employeeCashDeduction: number;
  /** Basic-rate (20%) tax relief claimed at source by pension provider (RAS only) */
  reliefAtSourceTopUp: number;
  /** Employer annual contribution added to the pot (does not reduce employee pay) */
  employerContribution: number;
  /** Combined employee gross + employer pension pot contribution */
  totalPotContribution: number;
  /** Amount that reduces gross pay before Income Tax (Salary Sacrifice + Net Pay) */
  reducesTaxablePayBy: number;
  /** Amount that reduces NI-able & Student Loan earnings (Salary Sacrifice only) */
  reducesNiablePayBy: number;
  /** Gross amount added to basic-rate limit & subtracted from adjusted net income (RAS only) */
  basicBandExtension: number;
}

export interface PeriodBreakdown {
  annual: number;
  monthly: number;
  fourWeekly: number;
  weekly: number;
  daily: number;
  hourly: number;
}

export interface TakeHomeResult {
  taxYear: TaxYearId;
  region: TaxRegion;
  grossSalaryAnnual: number;
  bonusAnnual: number;
  totalGrossPay: number;
  otherPreTaxDeductionsAnnual: number;
  taxableBenefitsAnnual: number;
  adjustedNetIncome: number;
  taxableIncome: number;
  personalAllowance: number;
  incomeTax: number;
  incomeTaxBands: TaxBandResult[];
  niableIncome: number;
  nationalInsurance: number;
  niDetails: NationalInsuranceResult;
  studentLoanPlan: StudentLoanPlan;
  postgradLoanEnabled: boolean;
  studentLoan: number;
  postgradLoan: number;
  totalStudentLoan: number;
  pension: PensionResult;
  takeHomePay: number;
  effectiveTaxAndNiRate: number;
  effectiveTotalDeductionRate: number;
  marginalRate: number;
  marginalIncomeTaxRate: number;
  inPersonalAllowanceTaperZone: boolean;
  effectiveTaxCode: string;
  warnings: string[];
  periods: {
    gross: PeriodBreakdown;
    taxableIncome: PeriodBreakdown;
    incomeTax: PeriodBreakdown;
    nationalInsurance: PeriodBreakdown;
    pensionEmployee: PeriodBreakdown;
    studentLoan: PeriodBreakdown;
    takeHome: PeriodBreakdown;
  };
}

interface ParsedTaxCode {
  normalized: string;
  baseAllowance: number | null;
  mode: 'standard' | 'zero-allowance' | 'flat' | 'no-tax';
  flatRate: number | null;
  impliedRegion: TaxRegion | null;
  warning: string | null;
}

export function roundPence(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function clampNonNegative(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return value;
}

export function annualisePay(
  amount: number,
  period: PayPeriod = 'annual',
  hoursPerWeek = 37.5,
  daysPerWeek = 5,
): number {
  const cleanAmount = clampNonNegative(amount);
  const safeHours = hoursPerWeek > 0 && Number.isFinite(hoursPerWeek) ? hoursPerWeek : 37.5;
  const safeDays = daysPerWeek > 0 && Number.isFinite(daysPerWeek) ? daysPerWeek : 5;

  switch (period) {
    case 'annual':
      return cleanAmount;
    case 'monthly':
      return cleanAmount * 12;
    case 'fourWeekly':
      return cleanAmount * 13;
    case 'weekly':
      return cleanAmount * 52;
    case 'daily':
      return cleanAmount * safeDays * 52;
    case 'hourly':
      return cleanAmount * safeHours * 52;
    default:
      return cleanAmount;
  }
}

export function toPeriodBreakdown(
  annualAmount: number,
  hoursPerWeek = 37.5,
  daysPerWeek = 5,
): PeriodBreakdown {
  const safeHours = hoursPerWeek > 0 && Number.isFinite(hoursPerWeek) ? hoursPerWeek : 37.5;
  const safeDays = daysPerWeek > 0 && Number.isFinite(daysPerWeek) ? daysPerWeek : 5;

  return {
    annual: annualAmount,
    monthly: annualAmount / 12,
    fourWeekly: annualAmount / 13,
    weekly: annualAmount / 52,
    daily: annualAmount / (safeDays * 52),
    hourly: annualAmount / (safeHours * 52),
  };
}

export function parseTaxCode(
  rawCode: string | undefined,
  region: TaxRegion,
  config: TaxYearConfig,
): ParsedTaxCode {
  const cleaned = (rawCode ?? config.defaultTaxCode)
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '')
    .replace(/(W1|M1|X)$/, '');

  if (!cleaned) {
    return {
      normalized: config.defaultTaxCode,
      baseAllowance: config.personalAllowance.standard,
      mode: 'standard',
      flatRate: null,
      impliedRegion: null,
      warning: null,
    };
  }

  let impliedRegion: TaxRegion | null = null;
  let body = cleaned;
  if (body.startsWith('S')) {
    impliedRegion = 'scotland';
    body = body.slice(1);
  } else if (body.startsWith('C')) {
    impliedRegion = 'rUK';
    body = body.slice(1);
  }

  if (body === 'NT') {
    return {
      normalized: cleaned,
      baseAllowance: 0,
      mode: 'no-tax',
      flatRate: 0,
      impliedRegion,
      warning: null,
    };
  }

  if (body === '0T') {
    return {
      normalized: cleaned,
      baseAllowance: 0,
      mode: 'zero-allowance',
      flatRate: null,
      impliedRegion,
      warning: null,
    };
  }

  if (body === 'BR') {
    return {
      normalized: cleaned,
      baseAllowance: 0,
      mode: 'flat',
      flatRate: 0.20,
      impliedRegion,
      warning: null,
    };
  }

  if (body === 'D0') {
    const isScottishCode = impliedRegion === 'scotland' || (impliedRegion === null && region === 'scotland');
    return {
      normalized: cleaned,
      baseAllowance: 0,
      mode: 'flat',
      flatRate: isScottishCode ? 0.21 : 0.40,
      impliedRegion,
      warning: null,
    };
  }

  if (body === 'D1') {
    const isScottishCode = impliedRegion === 'scotland' || (impliedRegion === null && region === 'scotland');
    return {
      normalized: cleaned,
      baseAllowance: 0,
      mode: 'flat',
      flatRate: isScottishCode ? 0.42 : 0.45,
      impliedRegion,
      warning: null,
    };
  }

  const lMatch = /^(\d{1,5})([LMTN])$/.exec(body);
  if (lMatch) {
    const numericPart = Number.parseInt(lMatch[1], 10);
    // Standard UK HMRC rule: 1257L -> 1257 * 10 = £12,570 (T, M, N use numeric * 10 as issued)
    const allowance = numericPart === 1257 ? config.personalAllowance.standard : numericPart * 10;
    return {
      normalized: cleaned,
      baseAllowance: allowance,
      mode: 'standard',
      flatRate: null,
      impliedRegion,
      warning: null,
    };
  }

  return {
    normalized: config.defaultTaxCode,
    baseAllowance: config.personalAllowance.standard,
    mode: 'standard',
    flatRate: null,
    impliedRegion: null,
    warning: `Tax code "${rawCode}" is not directly supported (such as K or marriage allowance codes). Defaulted to standard ${config.defaultTaxCode}.`,
  };
}

export function getTaxCodeValidationError(
  rawCode: string,
  region: TaxRegion = 'rUK',
  taxYear: TaxYearId = DEFAULT_TAX_YEAR,
): string | null {
  const trimmed = rawCode.trim();
  if (!trimmed) {
    return 'Enter a PAYE tax code (for example 1257L, S1257L, BR or 0T).';
  }
  const parsed = parseTaxCode(trimmed, region, TAX_YEARS[taxYear]);
  return parsed.warning;
}

export function getTeacherPensionRate(
  annualSalary: number,
  taxYear: TaxYearId = DEFAULT_TAX_YEAR,
): number {
  const cleanSalary = clampNonNegative(annualSalary);
  const tiers = TAX_YEARS[taxYear].teachersPensionEAndW;
  const match = tiers.find(
    (tier) =>
      cleanSalary >= tier.minSalary &&
      (tier.maxSalary === null || cleanSalary <= tier.maxSalary),
  );
  return roundPence((match ? match.rate : tiers[0].rate) * 100);
}

export function calcPension(
  grossSalaryAnnual: number,
  pensionInput?: PensionInput,
): PensionResult {
  const cleanGross = clampNonNegative(grossSalaryAnnual);
  const employerPct = Math.min(clampNonNegative(pensionInput?.employerPercent ?? 0), 100);
  const employerContribution =
    pensionInput && pensionInput.type !== 'none'
      ? roundPence(cleanGross * (employerPct / 100))
      : 0;

  if (!pensionInput || pensionInput.type === 'none' || pensionInput.value <= 0) {
    return {
      type: pensionInput?.type ?? 'none',
      grossContribution: 0,
      employeeCashDeduction: 0,
      reliefAtSourceTopUp: 0,
      employerContribution,
      totalPotContribution: employerContribution,
      reducesTaxablePayBy: 0,
      reducesNiablePayBy: 0,
      basicBandExtension: 0,
    };
  }

  const cleanValue = clampNonNegative(pensionInput.value);
  const rawGrossContribution =
    pensionInput.mode === 'percent'
      ? cleanGross * (Math.min(cleanValue, 100) / 100)
      : cleanValue;

  const grossContribution = roundPence(Math.min(rawGrossContribution, cleanGross));

  switch (pensionInput.type) {
    case 'salary-sacrifice':
      return {
        type: 'salary-sacrifice',
        grossContribution,
        employeeCashDeduction: grossContribution,
        reliefAtSourceTopUp: 0,
        employerContribution,
        totalPotContribution: roundPence(grossContribution + employerContribution),
        reducesTaxablePayBy: grossContribution,
        reducesNiablePayBy: grossContribution,
        basicBandExtension: 0,
      };
    case 'net-pay':
      return {
        type: 'net-pay',
        grossContribution,
        employeeCashDeduction: grossContribution,
        reliefAtSourceTopUp: 0,
        employerContribution,
        totalPotContribution: roundPence(grossContribution + employerContribution),
        reducesTaxablePayBy: grossContribution,
        reducesNiablePayBy: 0,
        basicBandExtension: 0,
      };
    case 'relief-at-source': {
      // Employee pays 80% net of basic-rate tax from payslip; HMRC adds 20% at source.
      // Gross contribution reduces Adjusted Net Income and extends the basic-rate limit.
      const employeeCashDeduction = roundPence(grossContribution * 0.8);
      const reliefAtSourceTopUp = roundPence(grossContribution - employeeCashDeduction);
      return {
        type: 'relief-at-source',
        grossContribution,
        employeeCashDeduction,
        reliefAtSourceTopUp,
        employerContribution,
        totalPotContribution: roundPence(grossContribution + employerContribution),
        reducesTaxablePayBy: 0,
        reducesNiablePayBy: 0,
        basicBandExtension: grossContribution,
      };
    }
    default:
      return {
        type: 'none',
        grossContribution: 0,
        employeeCashDeduction: 0,
        reliefAtSourceTopUp: 0,
        employerContribution: 0,
        totalPotContribution: 0,
        reducesTaxablePayBy: 0,
        reducesNiablePayBy: 0,
        basicBandExtension: 0,
      };
  }
}

export function calcIncomeTax(params: {
  taxableGrossBeforeAllowance: number;
  region?: TaxRegion;
  taxCode?: string;
  basicBandExtension?: number;
  taxYear?: TaxYearId;
}): IncomeTaxResult {
  const taxYear = params.taxYear ?? DEFAULT_TAX_YEAR;
  const config = TAX_YEARS[taxYear];
  const region = params.region ?? 'rUK';
  const gross = clampNonNegative(params.taxableGrossBeforeAllowance);
  const basicBandExtension = clampNonNegative(params.basicBandExtension ?? 0);

  const parsedCode = parseTaxCode(params.taxCode, region, config);
  const effectiveRegion = parsedCode.impliedRegion ?? region;
  const adjustedNetIncome = Math.max(0, gross - basicBandExtension);

  if (parsedCode.mode === 'no-tax') {
    return {
      personalAllowance: 0,
      adjustedNetIncome,
      taxableIncome: 0,
      totalTax: 0,
      bands: [],
      effectiveTaxCode: parsedCode.normalized,
      flatCodeRate: 0,
      taperedAllowanceLost: 0,
      inTaperZone: false,
      warning: parsedCode.warning,
    };
  }

  let personalAllowance = parsedCode.baseAllowance ?? config.personalAllowance.standard;
  let taperedAllowanceLost = 0;

  if (parsedCode.mode === 'standard' && adjustedNetIncome > config.personalAllowance.taperThreshold) {
    const excess = adjustedNetIncome - config.personalAllowance.taperThreshold;
    taperedAllowanceLost = roundPence(
      Math.min(personalAllowance, excess * config.personalAllowance.taperRatio),
    );
    personalAllowance = roundPence(Math.max(0, personalAllowance - taperedAllowanceLost));
  }

  const inTaperZone =
    parsedCode.mode === 'standard' &&
    adjustedNetIncome > config.personalAllowance.taperThreshold &&
    personalAllowance > 0;

  const taxableIncome = roundPence(Math.max(0, gross - personalAllowance));

  if (parsedCode.mode === 'flat' && parsedCode.flatRate !== null) {
    const tax = roundPence(taxableIncome * parsedCode.flatRate);
    return {
      personalAllowance: 0,
      adjustedNetIncome,
      taxableIncome,
      totalTax: tax,
      bands: [
        {
          id: 'flat-tax-code',
          name: `Tax code ${parsedCode.normalized}`,
          rate: parsedCode.flatRate,
          taxableAmount: taxableIncome,
          taxAmount: tax,
        },
      ],
      effectiveTaxCode: parsedCode.normalized,
      flatCodeRate: parsedCode.flatRate,
      taperedAllowanceLost: 0,
      inTaperZone: false,
      warning: parsedCode.warning,
    };
  }

  const regionConfig = config.incomeTax[effectiveRegion];
  const bands: TaxBandResult[] = [];
  let remainingTaxable = taxableIncome;
  let totalTax = 0;

  for (const band of regionConfig.bands) {
    if (remainingTaxable <= 0) {
      bands.push({
        id: band.id,
        name: band.name,
        rate: band.rate,
        taxableAmount: 0,
        taxAmount: 0,
      });
      continue;
    }

    // For Relief at Source pensions, basic-rate (and in Scotland, starter/basic/intermediate) upper threshold extends by gross pension contribution.
    let adjustedWidth = band.width;
    if (adjustedWidth !== null && basicBandExtension > 0) {
      if (effectiveRegion === 'rUK' && band.id === 'basic') {
        adjustedWidth += basicBandExtension;
      } else if (effectiveRegion === 'scotland' && band.id === 'intermediate') {
        adjustedWidth += basicBandExtension;
      }
    }

    const slice =
      adjustedWidth === null
        ? remainingTaxable
        : Math.min(remainingTaxable, adjustedWidth);
    const bandTax = roundPence(slice * band.rate);

    bands.push({
      id: band.id,
      name: band.name,
      rate: band.rate,
      taxableAmount: roundPence(slice),
      taxAmount: bandTax,
    });

    totalTax = roundPence(totalTax + bandTax);
    remainingTaxable = roundPence(remainingTaxable - slice);
  }

  return {
    personalAllowance,
    adjustedNetIncome,
    taxableIncome,
    totalTax,
    bands,
    effectiveTaxCode: parsedCode.normalized,
    flatCodeRate: null,
    taperedAllowanceLost,
    inTaperZone,
    warning: parsedCode.warning,
  };
}

export function calcNI(
  niableIncomeAnnual: number,
  taxYear: TaxYearId = DEFAULT_TAX_YEAR,
  exempt = false,
): NationalInsuranceResult {
  const cleanIncome = clampNonNegative(niableIncomeAnnual);
  if (exempt || cleanIncome === 0) {
    return {
      niableIncome: cleanIncome,
      mainBandEarnings: 0,
      upperBandEarnings: 0,
      mainBandNi: 0,
      upperBandNi: 0,
      totalNi: 0,
    };
  }

  const niConfig = TAX_YEARS[taxYear].nationalInsurance;
  const mainBandEarnings = roundPence(
    Math.max(
      0,
      Math.min(cleanIncome, niConfig.upperEarningsLimitAnnual) - niConfig.primaryThresholdAnnual,
    ),
  );
  const upperBandEarnings = roundPence(Math.max(0, cleanIncome - niConfig.upperEarningsLimitAnnual));

  const mainBandNi = roundPence(mainBandEarnings * niConfig.mainRate);
  const upperBandNi = roundPence(upperBandEarnings * niConfig.upperRate);

  return {
    niableIncome: cleanIncome,
    mainBandEarnings,
    upperBandEarnings,
    mainBandNi,
    upperBandNi,
    totalNi: roundPence(mainBandNi + upperBandNi),
  };
}

export function calcStudentLoan(
  earningsForLoanAnnual: number,
  plan: StudentLoanPlan = 'none',
  hasPostgrad = false,
  taxYear: TaxYearId = DEFAULT_TAX_YEAR,
): StudentLoanResult {
  const cleanEarnings = clampNonNegative(earningsForLoanAnnual);
  const config = TAX_YEARS[taxYear].studentLoans;

  let planRepayment = 0;
  if (plan !== 'none') {
    const planCfg = config[plan];
    if (cleanEarnings > planCfg.annualThreshold) {
      planRepayment = roundPence((cleanEarnings - planCfg.annualThreshold) * planCfg.rate);
    }
  }

  let postgradRepayment = 0;
  if (hasPostgrad) {
    const pgCfg = config.postgrad;
    if (cleanEarnings > pgCfg.annualThreshold) {
      postgradRepayment = roundPence((cleanEarnings - pgCfg.annualThreshold) * pgCfg.rate);
    }
  }

  return {
    plan,
    planRepayment,
    postgradRepayment,
    totalRepayment: roundPence(planRepayment + postgradRepayment),
  };
}

export function calcTakeHome(input: TakeHomeInput): TakeHomeResult {
  const taxYear = input.taxYear ?? DEFAULT_TAX_YEAR;
  const config = TAX_YEARS[taxYear];
  const region: TaxRegion = input.region ?? 'rUK';
  const hoursPerWeek =
    input.hoursPerWeek && input.hoursPerWeek > 0 ? input.hoursPerWeek : config.defaults.hoursPerWeek;
  const daysPerWeek =
    input.daysPerWeek && input.daysPerWeek > 0 ? input.daysPerWeek : config.defaults.daysPerWeek;

  const grossSalaryAnnual = roundPence(
    annualisePay(
      input.grossPay,
      input.payPeriod ?? 'annual',
      hoursPerWeek,
      daysPerWeek,
    ),
  );
  const bonusAnnual = roundPence(clampNonNegative(input.bonusAnnual ?? 0));
  const totalGrossPay = roundPence(grossSalaryAnnual + bonusAnnual);

  const otherPreTaxDeductionsAnnual = roundPence(
    Math.min(totalGrossPay, clampNonNegative(input.otherPreTaxDeductionsAnnual ?? 0)),
  );
  const taxableBenefitsAnnual = roundPence(clampNonNegative(input.taxableBenefitsAnnual ?? 0));

  // Percentage pensions follow standard UK workplace practice on basic annual salary (excluding irregular bonus unless fixed amount)
  const pensionBase = grossSalaryAnnual > 0 ? grossSalaryAnnual : totalGrossPay;
  const pension = calcPension(pensionBase, input.pension);

  const earningsAfterOtherPreTax = roundPence(
    Math.max(0, totalGrossPay - otherPreTaxDeductionsAnnual),
  );
  const niableIncome = roundPence(Math.max(0, earningsAfterOtherPreTax - pension.reducesNiablePayBy));
  const taxableGrossBeforeAllowance = roundPence(
    Math.max(0, earningsAfterOtherPreTax - pension.reducesTaxablePayBy + taxableBenefitsAnnual),
  );

  const taxResult = calcIncomeTax({
    taxableGrossBeforeAllowance,
    region,
    taxCode: input.taxCode,
    basicBandExtension: pension.basicBandExtension,
    taxYear,
  });

  const niResult = calcNI(niableIncome, taxYear, Boolean(input.noNationalInsurance));

  const loanResult = calcStudentLoan(
    niableIncome,
    input.studentLoanPlan ?? 'none',
    Boolean(input.postgradLoan),
    taxYear,
  );

  // Cash take-home = gross cash pay - other pre-tax salary sacrifice/deductions - employee pension cash deduction - Income Tax - NI - Student Loans
  const takeHomePay = roundPence(
    Math.max(
      0,
      totalGrossPay -
        otherPreTaxDeductionsAnnual -
        pension.employeeCashDeduction -
        taxResult.totalTax -
        niResult.totalNi -
        loanResult.totalRepayment,
    ),
  );

  const warnings: string[] = [];
  if (taxResult.warning) warnings.push(taxResult.warning);

  // National Living Wage compliance check for Salary Sacrifice (2026/27 NLW age 21+: £12.71/hr)
  if (pension.type === 'salary-sacrifice' && pension.grossContribution > 0) {
    const nlwAnnualFloor = roundPence(12.71 * hoursPerWeek * 52);
    if (totalGrossPay >= nlwAnnualFloor && niableIncome < nlwAnnualFloor) {
      warnings.push(
        `National Living Wage check: Salary sacrifice cannot lawfully reduce contractual pay below £12.71/hr (£${nlwAnnualFloor.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/yr for ${hoursPerWeek} hrs/week).`,
      );
    }
  }

  // Pension Annual Allowance notice (£60,000 standard limit)
  if (pension.totalPotContribution > 60_000) {
    warnings.push(
      'Total annual pension contributions exceed the standard £60,000 Annual Allowance (check unused carry-forward or tapered allowance rules).',
    );
  }

  // Compute exact marginal rate by comparing a £1 gross pay increment (keeping fixed pension/deductions constant)
  const effectiveTaxCodeRegion: TaxRegion =
    taxResult.effectiveTaxCode.startsWith('S') ? 'scotland' : region;

  let marginalIncomeTaxRate = 0;
  let marginalRate = 0;
  if (totalGrossPay > 0) {
    const plusOneTax = calcIncomeTax({
      taxableGrossBeforeAllowance: taxableGrossBeforeAllowance + 1,
      region: effectiveTaxCodeRegion,
      taxCode: taxResult.effectiveTaxCode,
      basicBandExtension: pension.basicBandExtension,
      taxYear,
    });
    const plusOneNi = calcNI(niableIncome + 1, taxYear, Boolean(input.noNationalInsurance));
    const plusOneLoan = calcStudentLoan(
      niableIncome + 1,
      input.studentLoanPlan ?? 'none',
      Boolean(input.postgradLoan),
      taxYear,
    );

    marginalIncomeTaxRate = Math.max(0, plusOneTax.totalTax - taxResult.totalTax);
    marginalRate =
      marginalIncomeTaxRate +
      Math.max(0, plusOneNi.totalNi - niResult.totalNi) +
      Math.max(0, plusOneLoan.totalRepayment - loanResult.totalRepayment);
  }

  const effectiveTaxAndNiRate =
    totalGrossPay > 0 ? (taxResult.totalTax + niResult.totalNi) / totalGrossPay : 0;
  const effectiveTotalDeductionRate =
    totalGrossPay > 0
      ? (taxResult.totalTax +
          niResult.totalNi +
          loanResult.totalRepayment +
          pension.employeeCashDeduction) /
        totalGrossPay
      : 0;

  return {
    taxYear,
    region: effectiveTaxCodeRegion,
    grossSalaryAnnual,
    bonusAnnual,
    totalGrossPay,
    otherPreTaxDeductionsAnnual,
    taxableBenefitsAnnual,
    adjustedNetIncome: taxResult.adjustedNetIncome,
    taxableIncome: taxResult.taxableIncome,
    personalAllowance: taxResult.personalAllowance,
    incomeTax: taxResult.totalTax,
    incomeTaxBands: taxResult.bands,
    niableIncome,
    nationalInsurance: niResult.totalNi,
    niDetails: niResult,
    studentLoanPlan: input.studentLoanPlan ?? 'none',
    postgradLoanEnabled: Boolean(input.postgradLoan),
    studentLoan: loanResult.planRepayment,
    postgradLoan: loanResult.postgradRepayment,
    totalStudentLoan: loanResult.totalRepayment,
    pension,
    takeHomePay,
    effectiveTaxAndNiRate,
    effectiveTotalDeductionRate,
    marginalRate,
    marginalIncomeTaxRate,
    inPersonalAllowanceTaperZone: taxResult.inTaperZone,
    effectiveTaxCode: taxResult.effectiveTaxCode,
    warnings,
    periods: {
      gross: toPeriodBreakdown(totalGrossPay, hoursPerWeek, daysPerWeek),
      taxableIncome: toPeriodBreakdown(taxResult.taxableIncome, hoursPerWeek, daysPerWeek),
      incomeTax: toPeriodBreakdown(taxResult.totalTax, hoursPerWeek, daysPerWeek),
      nationalInsurance: toPeriodBreakdown(niResult.totalNi, hoursPerWeek, daysPerWeek),
      pensionEmployee: toPeriodBreakdown(pension.employeeCashDeduction, hoursPerWeek, daysPerWeek),
      studentLoan: toPeriodBreakdown(loanResult.totalRepayment, hoursPerWeek, daysPerWeek),
      takeHome: toPeriodBreakdown(takeHomePay, hoursPerWeek, daysPerWeek),
    },
  };
}
