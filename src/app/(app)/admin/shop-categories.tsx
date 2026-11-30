import Ionicons from "@expo/vector-icons/Ionicons";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { api } from "@/convex/_generated/api";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { AdminGrid, adminPage } from "@/components/admin-grid";
import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { CategoryArt } from "@/components/category-art";
import { confirm } from "@/lib/confirm";
import { errorMessage } from "@/lib/errors";
import { colors, fonts, radius, space } from "@/theme";

const TINTS = ["#FDE7D9", "#E6F4F1", "#E3EEFB", "#FCE7F1", "#E8F5E9", "#FDF2E1", "#EFE9E1"];

type Shop = Doc<"shops">;
type Section = Doc<"categories">;

export default function AdminShopCategories() {
  const categories = useQuery(api.shopCategories.adminList);
  const sections = useQuery(api.catalog.categories);
  const shops = useQuery(api.adminCatalog.allShops);

  if (categories === undefined || sections === undefined || shops === undefined) {
    return <ActivityIndicator style={styles.loading} color={colors.primary} />;
  }

  return (
    <ScrollView contentContainerStyle={[styles.content, adminPage]}>
      <AppText tone="muted">
        أقسام صفحة المحلات منفصلة عن أقسام الصفحة الرئيسية. كل قسم هنا تختار له القسم الرئيسي اللي يظهر تحته،
        والمحلات اللي تظهر عند اختياره.
      </AppText>
      {sections.length === 0 ? (
        <AppText tone="danger">أضف قسمًا رئيسيًا أولًا من صفحة «الأقسام».</AppText>
      ) : (
        <>
          <AddShopCategoryForm sections={sections} shops={shops} />
          <AdminGrid>
            {categories.map((category) => (
              <ShopCategoryCard
                key={category._id}
                category={category}
                sections={sections}
                shops={shops}
              />
            ))}
          </AdminGrid>
          {categories.length === 0 ? (
            <AppText tone="muted" style={styles.empty}>
              لا توجد أقسام محلات بعد — أضف أول واحد من الأعلى.
            </AppText>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

function AddShopCategoryForm({ sections, shops }: { sections: Section[]; shops: Shop[] }) {
  const create = useMutation(api.shopCategories.create);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("");
  const [tint, setTint] = useState(TINTS[0]);
  const [sectionId, setSectionId] = useState<Id<"categories">>(sections[0]._id);
  const [shopIds, setShopIds] = useState<Set<Id<"shops">>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const canSubmit = name.trim().length > 0 && emoji.trim().length > 0 && !saving;

  function changeSection(next: Id<"categories">) {
    setSectionId(next);
    // A shop belongs to one section, so switching sections clears the selection.
    setShopIds(new Set());
  }

  function toggleShop(shopId: Id<"shops">) {
    setShopIds((current) => {
      const next = new Set(current);
      if (next.has(shopId)) next.delete(shopId);
      else next.add(shopId);
      return next;
    });
  }

  async function add() {
    setError(null);
    setSaving(true);
    try {
      await create({
        name: name.trim(),
        emoji: emoji.trim(),
        tint,
        sectionId,
        shopIds: [...shopIds],
      });
      setName("");
      setEmoji("");
      setShopIds(new Set());
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.formCard}>
      <AppText variant="subtitle">إضافة قسم محلات</AppText>
      <View style={styles.formRow}>
        <TextInput
          accessibilityLabel="اسم قسم المحلات"
          placeholder="اسم القسم (مثال: Pizza)"
          placeholderTextColor={colors.placeholder}
          value={name}
          onChangeText={setName}
          style={[styles.input, styles.nameInput]}
        />
        <TextInput
          accessibilityLabel="رمز قسم المحلات"
          placeholder="🍕"
          placeholderTextColor={colors.placeholder}
          value={emoji}
          onChangeText={setEmoji}
          maxLength={8}
          style={[styles.input, styles.emojiInput]}
        />
      </View>
      <TintChips tint={tint} onSelect={setTint} />
      <AppText variant="caption" tone="muted">
        القسم الرئيسي (الذي يظهر في الصفحة الرئيسية)
      </AppText>
      <SectionChips sections={sections} selected={sectionId} onSelect={changeSection} />
      <AppText variant="caption" tone="muted">
        المحلات الظاهرة تحت هذا القسم
      </AppText>
      <ShopChips shops={shops} sectionId={sectionId} selected={shopIds} onToggle={toggleShop} />
      {error ? <AppText tone="danger">{error}</AppText> : null}
      <Button label="إضافة القسم" loading={saving} disabled={!canSubmit} onPress={() => void add()} />
    </View>
  );
}

function ShopCategoryCard({
  category,
  sections,
  shops,
}: {
  category: Doc<"shopCategories"> & { sectionName: string; shops: { _id: Id<"shops">; name: string }[] };
  sections: Section[];
  shops: Shop[];
}) {
  const update = useMutation(api.shopCategories.update);
  const remove = useMutation(api.shopCategories.remove);
  const [name, setName] = useState(category.name);
  const [emoji, setEmoji] = useState(category.emoji);
  const [tint, setTint] = useState(category.tint);
  const [sectionId, setSectionId] = useState<Id<"categories">>(category.sectionId);
  const [shopIds, setShopIds] = useState<Set<Id<"shops">>>(
    () => new Set(category.shops.map((shop) => shop._id)),
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const initialShops = category.shops
    .map((shop) => shop._id)
    .sort()
    .join(",");
  const selectedShops = [...shopIds].sort().join(",");
  const changed =
    name.trim() !== category.name ||
    emoji.trim() !== category.emoji ||
    tint !== category.tint ||
    sectionId !== category.sectionId ||
    selectedShops !== initialShops;

  function changeSection(next: Id<"categories">) {
    setSectionId(next);
    setShopIds(new Set());
  }

  function toggleShop(shopId: Id<"shops">) {
    setShopIds((current) => {
      const next = new Set(current);
      if (next.has(shopId)) next.delete(shopId);
      else next.add(shopId);
      return next;
    });
  }

  async function save() {
    setError(null);
    setSaving(true);
    try {
      await update({
        shopCategoryId: category._id,
        name: name.trim(),
        emoji: emoji.trim(),
        tint,
        sectionId,
        shopIds: [...shopIds],
      });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  async function destroy() {
    const ok = await confirm({
      title: "حذف قسم المحلات",
      message: `سيتم حذف "${category.name}" من صفحة المحلات.`,
      confirmLabel: "حذف",
    });
    if (!ok) return;
    setError(null);
    setDeleting(true);
    try {
      await remove({ shopCategoryId: category._id });
    } catch (e) {
      setError(errorMessage(e));
      setDeleting(false);
    }
  }

  return (
    <View style={[styles.card, { borderTopColor: tint || colors.border }]}>
      <View style={styles.row}>
        <View style={[styles.preview, { backgroundColor: tint || "#F8F1E7" }]}>
          <CategoryArt name={category.name} emoji={category.emoji} size={30} />
        </View>
        <TextInput
          accessibilityLabel={`اسم ${category.name}`}
          value={name}
          onChangeText={setName}
          style={[styles.input, styles.nameInput]}
        />
        <TextInput
          accessibilityLabel={`رمز ${category.name}`}
          value={emoji}
          onChangeText={setEmoji}
          maxLength={8}
          style={[styles.input, styles.emojiInput]}
        />
      </View>
      <TintChips tint={tint} onSelect={setTint} />
      <AppText variant="caption" tone="muted">
        القسم الرئيسي
      </AppText>
      <SectionChips sections={sections} selected={sectionId} onSelect={changeSection} />
      <AppText variant="caption" tone="muted">
        المحلات ({shopIds.size})
      </AppText>
      <ShopChips shops={shops} sectionId={sectionId} selected={shopIds} onToggle={toggleShop} />
      {error ? <AppText tone="danger">{error}</AppText> : null}
      <View style={styles.actions}>
        {changed ? (
          <Button
            kind="secondary"
            label="حفظ التعديل"
            loading={saving}
            disabled={name.trim().length === 0 || emoji.trim().length === 0}
            onPress={() => void save()}
            style={styles.actionButton}
          />
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`حذف ${category.name}`}
          disabled={deleting}
          onPress={() => void destroy()}
          style={[styles.deleteButton, deleting && styles.disabled]}>
          {deleting ? (
            <ActivityIndicator size="small" color={colors.danger} />
          ) : (
            <Ionicons name="trash-outline" size={20} color={colors.danger} />
          )}
        </Pressable>
      </View>
    </View>
  );
}

function TintChips({ tint, onSelect }: { tint: string; onSelect: (tint: string) => void }) {
  return (
    <View style={styles.chipRow}>
      <AppText variant="caption" tone="muted">
        اللون
      </AppText>
      {TINTS.map((color) => (
        <Pressable
          key={color}
          accessibilityRole="button"
          accessibilityState={{ selected: tint === color }}
          accessibilityLabel={`لون ${color}`}
          onPress={() => onSelect(color)}
          style={[styles.tintChip, { backgroundColor: color }, tint === color && styles.tintChipOn]}
        />
      ))}
    </View>
  );
}

function SectionChips({
  sections,
  selected,
  onSelect,
}: {
  sections: Section[];
  selected: Id<"categories">;
  onSelect: (sectionId: Id<"categories">) => void;
}) {
  return (
    <View style={styles.chipRow}>
      {sections.map((section) => {
        const isSelected = section._id === selected;
        return (
          <Pressable
            key={section._id}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            onPress={() => onSelect(section._id)}
            style={[styles.pill, isSelected && styles.pillOn]}>
            <AppText variant="caption" style={isSelected ? styles.pillTextOn : undefined}>
              {section.name}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

function ShopChips({
  shops,
  sectionId,
  selected,
  onToggle,
}: {
  shops: Shop[];
  sectionId: Id<"categories">;
  selected: Set<Id<"shops">>;
  onToggle: (shopId: Id<"shops">) => void;
}) {
  const sectionShops = shops.filter((shop) => shop.categoryId === sectionId);
  if (sectionShops.length === 0) {
    return (
      <AppText variant="caption" tone="muted">
        لا توجد محلات في هذا القسم الرئيسي.
      </AppText>
    );
  }
  return (
    <View style={styles.chipRow}>
      {sectionShops.map((shop) => {
        const isSelected = selected.has(shop._id);
        return (
          <Pressable
            key={shop._id}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            onPress={() => onToggle(shop._id)}
            style={[styles.pill, isSelected && styles.pillOn]}>
            <AppText variant="caption" style={isSelected ? styles.pillTextOn : undefined}>
              {shop.name}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { marginTop: space.xxl },
  content: { padding: space.lg, gap: space.md },
  empty: { textAlign: "center", marginTop: space.md },
  formCard: {
    gap: space.sm,
    padding: space.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  formRow: { flexDirection: "row", alignItems: "center", gap: space.sm },
  row: { flexDirection: "row", alignItems: "center", gap: space.sm },
  input: {
    minHeight: 44,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: space.md,
    fontFamily: fonts.semibold,
    fontSize: 15,
    color: colors.ink,
    textAlign: "right",
  },
  nameInput: { flex: 1 },
  emojiInput: { width: 64, textAlign: "center", fontSize: 20 },
  chipRow: { flexDirection: "row", alignItems: "center", gap: space.sm, flexWrap: "wrap" },
  tintChip: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: "transparent",
  },
  tintChipOn: { borderColor: colors.ink },
  pill: {
    minHeight: 34,
    justifyContent: "center",
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pillOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  pillTextOn: { color: colors.onPrimary, fontFamily: fonts.bold },
  card: {
    flexGrow: 1,
    gap: space.sm,
    padding: space.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderTopWidth: 4,
  },
  preview: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  actions: { flexDirection: "row", alignItems: "center", gap: space.sm },
  actionButton: { flex: 1, minHeight: 44 },
  deleteButton: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: colors.border,
  },
  disabled: { opacity: 0.5 },
});
