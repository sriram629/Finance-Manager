import * as z from "zod";

export const expenseSchema = z.object({
  date: z.string().min(1, { message: "Date is required." }),
  place: z.string().min(1, { message: "Place/Vendor is required." }),
  category: z.string().optional(),
  amount: z
    .string()
    .trim()
    .min(1, { message: "Amount is required." })
    .refine(
      (value) => Number.isFinite(Number(value)) && Number(value) >= 0.01,
      { message: "Amount must be greater than 0." }
    ),
  notes: z.string().optional(),
  receipt: z.any().optional(),
});

export type ExpenseFormData = z.infer<typeof expenseSchema>;

export const scheduleSchema = z
  .object({
    date: z.string().min(1, { message: "Date is required." }),
    scheduleType: z.enum(["hourly", "monthly"]),
    hours: z.coerce.number<number>().optional(),
    hourlyRate: z.coerce.number<number>().optional(),
    monthlySalary: z.coerce.number<number>().optional(),
    notes: z.string().optional(),
    repeatWeekly: z.boolean().default(false),
    repeatWeekdays: z.array(z.string()).optional(),
  })
  .refine(
    (data) => {
      if (
        data.scheduleType === "hourly" &&
        (data.hours === undefined || data.hours <= 0)
      ) {
        return false;
      }
      return true;
    },
    {
      message: "Hours must be greater than 0 for hourly schedule",
      path: ["hours"],
    }
  )
  .refine(
    (data) => {
      if (
        data.scheduleType === "hourly" &&
        (data.hourlyRate === undefined || data.hourlyRate < 0)
      ) {
        return false;
      }
      return true;
    },
    {
      message: "Rate is required for hourly schedule",
      path: ["hourlyRate"],
    }
  )
  .refine(
    (data) => {
      if (
        data.scheduleType === "monthly" &&
        (data.monthlySalary === undefined || data.monthlySalary <= 0)
      ) {
        return false;
      }
      return true;
    },
    {
      message: "Salary must be greater than 0 for monthly schedule",
      path: ["monthlySalary"],
    }
  );

export type ScheduleFormInput = z.input<typeof scheduleSchema>;
export type ScheduleFormData = z.infer<typeof scheduleSchema>;
