import type { Infer } from "convex/values";
import type { MutationCtx } from "./_generated/server";
import type { optionGroup } from "./schema";
import { everyDay, h, insertCatalog, type SeedCatalog } from "./seed";

type OptionGroup = Infer<typeof optionGroup>;

const FRIDAY = 5;

const size = (medium: number, large: number): OptionGroup => ({
  key: "size",
  name: "الحجم",
  min: 1,
  max: 1,
  options: [
    { key: "small", name: "صغير", priceDelta: 0 },
    { key: "medium", name: "وسط", priceDelta: medium },
    { key: "large", name: "كبير", priceDelta: large },
  ],
});

const extras = (options: [key: string, name: string, priceDelta: number][]): OptionGroup => ({
  key: "extras",
  name: "إضافات",
  min: 0,
  max: options.length,
  options: options.map(([key, name, priceDelta]) => ({ key, name, priceDelta })),
});

const testCatalog: SeedCatalog = {
  categories: [
    { key: "burger", name: "مطاعم وبرجر" },
    { key: "pizza", name: "بيتزا وفطير" },
    { key: "grill", name: "مشويات" },
    { key: "koshary", name: "كشري وفول" },
    { key: "sweets", name: "حلويات" },
    { key: "cafe", name: "عصائر وكافيه" },
    { key: "market", name: "سوبر ماركت" },
    { key: "pharmacy", name: "صيدليات" },
  ],
  shops: [
    {
      category: "burger",
      name: "برجر الميدان",
      description: "برجر لحم بلدي مشوي على الفحم",
      hours: everyDay(h(12), h(2)),
      minOrder: 50,
      prepMinutes: 25,
      rating: 4.7,
      menu: [
        {
          section: "البرجر",
          products: [
            {
              name: "كلاسيك برجر",
              description: "لحم 150 جم، خس، طماطم، صوص الميدان",
              price: 85,
              optionGroups: [
                {
                  key: "patty",
                  name: "عدد القطع",
                  min: 1,
                  max: 1,
                  options: [
                    { key: "single", name: "سنجل", priceDelta: 0 },
                    { key: "double", name: "دبل", priceDelta: 45 },
                  ],
                },
                extras([
                  ["cheese", "جبنة شيدر", 10],
                  ["bacon", "بيف بيكون", 20],
                  ["jalapeno", "هالبينو", 5],
                ]),
              ],
            },
            {
              name: "تشيكن كرسبي",
              description: "صدور فراخ مقرمشة مع صوص رانش",
              price: 75,
              optionGroups: [extras([["cheese", "جبنة شيدر", 10]])],
            },
            { name: "برجر مشروم", description: "صوص مشروم وجبنة سويسري", price: 105, available: false },
          ],
        },
        {
          section: "جانبي",
          products: [
            { name: "بطاطس", description: "بطاطس مقلية بالتتبيلة", price: 25, optionGroups: [size(10, 20)] },
            { name: "حلقات بصل", description: "8 قطع", price: 30 },
          ],
        },
      ],
    },
    {
      category: "pizza",
      name: "بيتزا وفطير السلطان",
      description: "بيتزا إيطالي وفطير مشلتت على الفرن البلدي",
      hours: everyDay(h(10), h(24)),
      minOrder: 60,
      prepMinutes: 30,
      rating: 4.5,
      menu: [
        {
          section: "بيتزا",
          products: [
            {
              name: "بيتزا مارجريتا",
              description: "صوص طماطم وموتزاريلا",
              price: 70,
              optionGroups: [size(30, 60), extras([["olives", "زيتون", 5], ["extra_cheese", "جبنة زيادة", 15]])],
            },
            { name: "بيتزا سوبر سوبريم", description: "سجق، بسطرمة، فلفل، مشروم", price: 110, optionGroups: [size(35, 70)] },
          ],
        },
        {
          section: "فطير",
          products: [
            { name: "فطير مشلتت", description: "بالسمنة البلدي مع عسل وجبنة قديمة", price: 90 },
            { name: "فطير حلو", description: "قشطة وعسل وسكر بودرة", price: 65 },
          ],
        },
      ],
    },
    {
      category: "grill",
      name: "مشويات أبو علي",
      description: "كفتة وطرب وفراخ مشوية",
      hours: everyDay(h(13), h(23), [FRIDAY]),
      minOrder: 100,
      prepMinutes: 40,
      rating: 4.8,
      menu: [
        {
          section: "المشويات",
          products: [
            {
              name: "كفتة بالكيلو",
              description: "مع عيش وطحينة وسلطة",
              price: 380,
              optionGroups: [
                {
                  key: "weight",
                  name: "الكمية",
                  min: 1,
                  max: 1,
                  options: [
                    { key: "quarter", name: "ربع كيلو", priceDelta: -285 },
                    { key: "half", name: "نص كيلو", priceDelta: -190 },
                    { key: "kilo", name: "كيلو", priceDelta: 0 },
                  ],
                },
              ],
            },
            { name: "نص فرخة مشوية", description: "مع أرز وسلطات", price: 140 },
          ],
        },
      ],
    },
    {
      category: "koshary",
      name: "كشري التحرير بركة السبع",
      description: "كشري وطواجن ومكرونة",
      hours: everyDay(h(9), h(1)),
      minOrder: 30,
      prepMinutes: 15,
      rating: 4.6,
      menu: [
        {
          section: "كشري",
          products: [
            {
              name: "علبة كشري",
              description: "أرز، مكرونة، عدس، صلصة، دقة، تقلية",
              price: 30,
              optionGroups: [size(10, 20), extras([["liver", "كبدة", 15], ["extra_fried_onion", "تقلية زيادة", 5]])],
            },
            { name: "طاجن مكرونة باللحمة", description: "", price: 60 },
          ],
        },
        {
          section: "فول وطعمية",
          products: [
            { name: "ساندوتش فول", description: "", price: 8 },
            { name: "ساندوتش طعمية", description: "", price: 8 },
          ],
        },
      ],
    },
    {
      category: "sweets",
      name: "حلواني الشروق",
      description: "تورت وجاتوه وحلويات شرقي",
      hours: everyDay(h(10), h(23)),
      paused: true,
      minOrder: 50,
      prepMinutes: 20,
      rating: 4.4,
      menu: [
        {
          section: "حلويات",
          products: [
            { name: "بسبوسة بالقشطة", description: "ربع كيلو", price: 55 },
            { name: "جاتوه شوكولاتة", description: "قطعة", price: 35 },
          ],
        },
      ],
    },
    {
      category: "cafe",
      name: "عصير ركن الفاكهة",
      description: "عصائر فريش وسموزي",
      hours: everyDay(h(8), h(2)),
      minOrder: 25,
      prepMinutes: 10,
      rating: 4.3,
      menu: [
        {
          section: "عصائر",
          products: [
            { name: "مانجا", description: "فريش", price: 30, optionGroups: [size(10, 20)] },
            { name: "قصب", description: "", price: 15, optionGroups: [size(5, 10)] },
            { name: "سموزي فراولة", description: "فراولة ولبن", price: 40 },
          ],
        },
      ],
    },
    {
      category: "market",
      name: "ماركت البركة",
      description: "بقالة وخضار ومنظفات",
      hours: everyDay(0, 0),
      minOrder: 40,
      prepMinutes: 20,
      rating: 4.2,
      menu: [
        {
          section: "ألبان",
          products: [
            { name: "لبن كامل الدسم 1 لتر", description: "", price: 42 },
            { name: "جبنة بيضاء نص كيلو", description: "", price: 60 },
          ],
        },
        {
          section: "بقالة",
          products: [
            { name: "عيش بلدي (5 أرغفة)", description: "", price: 10 },
            { name: "أرز 1 كيلو", description: "", price: 38 },
          ],
        },
      ],
    },
    {
      category: "pharmacy",
      name: "صيدلية الشفاء",
      description: "أدوية ومستلزمات طبية",
      hours: everyDay(h(9), h(3)),
      minOrder: 0,
      prepMinutes: 15,
      rating: 4.9,
      menu: [
        {
          section: "مستلزمات",
          products: [
            { name: "باراسيتامول 500 مجم", description: "شريط 20 قرص", price: 25 },
            { name: "كمامات طبية", description: "علبة 50 قطعة", price: 45 },
          ],
        },
      ],
    },
  ],
  drivers: [
    { name: "محمود حسن", phone: "01001234567" },
    { name: "أحمد سعيد", phone: "01112345678" },
  ],
};

export const seedTestCatalog = (ctx: MutationCtx) => insertCatalog(ctx, testCatalog);
