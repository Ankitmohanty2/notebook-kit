"use client";

import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUiStore } from "@/lib/storage/prefs-store";

export function SearchButton({ label = "Search tools" }: { label?: string }) {
  const openSearch = useUiStore((s) => s.openSearch);
  return (
    <Button variant="accent" onClick={openSearch} data-cat="text">
      <Search className="size-4" aria-hidden="true" />
      {label}
    </Button>
  );
}
