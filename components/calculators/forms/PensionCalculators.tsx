'use client';

import { useMemo, useState } from 'react';
import { calculateEmployeePayroll, type PensionBaseBasis } from '@/lib/calculations/payrollEngine';
import { calculatePensionDrawdown } from '@/lib/calculations/pensionDrawdown';
import { formatPenceAsGbp, poundsToPence } from '@/lib/formatting/money';
import type { UkTaxRegion } from '@/lib/tax/types';
import {
  FormHeaderBar,
  NumberInputField,
  SegmentedToggle,
  CheckboxField,
} from '../FormFields';
import { ResultPanel, TwoColumnCalculatorGrid } from '../ResultBreakdown';

export function SalarySacrificeCalculatorForm() {
  const [scenario, setScenario] = useState<'pension' | 'ev'>('pension');
  const [annualSalary, setAnnualSalary] = useState('55000');
  const [sacrificePensionPct, setSacrificePensionPct] = useState('8');
  const [evAnnualSacrifice, setEvAnnualSacrifice] = useState('6000');
  const [evListPrice, setEvListPrice] = useState('40000');
  const [region, setRegion] = useState<UkTaxRegion>('rUK');

  const valid =
    Number(annualSalary) >= 0 &&
    Number(sacrificePensionPct) >= 0 &&
    Number(sacrificePensionPct) <= 100 &&
    Number(evAnnualSacrifice) >= 0 &&
    Number(evListPrice) >= 0;

  const comparison = useMemo(() => {
    if (!valid) return null;
    const baseSalaryPence = poundsToPence(Number(annualSalary));

    const baseline = calculateEmployeePayroll({
      annualGrossSalaryPence: baseSalaryPence,
      region,
      pensionMethod: 'none',
    });

    const sacrificed =
      scenario === 'pension'
        ? calculateEmployeePayroll({
            annualGrossSalaryPence: baseSalaryPence,
            region,
            pensionMethod: 'salary-sacrifice',
            employeePensionPercent: Number(sacrificePensionPct),
          })
        : calculateEmployeePayroll({
            annualGrossSalaryPence: baseSalaryPence,
            region,
            pensionMethod: 'none',
            evSalarySacrificeAnnualPence: poundsToPence(Number(evAnnualSacrifice)),
            evListPricePence: poundsToPence(Number(evListPrice)),
          });

    const taxSaved = Math.max(0, baseline.incomeTaxAnnualPence - sacrificed.incomeTaxAnnualPence);
    const employeeNiSaved = Math.max(
      0,
      baseline.employeeNiAnnualPence - sacrificed.employeeNiAnnualPence,
    );
    const employerNiSaved = Math.max(
      0,
      baseline.employerNiAnnualPence - sacrificed.employerNiAnnualPence,
    );
    const netPayCost = Math.max(
      0,
      baseline.netTakeHomeAnnualPence - sacrificed.netTakeHomeAnnualPence,
    );

    return {
      baseline,
      sacrificed,
      taxSaved,
      employeeNiSaved,
      employerNiSaved,
      netPayCost,
    };
  }, [valid, scenario, annualSalary, sacrificePensionPct, evAnnualSacrifice, evListPrice, region]);

  function handleReset() {
    setScenario('pension');
    setAnnualSalary('55000');
    setSacrificePensionPct('8');
    setEvAnnualSacrifice('6000');
    setEvListPrice('40000');
    setRegion('rUK');
  }

  return (
    <TwoColumnCalculatorGrid
      form={
        <form onSubmit={(e) => e.preventDefault()} className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
          <FormHeaderBar onReset={handleReset} />
          <SegmentedToggle
            label="Salary sacrifice scenario"
            value={scenario}
            onChange={setScenario}
            options={[
              { value: 'pension', label: 'Pension Sacrifice' },
              { value: 'ev', label: 'EV Car Scheme (4% BIK)' },
            ]}
          />
          <NumberInputField
            id="ss-salary"
            label="Current annual gross salary"
            prefix="£"
            value={annualSalary}
            onChange={setAnnualSalary}
          />
          {scenario === 'pension' ? (
            <NumberInputField
              id="ss-pension-pct"
              label="Sacrificed pension percentage"
              suffix="%"
              value={sacrificePensionPct}
              onChange={setSacrificePensionPct}
            />
          ) : (
            <>
              <NumberInputField
                id="ss-ev-annual"
                label="Annual gross EV lease sacrifice"
                prefix="£"
                value={evAnnualSacrifice}
                onChange={setEvAnnualSacrifice}
              />
              <NumberInputField
                id="ss-ev-p11d"
                label="EV P11D list price"
                prefix="£"
                value={evListPrice}
                onChange={setEvListPrice}
                hint="2026/27 zero-emission EV Benefit-in-Kind rate is 4%."
              />
            </>
          )}
          <SegmentedToggle
            label="Tax region"
            value={region}
            onChange={setRegion}
            options={[
              { value: 'rUK', label: 'England, Wales & NI' },
              { value: 'scotland', label: 'Scotland' },
            ]}
          />
        </form>
      }
      results={
        comparison ? (
          <ResultPanel
            title={
              scenario === 'pension'
                ? 'Pension Salary Sacrifice Impact'
                : 'Electric Vehicle (EV) Salary Sacrifice Impact'
            }
            warnings={comparison.sacrificed.warnings}
            headlines={[
              {
                label: 'Net Take-Home Reduction (Actual Cost)',
                value: formatPenceAsGbp(comparison.netPayCost),
                sublabel: `Monthly cost: ${formatPenceAsGbp(Math.round(comparison.netPayCost / 12))}`,
                highlight: true,
              },
              {
                label: 'Total Employee Tax + NI Saved',
                value: formatPenceAsGbp(comparison.taxSaved + comparison.employeeNiSaved),
                sublabel: `Employer NI saved: ${formatPenceAsGbp(comparison.employerNiSaved)}`,
              },
            ]}
            rows={[
              { label: 'Gross sacrifice amount', value: formatPenceAsGbp(comparison.sacrificed.salarySacrificeTotalPence) },
              ...(scenario === 'ev'
                ? [
                    {
                      label: 'EV Benefit-in-Kind taxable value (4%)',
                      value: formatPenceAsGbp(comparison.sacrificed.evBikTaxableBenefitPence),
                    },
                  ]
                : []),
              { label: 'Employee Income Tax saved (net of BIK)', value: formatPenceAsGbp(comparison.taxSaved) },
              { label: 'Employee NI saved', value: formatPenceAsGbp(comparison.employeeNiSaved) },
              { label: 'Employer NI saved (15%)', value: formatPenceAsGbp(comparison.employerNiSaved) },
              { label: 'Net annual take-home after sacrifice', value: formatPenceAsGbp(comparison.sacrificed.netTakeHomeAnnualPence), emphasis: 'total' },
            ]}
          />
        ) : (
          <ResultPanel title="Salary Sacrifice" headlines={[]} emptyMessage="Enter valid positive figures." />
        )
      }
    />
  );
}

