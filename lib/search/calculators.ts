import { CALCULATORS, type CalculatorDefinition, type CategorySlug } from '@/data/routes';
import { KEYWORD_MAP } from '@/data/seo/keywords';

export interface SearchCalculatorsOptions {
  query?: string;
  category?: CategorySlug | 'all';
  includeOptional?: boolean;
}

export function searchCalculators({
  query = '',
  category = 'all',
  includeOptional = true,
}: SearchCalculatorsOptions): CalculatorDefinition[] {
  const normalizedQuery = query.trim().toLowerCase();

  return CALCULATORS.filter((calc) => {
    if (!includeOptional && calc.status !== 'active') {
      return false;
    }

    if (category !== 'all' && !calc.categories.includes(category)) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const kw = KEYWORD_MAP[calc.id];
    const haystack = [
      calc.name,
      calc.shortName,
      calc.summary,
      kw?.primaryKeyword ?? '',
      ...(kw?.secondaryKeywords ?? []),
      ...(kw?.supportingKeywords ?? []),
      ...(kw?.questionKeywords ?? []),
    ]
      .join(' ')
      .toLowerCase();

    const terms = normalizedQuery.split(/\s+/).filter(Boolean);
    return terms.every((term) => haystack.includes(term));
  });
}
