export interface BatchRulesInput {
    allow_cross_batch_duplicate: boolean;
    allow_cross_event_enrollment: boolean;
}

export function getBatchEnrollmentRules(batch: BatchRulesInput): string[] {
    const rules: string[] = [];

    rules.push(
        batch.allow_cross_batch_duplicate
            ? 'Boleh mendaftar di lebih dari satu kelas dalam program ini'
            : 'Hanya boleh terdaftar di satu kelas dalam program ini',
    );

    rules.push(
        batch.allow_cross_event_enrollment
            ? 'Boleh mendaftar meski masih terdaftar di program lain'
            : 'Tidak boleh mendaftar jika masih aktif di program lain',
    );

    return rules;
}