export function WorkplacePensionCalculatorForm() {
  const [salary, setSalary] = useState('35000');
  const [empPct, setEmpPct] = useState('5');
  const [erPct, setErPct] = useState('3');
  const [basis, setBasis] = useState<PensionBaseBasis>('qualifying-earnings');

  const valid = Number(salary) >= 0 && Number(empPct) >= 0 && Number(erPct) >= 0;

  const result = useMemo(() => {
    if (!valid) return null;
    return calculateEmployeePayroll({
      annualGrossSalaryPence: poundsToPence(Number(salary)),
      region: 'rUK',
      pensionMethod: 'relief-at-source',
      pensionBasis: basis,
      employeePensionPercent: Number(empPct),
      employerPensionPercent: Number(erPct),
    });
  }, [valid, salary, empPct, erPct, basis]);

  function handleReset() {
    setSalary('35000');
    setEmpPct('5');
    setErPct('3');
    setBasis('qualifying-earnings');
  }

  return (
    <TwoColumnCalculatorGrid
      form={
        <form onSubmit={(e) => e.preventDefault()} className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
          <FormHeaderBar onReset={handleReset} />
          <NumberInputField id="wp-salary" label="Annual gross salary" prefix="£" value={salary} onChange={setSalary} />
          <SegmentedToggle
            label="Pensionable earnings basis"
            value={basis}
            onChange={setBasis}
            options={[
              { value: 'qualifying-earnings', label: 'Qualifying (£6,240–£50,270)' },
              { value: 'total-salary', label: 'Total Gross Salary' },
            ]}
          />
          <NumberInputField id="wp-emp" label="Employee contribution (gross %)" suffix="%" value={empPct} onChange={setEmpPct} />
          <NumberInputField id="wp-er" label="Employer contribution (%)" suffix="%" value={erPct} onChange={setErPct} />
        </form>
      }
      results={
        result ? (
          <ResultPanel
            title="Workplace Pension Contributions (2026/27)"
            subtitle={`Basis: ${basis === 'qualifying-earnings' ? 'Qualifying earnings (£6,240–£50,270)' : 'Total gross salary'}`}
            headlines={[
              {
                label: 'Total Annual Pension Pot Addition',
                value: formatPenceAsGbp(result.totalPensionPotContributionPence),
                sublabel: `Monthly into pot: ${formatPenceAsGbp(Math.round(result.totalPensionPotContributionPence / 12))}`,
                highlight: true,
              },
              {
                label: 'Your Out-of-Pocket Net Cost',
                value: formatPenceAsGbp(result.employeePensionNetOutOfPocketPence),
                sublabel: `Includes ${formatPenceAsGbp(result.employeePensionTaxReliefAtSourcePence)} basic-rate relief`,
              },
            ]}
            rows={[
              { label: 'Employee out-of-pocket contribution', value: formatPenceAsGbp(result.employeePensionNetOutOfPocketPence) },
              { label: '20% basic-rate tax relief added', value: formatPenceAsGbp(result.employeePensionTaxReliefAtSourcePence) },
              { label: 'Employer contribution', value: formatPenceAsGbp(result.employerPensionContributionPence) },
              { label: 'Combined annual pension pot addition', value: formatPenceAsGbp(result.totalPensionPotContributionPence), emphasis: 'total' },
            ]}
          />
        ) : (
          <ResultPanel title="Workplace Pension" headlines={[]} emptyMessage="Enter valid salary and percentage values." />
        )
      }
    />
  );
}

