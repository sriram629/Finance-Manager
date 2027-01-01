import { test } from "node:test";
import assert from "node:assert/strict";
import { zodResolver } from "@hookform/resolvers/zod";
import { expenseSchema, scheduleSchema } from "../src/lib/form-schemas.ts";

const expense = { date: "2027-01-01", place: "Store", category: "", notes: "", receipt: null };
const schedule = { date: "2027-01-01", scheduleType: "hourly", hours: 8, hourlyRate: 15 };

test("expense amount is editable as a string and valid decimals are retained", async () => {
  const resolver = zodResolver(expenseSchema);
  const result = await resolver({ ...expense, amount: "12.50" }, {}, { fields: {}, shouldUseNativeValidation: false });
  assert.deepEqual(result.errors, {});
  assert.equal(result.values.amount, "12.50");
  assert.equal(String(Number(result.values.amount)), "12.5");
  assert.equal(expenseSchema.parse({ ...expense, amount: "0.01" }).amount, "0.01");
});

test("expense validation rejects missing, zero, negative and non-finite amounts", () => {
  for (const amount of ["", " ", "0", "0.001", "-1", "abc", "Infinity", undefined]) {
    assert.equal(expenseSchema.safeParse({ ...expense, amount }).success, false, String(amount));
  }
  assert.equal(expenseSchema.safeParse({ ...expense, amount: "1", date: "" }).success, false);
  assert.equal(expenseSchema.safeParse({ ...expense, amount: "1", place: "" }).success, false);
});

test("hourly schedule keeps existing coercion and validation, including zero rate", async () => {
  const resolver = zodResolver(scheduleSchema);
  const result = await resolver(schedule, {}, { fields: {}, shouldUseNativeValidation: false });
  assert.deepEqual(result.errors, {});
  assert.equal(result.values.repeatWeekly, false);
  assert.equal(result.values.hours, 8);
  assert.equal(scheduleSchema.parse({ ...schedule, hours: "8", hourlyRate: 0 }).hourlyRate, 0);
  for (const hours of [undefined, 0, -1]) assert.equal(scheduleSchema.safeParse({ ...schedule, hours }).success, false);
  for (const hourlyRate of [undefined, -1]) assert.equal(scheduleSchema.safeParse({ ...schedule, hourlyRate }).success, false);
});

test("monthly and recurring schedules keep previous salary and repeat rules", () => {
  const monthly = { date: schedule.date, scheduleType: "monthly", monthlySalary: 3000, repeatWeekly: true, repeatWeekdays: ["Monday"] };
  assert.deepEqual(scheduleSchema.parse(monthly), monthly);
  for (const monthlySalary of [undefined, 0, -1]) assert.equal(scheduleSchema.safeParse({ ...monthly, monthlySalary }).success, false);
  assert.equal(scheduleSchema.safeParse({ ...monthly, date: "" }).success, false);
});
