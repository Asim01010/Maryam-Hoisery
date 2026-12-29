// Composes every filter group. Used by the desktop sidebar and the mobile drawer.
import { FilterSection, CheckList, RadioList, SizeGrid, ColorSwatches, PriceRange, Stars } from "./FilterControls";
import { GENDERS, CATEGORIES, SIZE_GROUPS, COLORS, AVAILABILITY, STOCK_AGE, COLLECTIONS, DISCOUNTS, BRANDS, FABRICS, PRICE_MAX } from "../data/filterOptions";

const FilterSidebar = ({ filters: f, toggle, setField }) => {
  const subOptions = f.categories.flatMap((c) => CATEGORIES[c] || []);
  const priceActive = f.price[0] != null || f.price[1] != null ? 1 : 0;

  return (
    <div>
      <FilterSection title="Gender" count={f.genders.length}>
        <CheckList options={GENDERS} selected={f.genders} onToggle={(v) => toggle("genders", v)} />
        <p className="mt-3 text-xs text-gray-500">Men and Women also include Unisex styles.</p>
      </FilterSection>

      <FilterSection title="Category" count={f.categories.length + f.subcategories.length}>
        <CheckList scroll options={Object.keys(CATEGORIES)} selected={f.categories} onToggle={(v) => toggle("categories", v)} />
        {subOptions.length > 0 && (
          <div className="mt-4 pt-4 border-t border-dashed border-gray-200">
            <p className="text-xs text-gray-500 mb-2.5">Subcategories</p>
            <CheckList options={subOptions} selected={f.subcategories} onToggle={(v) => toggle("subcategories", v)} />
          </div>
        )}
      </FilterSection>

      <FilterSection title="Size" count={f.sizes.length}>
        <SizeGrid groups={SIZE_GROUPS} selected={f.sizes} onToggle={(v) => toggle("sizes", v)} />
      </FilterSection>

      <FilterSection title="Color" count={f.colors.length}>
        <ColorSwatches colors={COLORS} selected={f.colors} onToggle={(v) => toggle("colors", v)} />
      </FilterSection>

      <FilterSection title="Price (PKR)" count={priceActive}>
        <PriceRange key={`${f.price[0]}-${f.price[1]}`} max={PRICE_MAX} applied={f.price} onApply={(p) => setField("price", p)} />
      </FilterSection>

      <FilterSection title="Availability" count={f.availability.length}>
        <CheckList options={AVAILABILITY} selected={f.availability} onToggle={(v) => toggle("availability", v)} />
      </FilterSection>

      <FilterSection title="Stock Status" count={f.stockAge.length} defaultOpen={false}>
        <CheckList options={STOCK_AGE} selected={f.stockAge} onToggle={(v) => toggle("stockAge", v)} />
      </FilterSection>

      <FilterSection title="Collection" count={f.collections.length}>
        <CheckList options={COLLECTIONS} selected={f.collections} onToggle={(v) => toggle("collections", v)} />
      </FilterSection>

      <FilterSection title="Discount" count={f.discount ? 1 : 0} defaultOpen={false}>
        <RadioList options={DISCOUNTS} value={f.discount} onChange={(v) => setField("discount", v)} renderLabel={(d) => `${d}% or more`} />
      </FilterSection>

      <FilterSection title="Brand" count={f.brands.length} defaultOpen={false}>
        <CheckList options={BRANDS} selected={f.brands} onToggle={(v) => toggle("brands", v)} />
      </FilterSection>

      <FilterSection title="Fabric / Material" count={f.fabrics.length} defaultOpen={false}>
        <CheckList scroll options={FABRICS} selected={f.fabrics} onToggle={(v) => toggle("fabrics", v)} />
      </FilterSection>

      <FilterSection title="Customer Rating" count={f.rating ? 1 : 0} defaultOpen={false}>
        <RadioList options={[5, 4, 3, 2, 1]} value={f.rating} onChange={(v) => setField("rating", v)}
          renderLabel={(r) => <span className="flex items-center gap-2"><Stars value={r} />{r === 5 ? "5 stars" : `${r} & above`}</span>} />
      </FilterSection>
    </div>
  );
};

export default FilterSidebar;
