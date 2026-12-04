import Ionicons from "@expo/vector-icons/Ionicons";
import { useQuery } from "convex/react";
import { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { colors, fonts, radius, space } from "@/theme";
import { AppText } from "./app-text";
import { CategoryArt } from "./category-art";

// Input-style category selector for a section's shops page. It replaces the
// horizontal circles strip: tapping the field opens a searchable sheet with
// this section's shop categories, and "كل الأقسام" clears the filter.
export function ShopCategoryPicker({
  sectionSlug,
  active,
  onSelect,
}: {
  sectionSlug: string;
  active?: string;
  onSelect: (category: Doc<"shopCategories"> | null) => void;
}) {
  const categories = useQuery(api.shopCategories.listBySectionSlug, { sectionSlug });
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const insets = useSafeAreaInsets();

  const filtered = useMemo(() => {
    if (!categories) return [];
    const q = query.trim().toLowerCase();
    return q ? categories.filter((row) => row.name.toLowerCase().includes(q)) : categories;
  }, [categories, query]);

  if (categories === undefined || categories.length === 0) return null;

  const activeCategory = categories.find((row) => active === row.slug || active === row._id);

  function close() {
    setOpen(false);
    setQuery("");
  }

  function choose(category: Doc<"shopCategories"> | null) {
    onSelect(category);
    close();
  }

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="اختيار القسم"
        onPress={() => setOpen(true)}
        style={styles.field}>
        <Ionicons name="grid-outline" size={18} color={colors.muted} />
        <AppText numberOfLines={1} style={styles.fieldText}>
          {activeCategory?.name ?? "كل الأقسام"}
        </AppText>
        <Ionicons name="chevron-down" size={18} color={colors.muted} />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
        <View style={styles.backdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            accessibilityLabel="إغلاق اختيار القسم"
            onPress={close}
          />
          <View style={[styles.sheet, { paddingBottom: insets.bottom + space.md }]}>
            <View style={styles.handle} />
            <AppText variant="subtitle" style={styles.sheetTitle}>
              اختر القسم
            </AppText>
            <View style={styles.search}>
              <Ionicons name="search" size={18} color={colors.muted} />
              <TextInput
                accessibilityLabel="ابحث عن قسم"
                placeholder="ابحث عن قسم"
                placeholderTextColor={colors.muted}
                value={query}
                onChangeText={setQuery}
                style={styles.searchInput}
              />
            </View>
            <ScrollView
              style={styles.list}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              <Option label="كل الأقسام" selected={!activeCategory} onPress={() => choose(null)} />
              {filtered.map((category) => (
                <Option
                  key={category._id}
                  label={category.name}
                  emoji={category.emoji}
                  tint={category.tint}
                  selected={active === category.slug || active === category._id}
                  onPress={() => choose(category)}
                />
              ))}
              {filtered.length === 0 ? (
                <AppText tone="muted" style={styles.empty}>
                  لا توجد أقسام مطابقة
                </AppText>
              ) : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

function Option({
  label,
  emoji,
  tint,
  selected,
  onPress,
}: {
  label: string;
  emoji?: string;
  tint?: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.option, selected && styles.optionOn]}>
      <View style={[styles.optionIcon, { backgroundColor: tint || "#F1EAE1" }]}>
        {emoji ? (
          <CategoryArt name={label} emoji={emoji} size={26} />
        ) : (
          <Ionicons name="grid-outline" size={16} color={colors.ink} />
        )}
      </View>
      <AppText numberOfLines={1} style={styles.optionLabel}>
        {label}
      </AppText>
      {selected ? <Ionicons name="checkmark-circle" size={20} color={colors.primary} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  fieldText: {
    flex: 1,
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.ink,
    textAlign: "right",
  },
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(20, 20, 20, 0.45)",
  },
  sheet: {
    maxHeight: "72%",
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: space.lg,
    paddingTop: space.sm,
    gap: space.sm,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#E3DED8",
    alignSelf: "center",
  },
  sheetTitle: { textAlign: "center" },
  search: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  searchInput: {
    flex: 1,
    minHeight: 42,
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.ink,
    textAlign: "right",
  },
  list: { flexGrow: 0 },
  option: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    gap: space.md,
    paddingHorizontal: space.sm,
    borderRadius: radius.md,
  },
  optionOn: { backgroundColor: colors.primarySoft },
  optionIcon: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  optionLabel: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  empty: { textAlign: "center", paddingVertical: space.lg },
});
