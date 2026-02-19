"use client";

import PageRow from "./PageRow";

interface Page {
  id: string;
  page_number: number | null;
  image_url: string;
  qr_slug: string | null;
  created_at: string;
}

interface PageListProps {
  pages: Page[];
  selectedIds: Set<string>;
  onSelect: (id: string, checked: boolean) => void;
}

export default function PageList({
  pages,
  selectedIds,
  onSelect,
}: PageListProps) {
  return (
    <div className="space-y-3">
      {pages.map((page) => (
        <PageRow
          key={page.id}
          page={page}
          isSelected={selectedIds.has(page.id)}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}
