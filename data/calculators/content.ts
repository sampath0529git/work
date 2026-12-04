import type { CalculatorContentSpec } from '@/components/calculators/CalculatorPageLayout';
import { buildSalaryAndTaxContent } from './contentSalaryTax';
import { buildPensionAndEmploymentContent } from './contentPensionEmployment';

export function getCalculatorContent(id: string): CalculatorContentSpec | undefined {
  const all: Record<string, CalculatorContentSpec> = {
    ...buildSalaryAndTaxContent(),
    ...buildPensionAndEmploymentContent(),
  };
  return all[id];
}