export function PensionTaxReliefCalculatorForm() {
  const [salary, setSalary] = useState('60000');
  const [grossContribution, setGrossContribution] = useState('5000');
  const [region, setRegion] = useState<UkTaxRegion>('rUK');

  const valid = Number(salary) >= 0 && Number(grossContribution) >= 0;

  const comparison = useMemo(() => {
    if (!valid) return null;
    const salaryPence = poundsToPence(Number(salary));
    const contribPence = poundsToPence(Number(grossContribution));

    const baseline = calculateEmployeePayroll({
      annualGrossSalaryPence: salaryPence,
      region,
      pensionMethod: 'none',
    });

    const ras = calculateEmployeePayroll({
      annualGrossSalaryPence: salaryPence,
      region,
      pensionMethod: 'relief-at-source',
      employeePensionFixedAnnualPence: contribPence,
    });

    const netPay = calculateEmployeePayroll({
      annualGrossSalaryPence: salaryPence,
      region,
      pensionMethod: 'net-pay',
      employeePensionFixedAnnualPence: contribPence,
    });

    const ss = calculateEmployeePayroll({
      annualGrossSalaryPence: salaryPence,
      region,
      pensionMethod: 'salary-sacrifice',
      employeePensionFixedAnnualPence: contribPence,
    });

    return { baseline, ras, netPay, ss, contribPence };
  }, [valid, salary, grossContribution, region]);

  function handleReset() {
    setSalary('60000');
    setGrossContribution('5000');
    setRegion('rUK');
  }

  return (
    <TwoColumnCalculatorGrid
      form={
        <form onSubmit={(e) => e.preventDefault()} className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
          <FormHeaderBar onReset={handleReset} />
          <NumberInputField id="ptr-salary" label="Annual gross salary" prefix="£" value={salary} onChange={setSalary} />
          <NumberInputField
            id="ptr-contrib"
            label="Gross annual pension contribution"
            prefix="£"
            value={grossContribution}
            onChange={setGrossContribution}
          />
          <SegmentedToggle
            label="Tax region"
            value={region}
            onChange={setRegion}
            options={[
              { value: 'rUK', label: 'England, Wales & NI' },
              { value: 'scotland', label: 'Scotland' },
            ]}
          />
        </form>
      }
      results={
        comparison ? (
          <ResultPanel
            title="Pension Tax Relief Comparison"
            subtitle={`Comparing £${Number(grossContribution).toLocaleString('en-GB')} gross pension contribution across HMRC methods`}
            headlines={[
              {
                label: 'Relief at Source Net Cost',
                value: formatPenceAsGbp(
                  comparison.baseline.netTakeHomeAnnualPence - comparison.ras.netTakeHomeAnnualPence,
                ),
                sublabel: `20% added by provider: ${formatPenceAsGbp(comparison.ras.employeePensionTaxReliefAtSourcePence)}`,
                highlight: true,
              },
              {
                label: 'Salary Sacrifice Net Cost',
                value: formatPenceAsGbp(
                  comparison.baseline.netTakeHomeAnnualPence - comparison.ss.netTakeHomeAnnualPence,
                ),
                sublabel: `Extra NI saved vs Net Pay: ${formatPenceAsGbp(comparison.netPay.employeeNiAnnualPence - comparison.ss.employeeNiAnnualPence)}`,
              },
            ]}
            rows={[
              { label: 'Gross added into pension pot', value: formatPenceAsGbp(comparison.contribPence) },
              {
                label: 'Relief at Source: Income Tax relief (20% provider + higher-rate claim)',
                value: formatPenceAsGbp(
                  comparison.ras.employeePensionTaxReliefAtSourcePence +
                    (comparison.baseline.incomeTaxAnnualPence - comparison.ras.incomeTaxAnnualPence),
                ),
              },
              {
                label: 'Net Pay arrangement: Total Income Tax saved',
                value: formatPenceAsGbp(comparison.baseline.incomeTaxAnnualPence - comparison.netPay.incomeTaxAnnualPence),
              },
              {
                label: 'Salary Sacrifice: Income Tax + Employee NI saved',
                value: formatPenceAsGbp(
                  comparison.baseline.incomeTaxAnnualPence -
                    comparison.ss.incomeTaxAnnualPence +
                    (comparison.baseline.employeeNiAnnualPence - comparison.ss.employeeNiAnnualPence),
                ),
                emphasis: 'total',
              },
            ]}
          />
        ) : (
          <ResultPanel title="Pension Tax Relief" headlines={[]} emptyMessage="Enter valid salary and contribution figures." />
        )
      }
    />
  );
}

