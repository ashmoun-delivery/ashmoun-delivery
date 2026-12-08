import Ionicons from "@expo/vector-icons/Ionicons";
import { useMutation, useQuery } from "convex/react";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { AdminGrid, adminPage } from "@/components/admin-grid";
import { AppText } from "@/components/app-text";
import { Button } from "@/components/button";
import { CategoryArt } from "@/components/category-art";
import { confirm } from "@/lib/confirm";
import { errorMessage } from "@/lib/errors";
import { colors, fonts, radius, space } from "@/theme";

// Same palette the seeded categories use, so a new category matches the rest.
const TINTS = ["#FDE7D9", "#E6F4F1", "#E3EEFB", "#FCE7F1", "#E8F5E9", "#FDF2E1", "#EFE9E1"];

export default function AdminCategories() {
  const categories = useQuery(api.catalog.categories);
  if (categories === undefined) return <ActivityIndicator style={styles.loading} color={colors.primary} />;

  return (
    <ScrollView contentContainerStyle={[styles.content, adminPage]}>
      <AppText tone="muted">
        هذه هي الأقسام الرئيسية التي تظهر في الصفحة الرئيسية. أقسام صفحة المحلات لها صفحة مستقلة («أقسام المحلات»)
        وتُحفظ في جدول منفصل.
      </AppText>
      <AddCategoryForm />
      <AdminGrid>
        {categories.map((category) => (
          <CategoryRow key={category._id} category={category} />
        ))}
      </AdminGrid>
      {categories.length === 0 ? (
        <AppText tone="muted" style={styles.empty}>
          لا توجد أقسام بعد — أضف أول قسم من الأعلى.
        </AppText>
      ) : null}
    </ScrollView>
  );
}

function AddCategoryForm() {
  const createCategory = useMutation(api.adminCatalog.createCategory);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("");
  const [tint, setTint] = useState(TINTS[0]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const canSubmit = name.trim().length > 0 && emoji.trim().length > 0 && !saving;

  async function add() {
    setError(null);
    setSaving(true);
    try {
      await createCategory({ name: name.trim(), emoji: emoji.trim(), tint });
      setName("");
      setEmoji("");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.formCard}>
      <AppText variant="subtitle">إضافة قسم جديد</AppText>
      <View style={styles.formRow}>
        <TextInput
          accessibilityLabel="اسم القسم"
          placeholder="اسم القسم"
          placeholderTextColor={colors.placeholder}
          value={name}
          onChangeText={setName}
          style={[styles.input, styles.nameInput]}
        />
        <TextInput
          accessibilityLabel="رمز القسم"
          placeholder="🍔"
          placeholderTextColor={colors.placeholder}
          value={emoji}
          onChangeText={setEmoji}
          maxLength={8}
          style={[styles.input, styles.emojiInput]}
        />
      </View>
      <View style={styles.tintRow}>
        <AppText variant="caption" tone="muted">
          لون القسم
        </AppText>
        {TINTS.map((color) => (
          <Pressable
            key={color}
            accessibilityRole="button"
            accessibilityState={{ selected: tint === color }}
            accessibilityLabel={`لون ${color}`}
            onPress={() => setTint(color)}
            style={[
              styles.tintChip,
              { backgroundColor: color },
              tint === color && styles.tintChipOn,
            ]}
          />
        ))}
      </View>
      {error ? <AppText tone="danger">{error}</AppText> : null}
      <Button label="إضافة القسم" loading={saving} disabled={!canSubmit} onPress={() => void add()} />
    </View>
  );
}

function CategoryRow({ category }: { category: Doc<"categories"> }) {
  const updateCategory = useMutation(api.adminCatalog.updateCategory);
  const deleteCategory = useMutation(api.adminCatalog.deleteCategory);
  const [name, setName] = useState(category.name);
  const [emoji, setEmoji] = useState(category.emoji);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const changed = name.trim() !== category.name || emoji.trim() !== category.emoji;

  async function save() {
    setError(null);
    setSaving(true);
    try {
      await updateCategory({ categoryId: category._id, name: name.trim(), emoji: emoji.trim() });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    const ok = await confirm({
      title: "حذف القسم",
      message: `سيتم حذف قسم "${category.name}" نهائيًا.`,
      confirmLabel: "حذف",
    });
    if (!ok) return;
    setError(null);
    setDeleting(true);
    try {
      await deleteCategory({ categoryId: category._id });
    } catch (e) {
      setError(errorMessage(e));
      setDeleting(false);
    }
  }

  return (
    <View style={[styles.card, { borderTopColor: category.tint || colors.border }]}>
      <View style={styles.row}>
        <View style={[styles.preview, { backgroundColor: category.tint || "#F8F1E7" }]}>
          <CategoryArt name={category.name} emoji={category.emoji} imageUrl={category.imageUrl} size={30} />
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
          onPress={() => void remove()}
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
  tintRow: { flexDirection: "row", alignItems: "center", gap: space.sm, flexWrap: "wrap" },
  tintChip: {
    width: 30,
    height: 30,
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: "transparent",
  },
  tintChipOn: { borderColor: colors.ink },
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
