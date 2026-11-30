import { mutation } from "./_generated/server";
import { v } from "convex/values";

export const seedCategories = mutation({
  args: {},
  handler: async (ctx) => {
    const categories = [
      { name: "فول وطعمية", slug: "foul-taameya", emoji: "🍳", tint: "#FFD700", sortOrder: 1 },
      { name: "كريب", slug: "crepe", emoji: "🥞", tint: "#E67E22", sortOrder: 2 },
      { name: "برجر", slug: "burger", emoji: "🍔", tint: "#E74C3C", sortOrder: 3 },
      { name: "مشويات", slug: "grilled", emoji: "🍖", tint: "#8B4513", sortOrder: 4 },
      { name: "دجاج مقلى", slug: "fried-chicken", emoji: "🍗", tint: "#F39C12", sortOrder: 5 },
      { name: "أسماك", slug: "fish", emoji: "🐟", tint: "#3498DB", sortOrder: 6 },
      { name: "شاورما", slug: "shawarma", emoji: "🌯", tint: "#D35400", sortOrder: 7 },
      { name: "بيتزا", slug: "pizza", emoji: "🍕", tint: "#C0392B", sortOrder: 8 },
    ];

    for (const cat of categories) {
      await ctx.db.insert("categories", cat);
    }

    return { success: true, count: categories.length };
  },
});