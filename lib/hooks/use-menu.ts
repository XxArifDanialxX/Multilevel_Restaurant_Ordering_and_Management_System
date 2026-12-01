import useSWR from "swr";

export type MenuCategory = {
  id: number;
  slug: string;
  name: string;
  sortOrder: number;
};

export type MenuCategoryItem = {
  id: number;
  categoryId: number;
  name: string;
  description: string | null;
  priceCents: number;
  imageUrl: string | null;
  subCategory: string | null;
};

export type ActiveTable = { id: number; tableNumber: number };

export type MenuResponse = {
  categories: MenuCategory[];
  menuItems: MenuCategoryItem[];
  tables: ActiveTable[];
};

export const fetcher = (url: string) =>
  fetch(url).then(async (res) => {
    if (!res.ok) throw new Error(`request_failed_${res.status}`);
    return res.json();
  });

/** Menu availability refreshes while customers browse. */
export function useMenu(onSuccess?: (data: MenuResponse) => void) {
  return useSWR<MenuResponse>("/api/menu", fetcher, {
    revalidateOnFocus: true,
    refreshInterval: 15_000,
    refreshWhenHidden: false,
    dedupingInterval: 5_000,
    onSuccess,
  });
}
