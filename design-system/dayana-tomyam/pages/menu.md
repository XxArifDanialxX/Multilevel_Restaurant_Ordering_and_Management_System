# Menu page — category hierarchy

The two sticky tab rows under search form one hierarchy. The selected red main-category pill has a downward red pointer that meets a white panel containing only that category's subcategories. A quiet "Pilihan {kategori}" label inside the panel reinforces the relationship.

The subcategory row uses text-first neutral chips without emoji. The selected chip uses the soft red `chip-brand` background and foreground tokens; all other chips use the paper-muted surface. Use modest corner radii (8 px panel, 6 px chips) to keep this row visually quieter than the main-category tabs.

Keep both rows horizontally scrollable without page overflow. The subcategory row supports touch panning and has visible previous/next buttons for pointer users. Reset the subcategory row to the start when the main category changes, and bring the selected main pill into view. The pointer stays attached to that pill while scrolling. Both rows keep touch targets at least 44 px tall; reduced-motion users get instant scrolling.

This page-specific treatment takes precedence over the plain pill-row layout in `MASTER.md`. All other menu colors, typography, and layout rules remain as defined there.
