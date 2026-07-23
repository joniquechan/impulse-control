export const CATEGORIES = [
  { value: "food", label: "Food" },
  { value: "clothes", label: "Clothes" },
  { value: "shopping", label: "Shopping" },
  { value: "fun", label: "Fun" },
  { value: "pure_impulse", label: "Pure Impulse" },
  { value: "fun_drink", label: "Fun Drink" },
] as const;

export type Category = (typeof CATEGORIES)[number]["value"];

export const TRIGGERS = [
  { value: "bored", label: "Bored" },
  { value: "stress", label: "Stress" },
  { value: "work", label: "Work" },
  { value: "celebration", label: "Celebration" },
  { value: "friends", label: "Friends" },
  { value: "habit", label: "Habit" },
  { value: "other", label: "Other" },
] as const;

export type Trigger = (typeof TRIGGERS)[number]["value"];

export const CURRENCIES = [
  { value: "USD", label: "USD ($)", symbol: "$" },
  { value: "EUR", label: "EUR (€)", symbol: "€" },
  { value: "GBP", label: "GBP (£)", symbol: "£" },
  { value: "CAD", label: "CAD ($)", symbol: "$" },
  { value: "AUD", label: "AUD ($)", symbol: "$" },
] as const;

export type Currency = (typeof CURRENCIES)[number]["value"];

export const QUICK_ADD_PRESETS = [
  {
    id: "food",
    label: "Food",
    name: "Food",
    category: "food" as Category,
    amountCents: 1500,
  },
  {
    id: "clothes",
    label: "Clothes",
    name: "Clothes",
    category: "clothes" as Category,
    amountCents: 4000,
  },
  {
    id: "shopping",
    label: "Shopping",
    name: "Shopping",
    category: "shopping" as Category,
    amountCents: 3000,
  },
  {
    id: "fun",
    label: "Fun",
    name: "Fun",
    category: "fun" as Category,
    amountCents: 2000,
  },
  {
    id: "pure_impulse",
    label: "Pure Impulse",
    name: "",
    category: "pure_impulse" as Category,
    amountCents: 0,
  },
  {
    id: "fun_drink",
    label: "Fun Drink",
    name: "Fun Drink",
    category: "fun_drink" as Category,
    amountCents: 600,
  },
] as const;

/** Categories counted toward the drinks achievement. */
export const DRINK_CATEGORIES: Category[] = ["fun_drink"];

export const DEFAULT_TIMEZONE = "America/New_York";
