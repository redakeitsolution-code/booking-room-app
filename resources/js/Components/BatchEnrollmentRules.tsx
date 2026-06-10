import { getBatchEnrollmentRules, BatchRulesInput } from '@/utils/batchEnrollmentRules';

interface BatchEnrollmentRulesProps {
    batch: BatchRulesInput;
    compact?: boolean;
}

export default function BatchEnrollmentRules({ batch, compact = false }: BatchEnrollmentRulesProps) {
    const rules = getBatchEnrollmentRules(batch);

    return (
        <div className={compact ? 'mt-2' : 'mt-3'}>
            <p className={`font-semibold text-gray-700 ${compact ? 'text-xs' : 'text-sm'}`}>Aturan pendaftaran:</p>
            <ul className={`mt-1 space-y-1 text-gray-600 ${compact ? 'text-xs' : 'text-sm'}`}>
                {rules.map((rule) => (
                    <li key={rule} className="flex gap-2">
                        <span className="text-primary shrink-0" aria-hidden>
                            •
                        </span>
                        <span>{rule}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}