export function PensionDrawdownCalculatorForm() {
  const [pot, setPot] = useState('250000');
  const [lumpSum, setLumpSum] = useState(true);
  const [withdrawal, setWithdrawal] = useState('15000');
  const [growth, setGrowth] = useState('4.5');
  const [fee, setFee] = useState('0.5');
  const [inflation, setInflation] = useState('2.0');
  const [years, setYears] = useState('25');
  const [region, setRegion] = useState<UkTaxRegion>('rUK');

  const valid =
    Number(pot) >= 0 &&
    Number(withdrawal) >= 0 &&
    Number(years) >= 1 &&
    Number(years) <= 50;

  const result = useMemo(() => {
    if (!valid) return null;
    return calculatePensionDrawdown({
      startingPotPence: poundsToPence(Number(pot)),
      takeTaxFreeLumpSum25Percent: lumpSum,
      annualWithdrawalGrossPence: poundsToPence(Number(withdrawal)),
      annualGrowthPercent: Number(growth),
      annualFeePercent: Number(fee),
      annualInflationPercent: Number(inflation),
      projectionYears: Number(years),
      region,
    });
  }, [valid, pot, lumpSum, withdrawal, growth, fee, inflation, years, region]);

  function handleReset() {
    setPot('250000');
    setLumpSum(true);
    setWithdrawal('15000');
    setGrowth('4.5');
    setFee('0.5');
    setInflation('2.0');
    setYears('25');
    setRegion('rUK');
  }

  return (
    <TwoColumnCalculatorGrid
      form={
        <form onSubmit={(e) => e.preventDefault()} className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-4 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)] sm:p-6">
          <FormHeaderBar onReset={handleReset} />
          <NumberInputField id="pd-pot" label="Starting pension pot" prefix="£" value={pot} onChange={setPot} />
          <CheckboxField
            id="pd-lump"
            label="Take 25% tax-free lump sum upfront"
            checked={lumpSum}
            onChange={setLumpSum}
          />
          <NumberInputField
            id="pd-withdrawal"
            label="Initial annual gross drawdown"
            prefix="£"
            value={withdrawal}
            onChange={setWithdrawal}
          />
          <NumberInputField id="pd-growth" label="Assumed annual investment growth" suffix="%" value={growth} onChange={setGrowth} />
          <NumberInputField id="pd-fee" label="Annual platform/fund charge" suffix="%" value={fee} onChange={setFee} />
          <NumberInputField id="pd-inf" label="Annual withdrawal inflation" suffix="%" value={inflation} onChange={setInflation} />
          <NumberInputField id="pd-years" label="Projection horizon (years)" value={years} onChange={setYears} min={1} max={50} />
          <SegmentedToggle
            label="Tax region"
            value={region}
            onChange={setRegion}
            options={[
              { value: 'rUK', label: 'England, Wales & NI' },
              { value: 'scotland', label: 'Scotland' },
            ]}
          />
        </form>
      }
      results={
        result ? (
          <ResultPanel
            title="Illustrative Pension Drawdown Projection"
            subtitle="Illustrative estimate only — investment returns and tax rules are not guaranteed"
            headlines={[
              {
                label: 'Pot Remaining After Horizon',
                value: formatPenceAsGbp(result.finalRemainingBalancePence),
                sublabel:
                  result.yearsBeforeDepletion !== null
                    ? `Pot depletes in Year ${result.yearsBeforeDepletion}`
                    : `Lasts full ${result.schedule.length}-year projection`,
                highlight: true,
              },
              {
                label: '25% Tax-Free Lump Sum',
                value: formatPenceAsGbp(result.taxFreeLumpSumPence),
                sublabel: `Drawdown pot: ${formatPenceAsGbp(result.initialDrawdownPotPence)}`,
              },
            ]}
            rows={[
              { label: 'Initial drawdown pot (after lump sum)', value: formatPenceAsGbp(result.initialDrawdownPotPence) },
              { label: 'Total gross withdrawals taken', value: formatPenceAsGbp(result.totalGrossWithdrawnPence) },
              { label: 'Estimated Income Tax on withdrawals', value: `-${formatPenceAsGbp(result.totalEstimatedTaxPence)}` },
              { label: 'Total estimated net drawdown income', value: formatPenceAsGbp(result.totalNetWithdrawnPence) },
              { label: `Projected balance after ${result.schedule.length} yrs`, value: formatPenceAsGbp(result.finalRemainingBalancePence), emphasis: 'total' },
            ]}
            notes={[
              'Assumes no State Pension or other taxable income unless added manually; if you also receive the State Pension (£12,547.60/yr in 2026/27), most of your Personal Allowance may already be used.',
            ]}
          />
        ) : (
          <ResultPanel title="Pension Drawdown" headlines={[]} emptyMessage="Enter valid projection figures." />
        )
      }
    />
  );
}
