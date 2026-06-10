import { Link } from '@inertiajs/react';
import { Paginated } from '@/types';

interface PaginationProps {
    paginator: Paginated<unknown> | null | undefined;
}

function decodeLabel(label: string): string {
    return label
        .replace(/&laquo;/g, '«')
        .replace(/&raquo;/g, '»')
        .replace(/&nbsp;/g, ' ');
}

export default function Pagination({ paginator }: PaginationProps) {
    if (!paginator || paginator.last_page <= 1) {
        return null;
    }

    const { links, from, to, total } = paginator;

    return (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-4 py-4 border-t border-gray-200 bg-gray-50">
            <p className="text-sm text-gray-600">
                {from != null && to != null
                    ? `Menampilkan ${from}–${to} dari ${total}`
                    : `Total ${total} data`}
            </p>
            <nav className="flex flex-wrap items-center justify-center gap-1" aria-label="Pagination">
                {links.map((link, index) => {
                    const label = decodeLabel(link.label);
                    const isEllipsis = label === '...';

                    if (isEllipsis) {
                        return (
                            <span
                                key={`ellipsis-${index}`}
                                className="px-3 py-2 text-sm text-gray-400"
                            >
                                …
                            </span>
                        );
                    }

                    if (!link.url) {
                        return (
                            <span
                                key={`disabled-${index}`}
                                className={`px-3 py-2 text-sm rounded-lg ${
                                    link.active
                                        ? 'bg-primary text-white font-semibold'
                                        : 'text-gray-400 cursor-not-allowed'
                                }`}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                            />
                        );
                    }

                    return (
                        <Link
                            key={`page-${index}-${link.label}`}
                            href={link.url}
                            preserveState
                            preserveScroll
                            className={`px-3 py-2 text-sm rounded-lg transition-colors ${
                                link.active
                                    ? 'bg-primary text-white font-semibold'
                                    : 'text-gray-700 hover:bg-gray-200'
                            }`}
                            dangerouslySetInnerHTML={{ __html: link.label }}
                        />
                    );
                })}
            </nav>
        </div>
    );
}
